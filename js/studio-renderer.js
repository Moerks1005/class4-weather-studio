(function (global) {
  'use strict';

  var WeatherStudio = (global.WeatherStudio = global.WeatherStudio || {});

  var FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Rounded", "Segoe UI", Roboto, sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawImageCover(ctx, img, dx, dy, dw, dh) {
    var iw = img.naturalWidth || img.videoWidth || img.width;
    var ih = img.naturalHeight || img.videoHeight || img.height;
    if (!iw || !ih) {
      return;
    }
    var imgAspect = iw / ih;
    var destAspect = dw / dh;
    var sx = 0;
    var sy = 0;
    var sw = iw;
    var sh = ih;

    if (imgAspect > destAspect) {
      sw = ih * destAspect;
      sx = (iw - sw) * 0.5;
    } else if (imgAspect < destAspect) {
      sh = iw / destAspect;
      sy = (ih - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function StudioRenderer(outputCanvas, chromaKeyProcessor) {
    this.canvas = outputCanvas;
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.chromaKey = chromaKeyProcessor || null;

    var Data = WeatherStudio.Data;
    var defaultForecast = {};
    if (Data && Data.DEFAULT_FORECAST) {
      var keys = Object.keys(Data.DEFAULT_FORECAST);
      for (var i = 0; i < keys.length; i++) {
        defaultForecast[keys[i]] = Data.DEFAULT_FORECAST[keys[i]];
      }
    }

    this.state = {
      forecast: defaultForecast,
      activeDay: 'mon',
      mapId: 'uk',
      textMode: 'sentence',
      stationName: 'CLASS 4 WEATHER NEWS',
      countdown: 0,
      isRecording: false,
      labMode: false,
      chromaEnabled: true
    };

    this.assets = {
      studioBg: null,
      maps: {},
      icons: {}
    };

    this._rafId = null;
    this._running = false;
    this._videoElement = null;
    this._startTime = Date.now();
  }

  StudioRenderer.prototype._loadImage = function (src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  };

  StudioRenderer.prototype.loadAssets = function () {
    var self = this;
    var Data = WeatherStudio.Data;
    var tasks = [];

    tasks.push(
      this._loadImage('assets/studio_bg.jpg').then(function (img) {
        self.assets.studioBg = img;
      })
    );

    if (Data && Data.MAPS) {
      Data.MAPS.forEach(function (mapObj) {
        if (mapObj.image) {
          tasks.push(
            self._loadImage(mapObj.image).then(function (img) {
              self.assets.maps[mapObj.id] = img;
            })
          );
        }
      });
    }

    if (Data && Data.WEATHERS) {
      Data.WEATHERS.forEach(function (w) {
        var uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(w.svg);
        tasks.push(
          self._loadImage(uri).then(function (img) {
            self.assets.icons[w.id] = img;
          })
        );
      });
    }

    return Promise.all(tasks);
  };

  StudioRenderer.prototype.setState = function (partialState) {
    if (!partialState) {
      return;
    }
    var keys = Object.keys(partialState);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'forecast' && partialState.forecast) {
        this.state.forecast = Object.assign({}, this.state.forecast, partialState.forecast);
      } else {
        this.state[k] = partialState[k];
      }
    }
  };

  StudioRenderer.prototype.startLoop = function (videoElement) {
    this.stopLoop();
    this._videoElement = videoElement || null;
    this._running = true;
    var self = this;

    function tick() {
      if (!self._running) {
        return;
      }
      self.renderFrame(self._videoElement);
      self._rafId = global.requestAnimationFrame(tick);
    }

    this._rafId = global.requestAnimationFrame(tick);
  };

  StudioRenderer.prototype.stopLoop = function () {
    this._running = false;
    if (this._rafId !== null) {
      global.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  };

  StudioRenderer.prototype.renderFrame = function (videoElement) {
    var ctx = this.ctx;
    var s = this.state;
    var t = (Date.now() - this._startTime) / 1000;
    var maskView =
      this.chromaKey && this.chromaKey.options ? this.chromaKey.options.maskView : 'normal';

    // Lab inspection views (checkerboard / computer X-ray mask)
    if (s.labMode && maskView !== 'normal') {
      this._renderLabInspectionView(ctx, videoElement, maskView);
      return;
    }

    // 1. Studio background
    this._drawStudioBackground(ctx);

    // 2. Right TV Monitor panel (x: 520..1240, y: 78..598)
    this._drawMonitorPanel(ctx, t);

    // 3. Left presenter area (x: 0..640, bottom-aligned to y: 720)
    this._drawPresenter(ctx, videoElement);

    // 4. Top-left station badge & LIVE/REC pill
    this._drawTopHeader(ctx, t);

    // 5. Bottom TV news ticker bar (y: 656..720)
    this._drawTickerBar(ctx);

    // 6. Countdown overlay (3 / 2 / 1)
    if (s.countdown > 0) {
      this._drawCountdown(ctx, s.countdown);
    }
  };

  StudioRenderer.prototype._renderLabInspectionView = function (ctx, videoElement, maskView) {
    var processed = this.chromaKey ? this.chromaKey.processFrame(videoElement) : null;

    if (processed) {
      ctx.drawImage(processed, 0, 0, 1280, 720);
    } else {
      var bgGrad = ctx.createLinearGradient(0, 0, 1280, 720);
      bgGrad.addColorStop(0, '#0F172A');
      bgGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1280, 720);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 32px ' + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Kamera starten, um den Greenscreen-Trick zu testen', 640, 360);
    }

    // Subtle floating pill label explaining the inspection mode
    var label =
      maskView === 'mask'
        ? 'Computer-Blick: Wei\u00df = Du  \u2022  Schwarz = Entfernte Wand'
        : 'Durchsichtig-Ansicht: Karo-Muster = Vom Computer entfernt';

    ctx.save();
    ctx.font = '700 22px ' + FONT_STACK;
    var textW = ctx.measureText(label).width;
    var pillW = textW + 44;
    var pillH = 48;
    var pillX = 28;
    var pillY = 24;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + 22, pillY + pillH * 0.5 + 1);
    ctx.restore();
  };

  StudioRenderer.prototype._drawStudioBackground = function (ctx) {
    if (this.assets.studioBg) {
      drawImageCover(ctx, this.assets.studioBg, 0, 0, 1280, 720);
      // Slight subtle darkening so the TV monitor & lower-third pop crisply
      ctx.fillStyle = 'rgba(10, 20, 42, 0.14)';
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      var grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#1E3A8A');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
    }
  };

  StudioRenderer.prototype._drawWeatherIcon = function (ctx, weatherObj, cx, cy, size) {
    var icon = this.assets.icons[weatherObj.id];
    if (icon) {
      ctx.drawImage(icon, cx - size * 0.5, cy - size * 0.5, size, size);
    } else {
      ctx.font = Math.round(size * 0.6) + 'px ' + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(weatherObj.emoji, cx, cy + 2);
    }
  };

  StudioRenderer.prototype._drawMultiBadge = function (ctx, weatherObjs, cx, cy, heroMode) {
    var count = weatherObjs.length;
    var primaryColor = (weatherObjs[0] && weatherObjs[0].color) || '#FACC15';

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.42)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;

    if (count === 1) {
      var r = heroMode ? 72 : 60;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fill();
      ctx.lineWidth = heroMode ? 5 : 4.5;
      ctx.strokeStyle = heroMode ? '#FACC15' : primaryColor;
      ctx.stroke();
      ctx.restore();

      this._drawWeatherIcon(ctx, weatherObjs[0], cx, cy, heroMode ? 108 : 92);
      return;
    }

    var pillW = count === 2 ? (heroMode ? 204 : 214) : (heroMode ? 228 : 292);
    var pillH = count === 2 ? (heroMode ? 112 : 114) : (heroMode ? 100 : 106);
    var px = cx - pillW * 0.5;
    var py = cy - pillH * 0.5;

    roundRectPath(ctx, px, py, pillW, pillH, pillH * 0.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fill();
    ctx.lineWidth = heroMode ? 4.5 : 4;
    ctx.strokeStyle = heroMode ? '#FACC15' : primaryColor;
    ctx.stroke();
    ctx.restore();

    var iconSize = count === 2 ? (heroMode ? 76 : 78) : (heroMode ? 62 : 72);
    var spacing = count === 2 ? (heroMode ? 90 : 94) : (heroMode ? 70 : 88);
    var startX = cx - spacing * (count - 1) * 0.5;

    for (var i = 0; i < count; i++) {
      this._drawWeatherIcon(ctx, weatherObjs[i], startX + i * spacing, cy, iconSize);
      if (i < count - 1) {
        ctx.save();
        ctx.fillStyle = '#94A3B8';
        ctx.font = '800 ' + (count === 2 ? '20px ' : '16px ') + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', startX + (i + 0.5) * spacing, cy + 1);
        ctx.restore();
      }
    }
  };

  StudioRenderer.prototype._drawMonitorPanel = function (ctx, t) {
    var Data = WeatherStudio.Data;
    var s = this.state;
    var dayObj = Data.getDayById(s.activeDay);
    var weatherObjs = Data.getWeathersForDay(s.forecast, dayObj.id);
    var weatherPhrase = Data.formatWeatherPhrase(weatherObjs);
    var forecastText = Data.formatForecastText(dayObj, weatherObjs, s.textMode);

    var mx = 520;
    var my = 78;
    var mw = 720;
    var mh = 520;

    // Outer TV monitor bezel with subtle glow
    ctx.save();
    ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, mx, my, mw, mh, 22);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, mx, my, mw, mh, 22);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.stroke();

    // Inner screen bounds
    var sx = mx + 12;
    var sy = my + 12;
    var sw = mw - 24;
    var sh = mh - 24;

    roundRectPath(ctx, sx, sy, sw, sh, 14);
    ctx.clip();

    // Inner screen backdrop
    var screenBg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    screenBg.addColorStop(0, '#0B2545');
    screenBg.addColorStop(1, '#133C68');
    ctx.fillStyle = screenBg;
    ctx.fillRect(sx, sy, sw, sh);

    if (s.mapId !== 'none') {
      var topH = Math.round(sh * 0.68);
      var botH = sh - topH;

      // Map area
      var mapImg = this.assets.maps[s.mapId];
      if (mapImg) {
        drawImageCover(ctx, mapImg, sx, sy, sw, topH);
      } else {
        var mapGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + topH);
        mapGrad.addColorStop(0, '#0EA5E9');
        mapGrad.addColorStop(1, '#2563EB');
        ctx.fillStyle = mapGrad;
        ctx.fillRect(sx, sy, sw, topH);
      }

      // Soft bottom scrim over map for high text contrast
      var scrim = ctx.createLinearGradient(sx, sy + topH - 110, sx, sy + topH);
      scrim.addColorStop(0, 'rgba(15, 23, 42, 0)');
      scrim.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
      ctx.fillStyle = scrim;
      ctx.fillRect(sx, sy + topH - 110, sw, 110);

      // Subtle map label chip in top-right of map
      var mapObj = Data.getMapById(s.mapId);
      if (mapObj) {
        ctx.font = '700 15px ' + FONT_STACK;
        var chipText = mapObj.label.toUpperCase();
        var chipW = ctx.measureText(chipText).width + 24;
        roundRectPath(ctx, sx + sw - chipW - 14, sy + 12, chipW, 30, 15);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.fillStyle = '#E0F2FE';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(chipText, sx + sw - chipW * 0.5 - 14, sy + 28);
      }

      // Floating gently bobbing active-day weather badge (1–3 icons) over the map
      var bob = Math.sin(t * 2.8) * 6;
      var badgeCX = sx + sw * 0.5;
      var badgeCY = sy + topH * 0.43 + bob;
      this._drawMultiBadge(ctx, weatherObjs, badgeCX, badgeCY, false);

      // Bold readable forecast text pill at bottom of map
      var pillH = 48;
      var pillY = sy + topH - pillH - 12;
      var pillX = sx + 18;
      var pillW = sw - 36;
      roundRectPath(ctx, pillX, pillY, pillW, pillH, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = (forecastText.length > 44 ? '800 21px ' : '800 25px ') + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(forecastText, sx + sw * 0.5, pillY + pillH * 0.5 + 1, pillW - 24);

      // Bottom 7-day forecast strip
      this._drawWeekStrip(ctx, sx, sy + topH, sw, botH, false);
    } else {
      // 'none' (Week Only): big hero active-day weather card + enlarged 7-day cards
      var heroH = Math.round(sh * 0.52);
      var weekH = sh - heroH;

      var heroGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + heroH);
      heroGrad.addColorStop(0, '#1D4ED8');
      heroGrad.addColorStop(1, '#0EA5E9');
      ctx.fillStyle = heroGrad;
      ctx.fillRect(sx, sy, sw, heroH);

      // Decorative soft circles in hero card
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(sx + sw - 60, sy + 40, 110, 0, Math.PI * 2);
      ctx.fill();

      var heroBob = Math.sin(t * 2.8) * 6;
      var iconCX = weatherObjs.length === 1 ? sx + 130 : sx + 145;
      var iconCY = sy + heroH * 0.5 + heroBob;
      this._drawMultiBadge(ctx, weatherObjs, iconCX, iconCY, true);

      // Hero text on right
      var tx = weatherObjs.length === 1 ? sx + 236 : sx + 276;
      var maxTW = sx + sw - tx - 20;

      // Day pill
      roundRectPath(ctx, tx, sy + 44, 170, 36, 18);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 18px ' + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dayObj.full.toUpperCase(), tx + 85, sy + 63);

      // Main forecast text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = (forecastText.length > 36 ? '800 26px ' : '800 32px ') + FONT_STACK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(forecastText, tx, sy + heroH * 0.54, maxTW);

      // Secondary subtitle
      ctx.fillStyle = '#E0F2FE';
      ctx.font = '600 18px ' + FONT_STACK;
      ctx.fillText('Weather Forecast  \u2022  ' + weatherPhrase.toUpperCase(), tx, sy + heroH * 0.77, maxTW);

      // Enlarged 7-day forecast cards
      this._drawWeekStrip(ctx, sx, sy + heroH, sw, weekH, true);
    }

    ctx.restore();
  };

  StudioRenderer.prototype._drawWeekStrip = function (ctx, x, y, w, h, largeMode) {
    var Data = WeatherStudio.Data;
    var s = this.state;

    // Strip background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(x, y, w, h);

    // Subtle divider line
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(x, y, w, 2);

    var padX = 12;
    var gap = 8;
    var count = Data.DAYS.length;
    var cardW = (w - padX * 2 - gap * (count - 1)) / count;
    var cardH = h - (largeMode ? 28 : 22);
    var baseY = y + (h - cardH) * 0.5;

    for (var i = 0; i < count; i++) {
      var d = Data.DAYS[i];
      var wObjs = Data.getWeathersForDay(s.forecast, d.id);
      var isActive = d.id === s.activeDay;

      var cx = x + padX + i * (cardW + gap);
      var cy = isActive ? baseY - 5 : baseY;
      var ch = isActive ? cardH + 6 : cardH;

      ctx.save();
      if (isActive) {
        ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
        ctx.shadowBlur = 14;
      }

      roundRectPath(ctx, cx, cy, cardW, ch, 12);
      ctx.fillStyle = isActive ? 'rgba(30, 58, 138, 0.95)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.lineWidth = isActive ? 3.5 : 1.5;
      ctx.strokeStyle = isActive ? '#FACC15' : 'rgba(148, 163, 184, 0.25)';
      ctx.stroke();
      ctx.restore();

      // Day label
      ctx.fillStyle = isActive ? '#FEF08A' : '#CBD5E1';
      ctx.font = (isActive ? '800 ' : '700 ') + (largeMode ? '19px ' : '16px ') + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.short.toUpperCase(), cx + cardW * 0.5, cy + (largeMode ? 24 : 18));

      // Weather SVG icon(s) (1, 2, or 3)
      var midX = cx + cardW * 0.5;
      var midY = cy + ch * 0.51;
      if (wObjs.length === 1) {
        var singleSize = largeMode ? (isActive ? 70 : 62) : (isActive ? 54 : 48);
        this._drawWeatherIcon(ctx, wObjs[0], midX, midY, singleSize);
      } else if (wObjs.length === 2) {
        var pairSize = largeMode ? 44 : 38;
        var pairOffset = largeMode ? 21 : 18;
        this._drawWeatherIcon(ctx, wObjs[0], midX - pairOffset, midY, pairSize);
        this._drawWeatherIcon(ctx, wObjs[1], midX + pairOffset, midY, pairSize);
      } else {
        var triSize = largeMode ? 36 : 30;
        var triOffsetX = largeMode ? 19 : 16;
        var triOffsetY = largeMode ? 15 : 12;
        this._drawWeatherIcon(ctx, wObjs[0], midX - triOffsetX, midY - triOffsetY * 0.7, triSize);
        this._drawWeatherIcon(ctx, wObjs[1], midX + triOffsetX, midY - triOffsetY * 0.7, triSize);
        this._drawWeatherIcon(ctx, wObjs[2], midX, midY + triOffsetY, triSize);
      }

      // Compact weather label(s)
      var compactLabel = wObjs
        .map(function (w) {
          return w.label;
        })
        .join(' & ');
      ctx.fillStyle = isActive ? '#FFFFFF' : '#94A3B8';
      ctx.font = (isActive ? '700 ' : '600 ') + (largeMode ? '14px ' : '12px ') + FONT_STACK;
      ctx.fillText(compactLabel, midX, cy + ch - (largeMode ? 20 : 14), cardW - 8);
    }
  };

  StudioRenderer.prototype._drawPresenter = function (ctx, videoElement) {
    var hasVideo =
      videoElement &&
      videoElement.readyState >= 2 &&
      videoElement.videoWidth > 0 &&
      videoElement.videoHeight > 0;

    if (!hasVideo) {
      return;
    }

    if (this.state.chromaEnabled && this.chromaKey) {
      var processed = this.chromaKey.processFrame(videoElement);
      if (!processed) {
        return;
      }

      // Stand life-sized on the left presenter area (x: 0..640), bottom-aligned to y: 720
      // Center of the 16:9 camera aligns around x = 275 so the child stands right beside the TV monitor
      var destH = 590;
      var destW = Math.round(destH * (16 / 9)); // ~1049px
      var dx = Math.round(275 - destW * 0.5);
      var dy = 720 - destH;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 72, 640, 648);
      ctx.clip();
      ctx.drawImage(processed, dx, dy, destW, destH);
      ctx.restore();
    } else {
      // Non-chroma mode: neat rounded TV Picture-in-Picture frame on the left
      var fx = 34;
      var fy = 112;
      var fw = 454;
      var fh = 486;

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      roundRectPath(ctx, fx, fy, fw, fh, 22);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.restore();

      ctx.save();
      roundRectPath(ctx, fx + 6, fy + 6, fw - 12, fh - 12, 17);
      ctx.clip();

      var mirror = this.chromaKey && this.chromaKey.options ? this.chromaKey.options.mirror : true;
      if (mirror) {
        ctx.translate(fx + fw, 0);
        ctx.scale(-1, 1);
        drawImageCover(ctx, videoElement, 6, fy + 6, fw - 12, fh - 12);
      } else {
        drawImageCover(ctx, videoElement, fx + 6, fy + 6, fw - 12, fh - 12);
      }
      ctx.restore();

      // Crisp TV frame border
      ctx.save();
      roundRectPath(ctx, fx, fy, fw, fh, 22);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();

      // Small reporter pill at bottom of PiP frame
      var tagW = 148;
      var tagH = 32;
      var tagX = fx + (fw - tagW) * 0.5;
      var tagY = fy + fh - tagH - 14;
      roundRectPath(ctx, tagX, tagY, tagW, tagH, 16);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 14px ' + FONT_STACK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WEATHER REPORTER', tagX + tagW * 0.5, tagY + tagH * 0.5 + 1);
      ctx.restore();
    }
  };

  StudioRenderer.prototype._drawTopHeader = function (ctx, t) {
    var station = (this.state.stationName || 'CLASS 4 WEATHER NEWS').trim() || 'CLASS 4 WEATHER NEWS';

    ctx.save();
    ctx.font = '800 22px ' + FONT_STACK;
    var textW = ctx.measureText(station.toUpperCase()).width;
    var badgeX = 28;
    var badgeY = 18;
    var badgeH = 44;
    var badgeW = Math.min(textW + 52, 560);

    // Station badge
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 12);
    var grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY);
    grad.addColorStop(0, '#1D4ED8');
    grad.addColorStop(1, '#2563EB');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.stroke();

    // Gold vertical accent bar
    roundRectPath(ctx, badgeX + 10, badgeY + 9, 6, badgeH - 18, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 21px ' + FONT_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(station.toUpperCase(), badgeX + 26, badgeY + badgeH * 0.5 + 1, badgeW - 38);

    // LIVE / REC pill right next to station badge
    var pillX = badgeX + badgeW + 12;
    var pillY = badgeY + 3;
    var pillH = 38;
    var isRec = !!this.state.isRecording;
    var pillW = isRec ? 102 : 98;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, 19);
    ctx.fillStyle = isRec ? '#DC2626' : 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isRec ? '#FCA5A5' : 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    var pulse = isRec ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 7)) : 1.0;
    ctx.beginPath();
    ctx.arc(pillX + 22, pillY + pillH * 0.5, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = isRec ? 'rgba(255, 255, 255, ' + pulse.toFixed(2) + ')' : '#EF4444';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px ' + FONT_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(isRec ? 'REC' : 'LIVE', pillX + 36, pillY + pillH * 0.5 + 1);
    ctx.restore();
  };

  StudioRenderer.prototype._drawTickerBar = function (ctx) {
    var Data = WeatherStudio.Data;
    var s = this.state;
    var dayObj = Data.getDayById(s.activeDay);
    var weatherObjs = Data.getWeathersForDay(s.forecast, dayObj.id);
    var tickerText = 'Weekly Weather Forecast  \u2022  ' + Data.formatForecastText(dayObj, weatherObjs, s.textMode);

    var ty = 656;
    var th = 64;

    ctx.save();
    // Main ticker bar background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(0, ty, 1280, th);

    // Top bright sky-blue accent border
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, ty, 1280, 3);

    // Left gold news block
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, ty + 3, 232, th - 3);

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 20px ' + FONT_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WEATHER NEWS', 116, ty + th * 0.5 + 2);

    // Ticker text
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 25px ' + FONT_STACK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tickerText, 258, ty + th * 0.5 + 2, 996);
    ctx.restore();
  };

  StudioRenderer.prototype._drawCountdown = function (ctx, count) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(0, 0, 1280, 720);

    ctx.shadowColor = 'rgba(15, 23, 42, 0.5)';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(640, 340, 118, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(30, 58, 138, 0.88)';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 132px ' + FONT_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), 640, 346);

    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 28px ' + FONT_STACK;
    ctx.fillText('Get ready!', 640, 500);
    ctx.restore();
  };

  WeatherStudio.StudioRenderer = StudioRenderer;
})(window);
