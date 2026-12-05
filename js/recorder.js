(function (global) {
  'use strict';

  var WeatherStudio = (global.WeatherStudio = global.WeatherStudio || {});

  var MIME_CANDIDATES = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];

  function selectBestMimeType() {
    if (typeof global.MediaRecorder === 'undefined') {
      return '';
    }
    if (typeof global.MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    for (var i = 0; i < MIME_CANDIDATES.length; i++) {
      if (global.MediaRecorder.isTypeSupported(MIME_CANDIDATES[i])) {
        return MIME_CANDIDATES[i];
      }
    }
    return '';
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function StudioRecorder() {
    this._mediaRecorder = null;
    this._canvasStream = null;
    this._combinedStream = null;
    this._chunks = [];
    this._startTime = 0;
    this._mimeType = '';
  }

  StudioRecorder.isSupported = function () {
    return (
      typeof global.MediaRecorder !== 'undefined' &&
      typeof global.HTMLCanvasElement !== 'undefined' &&
      typeof global.HTMLCanvasElement.prototype.captureStream === 'function'
    );
  };

  StudioRecorder.prototype.start = function (canvasElement, audioMediaStream) {
    if (!StudioRecorder.isSupported()) {
      throw new Error('MediaRecorder or canvas.captureStream is not supported in this browser.');
    }
    if (!canvasElement) {
      throw new Error('A canvas element is required to start recording.');
    }

    this._chunks = [];
    this._canvasStream = canvasElement.captureStream(30);

    var tracks = [];
    var videoTracks = this._canvasStream.getVideoTracks();
    for (var i = 0; i < videoTracks.length; i++) {
      tracks.push(videoTracks[i]);
    }

    if (audioMediaStream && typeof audioMediaStream.getAudioTracks === 'function') {
      var audioTracks = audioMediaStream.getAudioTracks();
      for (var j = 0; j < audioTracks.length; j++) {
        if (audioTracks[j].readyState === 'live') {
          tracks.push(audioTracks[j]);
        }
      }
    }

    this._combinedStream = new MediaStream(tracks);
    this._mimeType = selectBestMimeType();

    var options = { videoBitsPerSecond: 3500000 };
    if (this._mimeType) {
      options.mimeType = this._mimeType;
    }

    var recorder;
    try {
      recorder = new global.MediaRecorder(this._combinedStream, options);
    } catch (e) {
      // Fallback without explicit options if browser rejects bitrate/codec combo
      recorder = this._mimeType
        ? new global.MediaRecorder(this._combinedStream, { mimeType: this._mimeType })
        : new global.MediaRecorder(this._combinedStream);
    }

    var self = this;
    recorder.ondataavailable = function (event) {
      if (event.data && event.data.size > 0) {
        self._chunks.push(event.data);
      }
    };

    this._mediaRecorder = recorder;
    this._startTime = Date.now();
    recorder.start(250);
  };

  StudioRecorder.prototype.stop = function () {
    var self = this;

    return new Promise(function (resolve, reject) {
      var recorder = self._mediaRecorder;
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }

      recorder.onerror = function (event) {
        self._cleanupStreams();
        reject(event && event.error ? event.error : new Error('Recording failed.'));
      };

      recorder.onstop = function () {
        var durationMs = Math.max(0, Date.now() - self._startTime);
        var actualMime =
          recorder.mimeType ||
          self._mimeType ||
          (self._chunks[0] && self._chunks[0].type) ||
          'video/webm';
        var blob = new Blob(self._chunks, { type: actualMime });
        var url = URL.createObjectURL(blob);
        var extension = actualMime.toLowerCase().indexOf('mp4') !== -1 ? 'mp4' : 'webm';

        self._cleanupStreams();
        self._mediaRecorder = null;
        self._chunks = [];

        resolve({
          blob: blob,
          url: url,
          mimeType: actualMime,
          extension: extension,
          durationMs: durationMs
        });
      };

      try {
        recorder.stop();
      } catch (err) {
        self._cleanupStreams();
        reject(err);
      }
    });
  };

  StudioRecorder.prototype._cleanupStreams = function () {
    // Only stop the canvas video tracks; keep caller's audioMediaStream alive for re-recording
    if (this._canvasStream) {
      var vTracks = this._canvasStream.getTracks();
      for (var i = 0; i < vTracks.length; i++) {
        vTracks[i].stop();
      }
      this._canvasStream = null;
    }
    this._combinedStream = null;
  };

  StudioRecorder.prototype.download = function (recording, filenamePrefix) {
    if (!recording || !recording.url) {
      return;
    }
    var prefix = filenamePrefix || 'weather-forecast';
    var ext = recording.extension || 'webm';
    var now = new Date();
    var stamp =
      now.getFullYear() +
      pad2(now.getMonth() + 1) +
      pad2(now.getDate()) +
      '-' +
      pad2(now.getHours()) +
      pad2(now.getMinutes()) +
      pad2(now.getSeconds());

    var link = document.createElement('a');
    link.href = recording.url;
    link.download = prefix + '-' + stamp + '.' + ext;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(function () {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    }, 1000);
  };

  WeatherStudio.StudioRecorder = StudioRecorder;
})(window);
