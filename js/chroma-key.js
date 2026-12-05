(function (global) {
  'use strict';

  var WeatherStudio = (global.WeatherStudio = global.WeatherStudio || {});

  var VERTEX_SHADER_SRC = [
    'attribute vec2 aPosition;',
    'attribute vec2 aTexCoord;',
    'varying vec2 vTexCoord;',
    'void main() {',
    '  gl_Position = vec4(aPosition, 0.0, 1.0);',
    '  vTexCoord = aTexCoord;',
    '}'
  ].join('\n');

  var FRAGMENT_SHADER_SRC = [
    'precision mediump float;',
    'uniform sampler2D uTexture;',
    'uniform vec3 uKeyColor;',
    'uniform float uSimilarity;',
    'uniform float uSmoothness;',
    'uniform float uSpill;',
    'uniform int uEnabled;',
    'uniform int uMaskView;',
    'uniform int uMirror;',
    'uniform vec2 uUvScale;',
    'uniform vec2 uUvOffset;',
    'varying vec2 vTexCoord;',
    '',
    'vec3 rgbToYCbCr(vec3 c) {',
    '  float y  =  0.299 * c.r + 0.587 * c.g + 0.114 * c.b;',
    '  float cb = (-0.168736 * c.r - 0.331264 * c.g + 0.500000 * c.b) * 2.0;',
    '  float cr = ( 0.500000 * c.r - 0.418688 * c.g - 0.081312 * c.b) * 2.0;',
    '  return vec3(y, cb, cr);',
    '}',
    '',
    'void main() {',
    '  vec2 uv = vTexCoord;',
    '  if (uMirror == 1) {',
    '    uv.x = 1.0 - uv.x;',
    '  }',
    '  uv = uv * uUvScale + uUvOffset;',
    '  vec4 texColor = texture2D(uTexture, uv);',
    '  vec3 rgb = texColor.rgb;',
    '',
    '  if (uEnabled == 0) {',
    '    gl_FragColor = vec4(rgb, 1.0);',
    '    return;',
    '  }',
    '',
    '  vec3 ycc = rgbToYCbCr(rgb);',
    '  vec3 keyYcc = rgbToYCbCr(uKeyColor);',
    '',
    '  float dCb = ycc.y - keyYcc.y;',
    '  float dCr = ycc.z - keyYcc.z;',
    '  float dY  = (ycc.x - keyYcc.x) * 0.25;',
    '  float dist = sqrt(dCb * dCb + dCr * dCr + dY * dY);',
    '',
    '  float smoothRange = max(uSmoothness, 0.001);',
    '  float alpha = smoothstep(uSimilarity, uSimilarity + smoothRange, dist);',
    '',
    '  // Spill suppression: softly neutralize key-color fringe toward luminance',
    '  float spillMask = 1.0 - smoothstep(uSimilarity, uSimilarity + smoothRange + 0.22, dist);',
    '  float spillAmount = clamp(uSpill * spillMask * 0.85, 0.0, 1.0);',
    '  vec3 despillRgb = mix(rgb, vec3(ycc.x), spillAmount);',
    '',
    '  if (uMaskView == 1) {',
    '    // Checkerboard view so kids clearly see transparent pixels',
    '    vec2 tile = floor(gl_FragCoord.xy / 24.0);',
    '    float checker = mod(tile.x + tile.y, 2.0);',
    '    vec3 bg = mix(vec3(0.886, 0.910, 0.941), vec3(0.580, 0.639, 0.722), checker);',
    '    vec3 outColor = mix(bg, despillRgb, alpha);',
    '    gl_FragColor = vec4(outColor, 1.0);',
    '  } else if (uMaskView == 2) {',
    '    // Computer X-ray mask view: white = kept foreground, dark slate = erased background',
    '    vec3 erased = vec3(0.059, 0.090, 0.165);',
    '    vec3 kept = vec3(1.0, 1.0, 1.0);',
    '    vec3 outColor = mix(erased, kept, alpha);',
    '    gl_FragColor = vec4(outColor, 1.0);',
    '  } else {',
    '    // Normal mode (premultiplied alpha for artifact-free compositing on iPad Safari & desktop)',
    '    gl_FragColor = vec4(despillRgb * alpha, alpha);',
    '  }',
    '}'
  ].join('\n');

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function ChromaKeyProcessor(width, height) {
    this.width = width || 1280;
    this.height = height || 720;

    this.options = {
      enabled: true,
      keyColor: [36, 175, 74],
      similarity: 0.30,
      smoothness: 0.08,
      spill: 0.45,
      maskView: 'normal',
      mirror: true
    };

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // Tiny 9x9 scratch canvas for fast tap-to-sample color picking
    this._sampleCanvas = document.createElement('canvas');
    this._sampleCanvas.width = 9;
    this._sampleCanvas.height = 9;
    this._sampleCtx = this._sampleCanvas.getContext('2d', { willReadFrequently: true });

    this.isWebGL = false;
    this._gl = null;
    this._program = null;
    this._texture = null;
    this._uniforms = {};

    // 2D fallback state (processed at 640x360 for smooth 30fps on software renderers)
    this._fallbackCanvas = null;
    this._fallbackCtx = null;
    this._outCtx2d = null;

    if (!this._initWebGL()) {
      this._initFallback2D();
    }
  }

  ChromaKeyProcessor.prototype._compileShader = function (gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  ChromaKeyProcessor.prototype._initWebGL = function () {
    var gl = null;
    try {
      var attrs = {
        alpha: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
        antialias: false,
        depth: false,
        stencil: false
      };
      gl = this.canvas.getContext('webgl', attrs) || this.canvas.getContext('experimental-webgl', attrs);
    } catch (e) {
      return false;
    }
    if (!gl) {
      return false;
    }

    var vs = this._compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    var fs = this._compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      return false;
    }

    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);

    // Full-screen quad (positions + flipped V texture coords so video is right-side up)
    var vertices = new Float32Array([
      -1, -1,  0, 1,
       1, -1,  1, 1,
      -1,  1,  0, 0,
       1,  1,  1, 0
    ]);

    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    var aPosition = gl.getAttribLocation(program, 'aPosition');
    var aTexCoord = gl.getAttribLocation(program, 'aTexCoord');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aTexCoord);
    gl.vertexAttribPointer(aTexCoord, 2, gl.FLOAT, false, 16, 8);

    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this._gl = gl;
    this._program = program;
    this._texture = texture;
    this._uniforms = {
      uTexture: gl.getUniformLocation(program, 'uTexture'),
      uKeyColor: gl.getUniformLocation(program, 'uKeyColor'),
      uSimilarity: gl.getUniformLocation(program, 'uSimilarity'),
      uSmoothness: gl.getUniformLocation(program, 'uSmoothness'),
      uSpill: gl.getUniformLocation(program, 'uSpill'),
      uEnabled: gl.getUniformLocation(program, 'uEnabled'),
      uMaskView: gl.getUniformLocation(program, 'uMaskView'),
      uMirror: gl.getUniformLocation(program, 'uMirror'),
      uUvScale: gl.getUniformLocation(program, 'uUvScale'),
      uUvOffset: gl.getUniformLocation(program, 'uUvOffset')
    };

    gl.uniform1i(this._uniforms.uTexture, 0);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);

    this.isWebGL = true;
    return true;
  };

  ChromaKeyProcessor.prototype._initFallback2D = function () {
    this.isWebGL = false;
    this._outCtx2d = this.canvas.getContext('2d');
    this._fallbackCanvas = document.createElement('canvas');
    this._fallbackCanvas.width = Math.min(this.width, 640);
    this._fallbackCanvas.height = Math.min(this.height, 360);
    this._fallbackCtx = this._fallbackCanvas.getContext('2d', { willReadFrequently: true });
  };

  ChromaKeyProcessor.prototype.setOptions = function (opts) {
    if (!opts) {
      return;
    }
    if (typeof opts.enabled === 'boolean') {
      this.options.enabled = opts.enabled;
    }
    if (Array.isArray(opts.keyColor) && opts.keyColor.length >= 3) {
      this.options.keyColor = [
        clamp(Math.round(opts.keyColor[0]), 0, 255),
        clamp(Math.round(opts.keyColor[1]), 0, 255),
        clamp(Math.round(opts.keyColor[2]), 0, 255)
      ];
    }
    if (typeof opts.similarity === 'number' && !isNaN(opts.similarity)) {
      this.options.similarity = clamp(opts.similarity, 0.05, 0.65);
    }
    if (typeof opts.smoothness === 'number' && !isNaN(opts.smoothness)) {
      this.options.smoothness = clamp(opts.smoothness, 0.01, 0.25);
    }
    if (typeof opts.spill === 'number' && !isNaN(opts.spill)) {
      this.options.spill = clamp(opts.spill, 0.0, 1.0);
    }
    if (opts.maskView === 'normal' || opts.maskView === 'checkerboard' || opts.maskView === 'mask') {
      this.options.maskView = opts.maskView;
    }
    if (typeof opts.mirror === 'boolean') {
      this.options.mirror = opts.mirror;
    }
  };

  ChromaKeyProcessor.prototype._getCoverUV = function (videoWidth, videoHeight) {
    var videoAspect = videoWidth / videoHeight;
    var targetAspect = this.width / this.height;
    var scaleX = 1;
    var scaleY = 1;
    var offsetX = 0;
    var offsetY = 0;

    if (videoAspect > targetAspect) {
      scaleX = targetAspect / videoAspect;
      offsetX = (1 - scaleX) * 0.5;
    } else if (videoAspect < targetAspect) {
      scaleY = videoAspect / targetAspect;
      offsetY = (1 - scaleY) * 0.5;
    }

    return {
      scaleX: scaleX,
      scaleY: scaleY,
      offsetX: offsetX,
      offsetY: offsetY
    };
  };

  ChromaKeyProcessor.prototype.processFrame = function (videoElement) {
    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      !videoElement.videoWidth ||
      !videoElement.videoHeight
    ) {
      return null;
    }

    if (this.isWebGL) {
      this._processWebGL(videoElement);
    } else {
      this._processFallback2D(videoElement);
    }

    return this.canvas;
  };

  ChromaKeyProcessor.prototype._processWebGL = function (videoElement) {
    var gl = this._gl;
    var u = this._uniforms;
    var o = this.options;
    var cover = this._getCoverUV(videoElement.videoWidth, videoElement.videoHeight);

    gl.useProgram(this._program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this._texture);

    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoElement);
    } catch (e) {
      return;
    }

    var maskMode = o.maskView === 'checkerboard' ? 1 : (o.maskView === 'mask' ? 2 : 0);

    gl.uniform3f(u.uKeyColor, o.keyColor[0] / 255, o.keyColor[1] / 255, o.keyColor[2] / 255);
    gl.uniform1f(u.uSimilarity, o.similarity);
    gl.uniform1f(u.uSmoothness, o.smoothness);
    gl.uniform1f(u.uSpill, o.spill);
    gl.uniform1i(u.uEnabled, o.enabled ? 1 : 0);
    gl.uniform1i(u.uMaskView, maskMode);
    gl.uniform1i(u.uMirror, o.mirror ? 1 : 0);
    gl.uniform2f(u.uUvScale, cover.scaleX, cover.scaleY);
    gl.uniform2f(u.uUvOffset, cover.offsetX, cover.offsetY);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  ChromaKeyProcessor.prototype._processFallback2D = function (videoElement) {
    var fw = this._fallbackCanvas.width;
    var fh = this._fallbackCanvas.height;
    var fctx = this._fallbackCtx;
    var o = this.options;
    var vw = videoElement.videoWidth;
    var vh = videoElement.videoHeight;
    var cover = this._getCoverUV(vw, vh);

    var sx = cover.offsetX * vw;
    var sy = cover.offsetY * vh;
    var sw = cover.scaleX * vw;
    var sh = cover.scaleY * vh;

    fctx.save();
    fctx.clearRect(0, 0, fw, fh);
    if (o.mirror) {
      fctx.translate(fw, 0);
      fctx.scale(-1, 1);
    }
    fctx.drawImage(videoElement, sx, sy, sw, sh, 0, 0, fw, fh);
    fctx.restore();

    if (o.enabled) {
      var imgData = fctx.getImageData(0, 0, fw, fh);
      var data = imgData.data;

      var kr = o.keyColor[0] / 255;
      var kg = o.keyColor[1] / 255;
      var kb = o.keyColor[2] / 255;
      var keyY = 0.299 * kr + 0.587 * kg + 0.114 * kb;
      var keyCb = (-0.168736 * kr - 0.331264 * kg + 0.5 * kb) * 2.0;
      var keyCr = (0.5 * kr - 0.418688 * kg - 0.081312 * kb) * 2.0;

      var sim = o.similarity;
      var sm = Math.max(o.smoothness, 0.001);
      var spill = o.spill;
      var maskView = o.maskView;
      var tileScale = Math.max(12, Math.round(24 * (fw / this.width)));

      for (var y = 0; y < fh; y++) {
        var tileY = (y / tileScale) | 0;
        for (var x = 0; x < fw; x++) {
          var idx = (y * fw + x) * 4;
          var r = data[idx] / 255;
          var g = data[idx + 1] / 255;
          var b = data[idx + 2] / 255;

          var py = 0.299 * r + 0.587 * g + 0.114 * b;
          var pcb = (-0.168736 * r - 0.331264 * g + 0.5 * b) * 2.0;
          var pcr = (0.5 * r - 0.418688 * g - 0.081312 * b) * 2.0;

          var dCb = pcb - keyCb;
          var dCr = pcr - keyCr;
          var dY = (py - keyY) * 0.25;
          var dist = Math.sqrt(dCb * dCb + dCr * dCr + dY * dY);

          var alpha = smoothstep(sim, sim + sm, dist);
          var spillMask = 1.0 - smoothstep(sim, sim + sm + 0.22, dist);
          var spillAmt = clamp(spill * spillMask * 0.85, 0, 1);

          var dr = r + (py - r) * spillAmt;
          var dg = g + (py - g) * spillAmt;
          var db = b + (py - b) * spillAmt;

          if (maskView === 'checkerboard') {
            var tileX = (x / tileScale) | 0;
            var isDark = (tileX + tileY) & 1;
            var bgR = isDark ? 0.580 : 0.886;
            var bgG = isDark ? 0.639 : 0.910;
            var bgB = isDark ? 0.722 : 0.941;
            data[idx] = Math.round((bgR + (dr - bgR) * alpha) * 255);
            data[idx + 1] = Math.round((bgG + (dg - bgG) * alpha) * 255);
            data[idx + 2] = Math.round((bgB + (db - bgB) * alpha) * 255);
            data[idx + 3] = 255;
          } else if (maskView === 'mask') {
            data[idx] = Math.round((0.059 + (1.0 - 0.059) * alpha) * 255);
            data[idx + 1] = Math.round((0.090 + (1.0 - 0.090) * alpha) * 255);
            data[idx + 2] = Math.round((0.165 + (1.0 - 0.165) * alpha) * 255);
            data[idx + 3] = 255;
          } else {
            data[idx] = Math.round(dr * 255);
            data[idx + 1] = Math.round(dg * 255);
            data[idx + 2] = Math.round(db * 255);
            data[idx + 3] = Math.round(alpha * 255);
          }
        }
      }
      fctx.putImageData(imgData, 0, 0);
    }

    this._outCtx2d.clearRect(0, 0, this.width, this.height);
    this._outCtx2d.drawImage(this._fallbackCanvas, 0, 0, this.width, this.height);
  };

  ChromaKeyProcessor.prototype.sampleColorAt = function (videoElement, normX, normY) {
    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      !videoElement.videoWidth ||
      !videoElement.videoHeight
    ) {
      return [this.options.keyColor[0], this.options.keyColor[1], this.options.keyColor[2]];
    }

    var nx = clamp(normX, 0, 1);
    var ny = clamp(normY, 0, 1);
    if (this.options.mirror) {
      nx = 1 - nx;
    }

    var vw = videoElement.videoWidth;
    var vh = videoElement.videoHeight;
    var cover = this._getCoverUV(vw, vh);

    var u = nx * cover.scaleX + cover.offsetX;
    var v = ny * cover.scaleY + cover.offsetY;

    var centerX = Math.round(u * vw);
    var centerY = Math.round(v * vh);
    var half = 4;
    var sx = clamp(centerX - half, 0, Math.max(0, vw - 9));
    var sy = clamp(centerY - half, 0, Math.max(0, vh - 9));
    var sw = Math.min(9, vw);
    var sh = Math.min(9, vh);

    var ctx = this._sampleCtx;
    ctx.clearRect(0, 0, 9, 9);
    ctx.drawImage(videoElement, sx, sy, sw, sh, 0, 0, 9, 9);

    var pixels = ctx.getImageData(0, 0, 9, 9).data;
    var rSum = 0;
    var gSum = 0;
    var bSum = 0;
    var count = pixels.length / 4;

    for (var i = 0; i < pixels.length; i += 4) {
      rSum += pixels[i];
      gSum += pixels[i + 1];
      bSum += pixels[i + 2];
    }

    return [
      Math.round(rSum / count),
      Math.round(gSum / count),
      Math.round(bSum / count)
    ];
  };

  WeatherStudio.ChromaKeyProcessor = ChromaKeyProcessor;
})(window);
