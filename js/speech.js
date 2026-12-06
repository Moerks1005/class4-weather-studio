(function (global) {
  'use strict';

  var WeatherStudio = (global.WeatherStudio = global.WeatherStudio || {});

  var cachedVoice = null;
  var sequenceActive = false;

  function isSupported() {
    return typeof global.speechSynthesis !== 'undefined' && typeof global.SpeechSynthesisUtterance !== 'undefined';
  }

  function pickEnglishVoice() {
    if (!isSupported()) {
      return null;
    }
    var voices = global.speechSynthesis.getVoices() || [];
    if (!voices.length) {
      return cachedVoice;
    }

    // Prefer British English (en-GB) for German elementary English classes,
    // then any English voice.
    var enGBLocal = null;
    var enGB = null;
    var enLocal = null;
    var enAny = null;

    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      var lang = (v.lang || '').toLowerCase();
      if (lang.indexOf('en-gb') === 0 || lang.indexOf('en_gb') === 0) {
        if (v.localService && !enGBLocal) {
          enGBLocal = v;
        }
        if (!enGB) {
          enGB = v;
        }
      } else if (lang.indexOf('en') === 0) {
        if (v.localService && !enLocal) {
          enLocal = v;
        }
        if (!enAny) {
          enAny = v;
        }
      }
    }

    cachedVoice = enGBLocal || enGB || enLocal || enAny || null;
    return cachedVoice;
  }

  if (isSupported() && typeof global.speechSynthesis.addEventListener === 'function') {
    global.speechSynthesis.addEventListener('voiceschanged', function () {
      pickEnglishVoice();
    });
  }

  function stop() {
    sequenceActive = false;
    if (isSupported()) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {
        // Ignore cancel errors on older WebKit
      }
    }
  }

  function speak(text, options) {
    if (!isSupported() || !text) {
      if (options && typeof options.onEnd === 'function') {
        options.onEnd();
      }
      return false;
    }

    var opts = options || {};
    stop();

    var utter = new global.SpeechSynthesisUtterance(String(text));
    var voice = pickEnglishVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang || 'en-GB';
    } else {
      utter.lang = 'en-GB';
    }

    utter.rate = opts.slow ? 0.74 : 0.95;
    utter.pitch = 1.0;

    if (typeof opts.onStart === 'function') {
      utter.onstart = opts.onStart;
    }
    if (typeof opts.onEnd === 'function') {
      utter.onend = opts.onEnd;
      utter.onerror = opts.onEnd;
    }

    global.speechSynthesis.speak(utter);
    return true;
  }

  function speakSequence(items, options) {
    var opts = options || {};
    if (!isSupported() || !Array.isArray(items) || items.length === 0) {
      if (typeof opts.onEnd === 'function') {
        opts.onEnd();
      }
      return false;
    }

    stop();
    sequenceActive = true;
    var index = 0;

    function next() {
      if (!sequenceActive || index >= items.length) {
        sequenceActive = false;
        if (typeof opts.onEnd === 'function') {
          opts.onEnd();
        }
        return;
      }

      var currentIdx = index;
      var text = items[index++];
      if (typeof opts.onItemStart === 'function') {
        opts.onItemStart(currentIdx, text);
      }

      var utter = new global.SpeechSynthesisUtterance(String(text));
      var voice = pickEnglishVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang || 'en-GB';
      } else {
        utter.lang = 'en-GB';
      }
      utter.rate = opts.slow ? 0.74 : 0.95;
      utter.pitch = 1.0;

      utter.onend = function () {
        if (sequenceActive) {
          global.setTimeout(next, 240);
        }
      };
      utter.onerror = function () {
        sequenceActive = false;
        if (typeof opts.onEnd === 'function') {
          opts.onEnd();
        }
      };

      global.speechSynthesis.speak(utter);
    }

    next();
    return true;
  }

  WeatherStudio.Speech = {
    isSupported: isSupported,
    speak: speak,
    speakSequence: speakSequence,
    stop: stop
  };
})(window);
