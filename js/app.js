(function () {
  'use strict';

  var STORAGE_KEY = 'class4_weather_studio_prefs_v1';
  var PRESET_GREEN = [36, 175, 74];
  var PRESET_BLUE = [28, 102, 214];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function formatTimeMs(ms) {
    var totalSeconds = Math.max(0, Math.floor((ms || 0) / 1000));
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function loadSavedPrefs() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  function savePrefs(state) {
    try {
      var payload = {
        stationName: state.stationName,
        textMode: state.textMode,
        mapId: state.mapId,
        keyColor: state.keyColor,
        similarity: state.similarity,
        smoothness: state.smoothness,
        chromaEnabled: state.chromaEnabled,
        mirror: state.mirror
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore storage quota / private mode errors
    }
  }

  function initApp() {
    var WS = window.WeatherStudio || {};
    var Data = WS.Data;
    var ChromaKeyProcessor = WS.ChromaKeyProcessor;
    var StudioRenderer = WS.StudioRenderer;
    var StudioRecorder = WS.StudioRecorder;

    if (!Data || !ChromaKeyProcessor || !StudioRenderer || !StudioRecorder) {
      showGlobalBanner(
        'Ein Modul des Wetterstudios konnte nicht geladen werden. Bitte lade die Seite neu.',
        'error'
      );
      return;
    }

    var saved = loadSavedPrefs();

    var state = {
      step: 1,
      mapId: typeof saved.mapId === 'string' ? saved.mapId : 'uk',
      textMode: saved.textMode === 'sentence' ? 'sentence' : 'word',
      stationName: typeof saved.stationName === 'string' && saved.stationName.trim()
        ? saved.stationName
        : 'CLASS 4 WEATHER NEWS',
      forecast: Object.assign({}, Data.DEFAULT_FORECAST),
      plannerDay: 'mon',
      activeDay: 'mon',

      // Chroma-Key settings
      chromaEnabled: typeof saved.chromaEnabled === 'boolean' ? saved.chromaEnabled : true,
      keyColor: Array.isArray(saved.keyColor) && saved.keyColor.length === 3
        ? saved.keyColor.slice(0, 3)
        : PRESET_GREEN.slice(),
      keyColorName: 'Greenscreen-Grün',
      similarity: typeof saved.similarity === 'number' ? clamp(saved.similarity, 0.05, 0.65) : 0.30,
      smoothness: typeof saved.smoothness === 'number' ? clamp(saved.smoothness, 0.01, 0.25) : 0.08,
      spill: 0.45,
      maskView: 'normal',
      mirror: typeof saved.mirror === 'boolean' ? saved.mirror : true,
      pipetteActive: false,

      // Camera & Demo
      facingMode: 'user',
      isCameraRunning: false,
      demoMode: false,

      // Recording
      countdown: 0,
      isRecording: false,
      recordingStartedAt: 0
    };

    if (
      state.keyColor[0] === PRESET_BLUE[0] &&
      state.keyColor[1] === PRESET_BLUE[1] &&
      state.keyColor[2] === PRESET_BLUE[2]
    ) {
      state.keyColorName = 'Bluescreen-Blau';
    } else if (
      state.keyColor[0] !== PRESET_GREEN[0] ||
      state.keyColor[1] !== PRESET_GREEN[1] ||
      state.keyColor[2] !== PRESET_GREEN[2]
    ) {
      state.keyColorName = 'Deine Wandfarbe';
    }

    // DOM References
    var els = {
      cameraVideo: document.getElementById('cameraVideo'),
      statusBanner: document.getElementById('statusBanner'),
      statusBannerText: document.getElementById('statusBannerText'),
      statusBannerClose: document.getElementById('statusBannerClose'),

      navSteps: document.querySelectorAll('.step-btn'),
      step1View: document.getElementById('step1View'),
      step2View: document.getElementById('step2View'),
      step3View: document.getElementById('step3View'),

      // Step 1
      mapSelectorGrid: document.getElementById('mapSelectorGrid'),
      textModeWordBtn: document.getElementById('textModeWordBtn'),
      textModeSentenceBtn: document.getElementById('textModeSentenceBtn'),
      stationNameInput: document.getElementById('stationNameInput'),
      dayCardsGrid: document.getElementById('dayCardsGrid'),
      selectedDayBadge: document.getElementById('selectedDayBadge'),
      weatherButtonsGrid: document.getElementById('weatherButtonsGrid'),
      randomForecastBtn: document.getElementById('randomForecastBtn'),
      toStep2TopBtn: document.getElementById('toStep2TopBtn'),
      toStep2Btn: document.getElementById('toStep2Btn'),

      // Shared stage & Step 2
      labStageSlot: document.getElementById('labStageSlot'),
      studioStageSlot: document.getElementById('studioStageSlot'),
      canvasWrapper: document.getElementById('canvasWrapper'),
      studioCanvas: document.getElementById('studioCanvas'),
      tapTargetRing: document.getElementById('tapTargetRing'),
      pipetteHintPill: document.getElementById('pipetteHintPill'),
      sampleToast: document.getElementById('sampleToast'),
      cameraOverlay: document.getElementById('cameraOverlay'),
      overlayStartCamBtn: document.getElementById('overlayStartCamBtn'),
      overlayDemoModeBtn: document.getElementById('overlayDemoModeBtn'),

      viewBtns: document.querySelectorAll('[data-mask-view]'),
      keyColorSwatch: document.getElementById('keyColorSwatch'),
      keyColorLabel: document.getElementById('keyColorLabel'),
      keyColorRgb: document.getElementById('keyColorRgb'),
      presetGreenBtn: document.getElementById('presetGreenBtn'),
      presetBlueBtn: document.getElementById('presetBlueBtn'),
      pipetteModeBtn: document.getElementById('pipetteModeBtn'),

      similaritySlider: document.getElementById('similaritySlider'),
      similarityValue: document.getElementById('similarityValue'),
      smoothnessSlider: document.getElementById('smoothnessSlider'),
      smoothnessValue: document.getElementById('smoothnessValue'),
      chromaSlidersCard: document.getElementById('chromaSlidersCard'),
      noChromaToggle: document.getElementById('noChromaToggle'),

      labCameraToggleBtn: document.getElementById('labCameraToggleBtn'),
      labSwitchCameraBtn: document.getElementById('labSwitchCameraBtn'),
      mirrorCheckbox: document.getElementById('mirrorCheckbox'),
      demoModeBadge: document.getElementById('demoModeBadge'),
      backToStep1Btn: document.getElementById('backToStep1Btn'),
      toStep3TopBtn: document.getElementById('toStep3TopBtn'),
      toStep3Btn: document.getElementById('toStep3Btn'),

      // Step 3
      studioTextModeToggle: document.getElementById('studioTextModeToggle'),
      studioTextModeLabel: document.getElementById('studioTextModeLabel'),
      studioSwitchCamBtn: document.getElementById('studioSwitchCamBtn'),
      studioBackToLabBtn: document.getElementById('studioBackToLabBtn'),
      studioDayButtons: document.getElementById('studioDayButtons'),
      recTimer: document.getElementById('recTimer'),
      recToggleBtn: document.getElementById('recToggleBtn'),
      recBtnText: document.getElementById('recBtnText'),
      recSupportHint: document.getElementById('recSupportHint'),

      // Modals
      privacyBtn: document.getElementById('privacyBtn'),
      privacyModal: document.getElementById('privacyModal'),
      recordingModal: document.getElementById('recordingModal'),
      recordingDurationText: document.getElementById('recordingDurationText'),
      previewVideo: document.getElementById('previewVideo'),
      saveVideoBtn: document.getElementById('saveVideoBtn'),
      recordAgainBtn: document.getElementById('recordAgainBtn'),
      closeRecordingModalBtn: document.getElementById('closeRecordingModalBtn')
    };

    // Runtime instances
    var chromaKey = new ChromaKeyProcessor(1280, 720);
    var renderer = new StudioRenderer(els.studioCanvas, chromaKey);
    var recorder = new StudioRecorder();
    var mediaStream = null;
    var loopRunning = false;
    var countdownInterval = null;
    var timerInterval = null;
    var toastTimeout = null;
    var currentRecording = null;

    if (typeof renderer.loadAssets === 'function') {
      renderer.loadAssets();
    }

    // -----------------------------------------------------------------------
    // Status Banner Helpers
    // -----------------------------------------------------------------------
    function showGlobalBanner(message, type) {
      els.statusBannerText.textContent = message;
      els.statusBanner.classList.remove('is-error', 'is-success');
      if (type === 'error') els.statusBanner.classList.add('is-error');
      if (type === 'success') els.statusBanner.classList.add('is-success');
      els.statusBanner.hidden = false;
    }

    function hideGlobalBanner() {
      els.statusBanner.hidden = true;
    }

    els.statusBannerClose.addEventListener('click', hideGlobalBanner);

    // -----------------------------------------------------------------------
    // Sync State -> ChromaKey & StudioRenderer
    // -----------------------------------------------------------------------
    function syncEngineState() {
      chromaKey.setOptions({
        enabled: state.chromaEnabled,
        keyColor: state.keyColor,
        similarity: state.similarity,
        smoothness: state.smoothness,
        spill: state.spill,
        maskView: state.step === 2 ? state.maskView : 'normal',
        mirror: state.mirror
      });

      var displayStation = state.stationName.trim() || 'CLASS 4 WEATHER NEWS';
      renderer.setState({
        forecast: Object.assign({}, state.forecast),
        activeDay: state.activeDay,
        mapId: state.mapId,
        textMode: state.textMode,
        stationName: displayStation,
        countdown: state.countdown,
        isRecording: state.isRecording,
        labMode: state.step === 2,
        chromaEnabled: state.chromaEnabled
      });
    }

    function ensureRenderLoop(shouldRun) {
      if (shouldRun && !loopRunning) {
        renderer.startLoop(els.cameraVideo);
        loopRunning = true;
      } else if (!shouldRun && loopRunning) {
        renderer.stopLoop();
        loopRunning = false;
      }
    }

    // -----------------------------------------------------------------------
    // Step Navigation
    // -----------------------------------------------------------------------
    function goToStep(stepNumber) {
      if (state.isRecording || state.countdown > 0) {
        showGlobalBanner('Bitte stoppe zuerst die laufende Aufnahme, bevor du den Schritt wechselst.', 'error');
        return;
      }

      state.step = stepNumber;
      hideGlobalBanner();

      // Update stepper buttons
      els.navSteps.forEach(function (btn) {
        var isTarget = Number(btn.getAttribute('data-step')) === stepNumber;
        btn.classList.toggle('is-active', isTarget);
        btn.setAttribute('aria-current', isTarget ? 'step' : 'false');
      });

      // Toggle views
      els.step1View.hidden = stepNumber !== 1;
      els.step2View.hidden = stepNumber !== 2;
      els.step3View.hidden = stepNumber !== 3;

      // Move shared canvas wrapper into the active stage
      if (stepNumber === 2) {
        els.labStageSlot.appendChild(els.canvasWrapper);
        ensureRenderLoop(true);
      } else if (stepNumber === 3) {
        state.maskView = 'normal';
        state.pipetteActive = false;
        updateMaskViewButtons();
        updatePipetteUI();
        els.studioStageSlot.appendChild(els.canvasWrapper);
        renderStudioDayButtons();
        ensureRenderLoop(true);
      } else {
        ensureRenderLoop(false);
      }

      syncEngineState();
      updateCameraUI();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    els.navSteps.forEach(function (btn) {
      btn.addEventListener('click', function () {
        goToStep(Number(btn.getAttribute('data-step')));
      });
    });

    els.toStep2TopBtn.addEventListener('click', function () { goToStep(2); });
    els.toStep2Btn.addEventListener('click', function () { goToStep(2); });
    els.backToStep1Btn.addEventListener('click', function () { goToStep(1); });
    els.toStep3TopBtn.addEventListener('click', function () { goToStep(3); });
    els.toStep3Btn.addEventListener('click', function () { goToStep(3); });
    els.studioBackToLabBtn.addEventListener('click', function () { goToStep(2); });

    // -----------------------------------------------------------------------
    // Step 1: Map Selector, Text Mode, Station Name, 7-Day Planner
    // -----------------------------------------------------------------------
    function renderMapSelector() {
      els.mapSelectorGrid.innerHTML = '';
      Data.MAPS.forEach(function (mapObj) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-card' + (state.mapId === mapObj.id ? ' is-selected' : '');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(state.mapId === mapObj.id));

        var thumbHtml = mapObj.image
          ? '<img src="' + mapObj.image + '" alt="' + mapObj.label + '">'
          : '<div class="map-thumb-week"><span>📅</span><span>Mon – Sun</span></div>';

        btn.innerHTML =
          '<div class="map-thumb">' + thumbHtml + '</div>' +
          '<span class="map-card-title">' + mapObj.label + '</span>' +
          '<span class="map-card-sub">' + mapObj.subtitle + '</span>';

        btn.addEventListener('click', function () {
          state.mapId = mapObj.id;
          savePrefs(state);
          renderMapSelector();
          syncEngineState();
        });

        els.mapSelectorGrid.appendChild(btn);
      });
    }

    function updateTextModeUI() {
      var isWord = state.textMode === 'word';
      els.textModeWordBtn.classList.toggle('is-active', isWord);
      els.textModeWordBtn.setAttribute('aria-checked', String(isWord));
      els.textModeSentenceBtn.classList.toggle('is-active', !isWord);
      els.textModeSentenceBtn.setAttribute('aria-checked', String(!isWord));
      els.studioTextModeLabel.textContent = isWord ? 'Wort' : 'Satz';
    }

    function setTextMode(mode) {
      state.textMode = mode === 'sentence' ? 'sentence' : 'word';
      savePrefs(state);
      updateTextModeUI();
      renderDayCards();
      syncEngineState();
    }

    els.textModeWordBtn.addEventListener('click', function () { setTextMode('word'); });
    els.textModeSentenceBtn.addEventListener('click', function () { setTextMode('sentence'); });
    els.studioTextModeToggle.addEventListener('click', function () {
      setTextMode(state.textMode === 'word' ? 'sentence' : 'word');
    });

    els.stationNameInput.value = state.stationName;
    els.stationNameInput.addEventListener('input', function () {
      state.stationName = els.stationNameInput.value;
      savePrefs(state);
      syncEngineState();
    });

    function renderDayCards() {
      els.dayCardsGrid.innerHTML = '';
      Data.DAYS.forEach(function (dayObj) {
        var weatherId = state.forecast[dayObj.id] || 'sunny';
        var weatherObj = Data.getWeatherById(weatherId) || Data.WEATHERS[0];
        var isSelected = state.plannerDay === dayObj.id;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'day-card' + (isSelected ? ' is-selected' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', String(isSelected));

        var previewText = Data.formatForecastText(dayObj, weatherObj, state.textMode);

        btn.innerHTML =
          '<span class="day-card-name">' + dayObj.full + '</span>' +
          '<span class="day-card-icon">' + weatherObj.svg + '</span>' +
          '<span class="day-card-preview">' + previewText + '</span>';

        btn.addEventListener('click', function () {
          state.plannerDay = dayObj.id;
          state.activeDay = dayObj.id;
          renderDayCards();
          renderWeatherPicker();
          syncEngineState();
        });

        els.dayCardsGrid.appendChild(btn);
      });
    }

    function renderWeatherPicker() {
      var selectedDayObj = Data.getDayById(state.plannerDay) || Data.DAYS[0];
      var currentWeatherId = state.forecast[selectedDayObj.id] || 'sunny';
      els.selectedDayBadge.textContent = selectedDayObj.full;

      els.weatherButtonsGrid.innerHTML = '';
      Data.WEATHERS.forEach(function (weatherObj) {
        var isSelected = currentWeatherId === weatherObj.id;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'weather-btn' + (isSelected ? ' is-selected' : '');
        btn.style.background = weatherObj.bg || '#ffffff';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isSelected));

        btn.innerHTML =
          '<span class="weather-btn-icon">' + weatherObj.svg + '</span>' +
          '<span class="weather-btn-label">' + weatherObj.label + '</span>';

        btn.addEventListener('click', function () {
          state.forecast[selectedDayObj.id] = weatherObj.id;
          renderDayCards();
          renderWeatherPicker();
          renderStudioDayButtons();
          syncEngineState();
        });

        els.weatherButtonsGrid.appendChild(btn);
      });
    }

    els.randomForecastBtn.addEventListener('click', function () {
      var ids = Data.WEATHERS.map(function (w) { return w.id; });
      Data.DAYS.forEach(function (dayObj) {
        var pick = ids[Math.floor(Math.random() * ids.length)];
        state.forecast[dayObj.id] = pick;
      });
      renderDayCards();
      renderWeatherPicker();
      renderStudioDayButtons();
      syncEngineState();
    });

    // -----------------------------------------------------------------------
    // Step 2: Chroma-Key Lab Controls & Tap-to-Sample
    // -----------------------------------------------------------------------
    function updateKeyColorUI() {
      var r = Math.round(state.keyColor[0]);
      var g = Math.round(state.keyColor[1]);
      var b = Math.round(state.keyColor[2]);
      els.keyColorSwatch.style.backgroundColor = 'rgb(' + r + ', ' + g + ', ' + b + ')';
      els.keyColorLabel.textContent = state.keyColorName;
      els.keyColorRgb.textContent = 'RGB(' + r + ', ' + g + ', ' + b + ')';
    }

    function updateSlidersUI() {
      var simPct = Math.round(state.similarity * 100);
      var smoothPct = Math.round(state.smoothness * 100);
      els.similaritySlider.value = String(simPct);
      els.similarityValue.textContent = simPct + ' %';
      els.smoothnessSlider.value = String(smoothPct);
      els.smoothnessValue.textContent = smoothPct + ' %';

      els.noChromaToggle.checked = !state.chromaEnabled;
      var groups = els.chromaSlidersCard.querySelectorAll('.slider-group');
      groups.forEach(function (grp) {
        grp.classList.toggle('is-disabled', !state.chromaEnabled);
      });
    }

    function updateMaskViewButtons() {
      els.viewBtns.forEach(function (btn) {
        var isMatch = btn.getAttribute('data-mask-view') === state.maskView;
        btn.classList.toggle('is-active', isMatch);
        btn.setAttribute('aria-checked', String(isMatch));
      });
    }

    function updatePipetteUI() {
      els.pipetteModeBtn.classList.toggle('is-active', state.pipetteActive);
      els.pipetteHintPill.hidden = !(state.step === 2 && state.pipetteActive && state.isCameraRunning);
    }

    els.viewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.maskView = btn.getAttribute('data-mask-view') || 'normal';
        updateMaskViewButtons();
        syncEngineState();
      });
    });

    els.presetGreenBtn.addEventListener('click', function () {
      state.keyColor = PRESET_GREEN.slice();
      state.keyColorName = 'Greenscreen-Grün';
      state.chromaEnabled = true;
      state.pipetteActive = false;
      savePrefs(state);
      updateKeyColorUI();
      updateSlidersUI();
      updatePipetteUI();
      syncEngineState();
    });

    els.presetBlueBtn.addEventListener('click', function () {
      state.keyColor = PRESET_BLUE.slice();
      state.keyColorName = 'Bluescreen-Blau';
      state.chromaEnabled = true;
      state.pipetteActive = false;
      savePrefs(state);
      updateKeyColorUI();
      updateSlidersUI();
      updatePipetteUI();
      syncEngineState();
    });

    els.pipetteModeBtn.addEventListener('click', function () {
      if (!state.isCameraRunning) {
        showGlobalBanner('Starte zuerst die Kamera, damit du deine Wand im Bild antippen kannst.', 'info');
        return;
      }
      state.pipetteActive = !state.pipetteActive;
      updatePipetteUI();
    });

    els.similaritySlider.addEventListener('input', function () {
      state.similarity = clamp(Number(els.similaritySlider.value) / 100, 0.05, 0.65);
      savePrefs(state);
      updateSlidersUI();
      syncEngineState();
    });

    els.smoothnessSlider.addEventListener('input', function () {
      state.smoothness = clamp(Number(els.smoothnessSlider.value) / 100, 0.01, 0.25);
      savePrefs(state);
      updateSlidersUI();
      syncEngineState();
    });

    els.noChromaToggle.addEventListener('change', function () {
      state.chromaEnabled = !els.noChromaToggle.checked;
      savePrefs(state);
      updateSlidersUI();
      syncEngineState();
    });

    els.mirrorCheckbox.checked = state.mirror;
    els.mirrorCheckbox.addEventListener('change', function () {
      state.mirror = els.mirrorCheckbox.checked;
      savePrefs(state);
      syncEngineState();
    });

    // Tap directly on canvas in Step 2 to sample wall color
    function showTapFeedback(offsetX, offsetY, rgb) {
      els.tapTargetRing.style.left = offsetX + 'px';
      els.tapTargetRing.style.top = offsetY + 'px';
      els.tapTargetRing.style.borderColor = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      els.tapTargetRing.classList.remove('is-animating');
      // Force reflow to restart animation
      void els.tapTargetRing.offsetWidth;
      els.tapTargetRing.classList.add('is-animating');

      els.sampleToast.textContent = 'Geheimfarbe gespeichert! RGB(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')';
      els.sampleToast.hidden = false;
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(function () {
        els.sampleToast.hidden = true;
      }, 2200);
    }

    function handleCanvasTap(event) {
      if (state.step !== 2 || !state.isCameraRunning) return;

      var rect = els.studioCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var clientX = event.clientX;
      var clientY = event.clientY;
      var offsetX = clamp(clientX - rect.left, 0, rect.width);
      var offsetY = clamp(clientY - rect.top, 0, rect.height);

      var canvasNormX = offsetX / rect.width;
      var canvasNormY = offsetY / rect.height;

      var normX = canvasNormX;
      var normY = canvasNormY;

      // In normal TV studio preview, the presenter video is drawn on the left side
      // (destH=590, destW=round(590*16/9), centered at x=275, bottom-aligned to y=720, clipped to x:0..640)
      if (state.maskView === 'normal') {
        var cx = canvasNormX * 1280;
        var cy = canvasNormY * 720;

        if (typeof renderer.getPresenterRect === 'function') {
          var pRect = renderer.getPresenterRect();
          if (pRect && pRect.w > 0 && pRect.h > 0) {
            normX = clamp((cx - pRect.x) / pRect.w, 0.02, 0.98);
            normY = clamp((cy - pRect.y) / pRect.h, 0.02, 0.98);
          }
        } else {
          if (cx > 660) {
            els.sampleToast.textContent = 'Tippe links im Bild auf deine Wand (hinter dir)!';
            els.sampleToast.hidden = false;
            clearTimeout(toastTimeout);
            toastTimeout = setTimeout(function () {
              els.sampleToast.hidden = true;
            }, 2200);
            return;
          }
          var destH = 590;
          var destW = Math.round(destH * (16 / 9));
          var dx = Math.round(275 - destW * 0.5);
          var dy = 720 - destH;
          normX = clamp((cx - dx) / destW, 0.02, 0.98);
          normY = clamp((cy - dy) / destH, 0.02, 0.98);
        }
      }

      var sampled = chromaKey.sampleColorAt(els.cameraVideo, normX, normY);
      if (Array.isArray(sampled) && sampled.length === 3) {
        state.keyColor = [
          Math.round(sampled[0]),
          Math.round(sampled[1]),
          Math.round(sampled[2])
        ];
        state.keyColorName = 'Deine Wandfarbe';
        state.chromaEnabled = true;
        state.pipetteActive = false;
        savePrefs(state);
        updateKeyColorUI();
        updateSlidersUI();
        updatePipetteUI();
        syncEngineState();
        showTapFeedback(offsetX, offsetY, state.keyColor);
      }
    }

    els.studioCanvas.addEventListener('pointerdown', handleCanvasTap);

    // -----------------------------------------------------------------------
    // Camera Management (iPad Safari + Desktop Chrome/Edge/Firefox)
    // -----------------------------------------------------------------------
    function updateCameraUI() {
      els.cameraOverlay.hidden = state.isCameraRunning || state.demoMode;
      els.demoModeBadge.hidden = !state.demoMode;
      els.labCameraToggleBtn.textContent = state.isCameraRunning
        ? '⏹️ Kamera stoppen'
        : '📷 Kamera starten';
      els.mirrorCheckbox.checked = state.mirror;
      updatePipetteUI();
    }

    function stopCamera() {
      if (mediaStream) {
        mediaStream.getTracks().forEach(function (track) {
          track.stop();
        });
        mediaStream = null;
      }
      els.cameraVideo.srcObject = null;
      state.isCameraRunning = false;
      updateCameraUI();
    }

    async function startCamera(facingModeOverride) {
      hideGlobalBanner();

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        var httpsHint = !window.isSecureContext
          ? ' Hinweis: Auf iPads & Computern erlaubt der Browser die Kamera nur über HTTPS (z. B. GitHub Pages) oder localhost.'
          : '';
        showGlobalBanner(
          'Kamera ist in diesem Browser gerade nicht verfügbar.' + httpsHint + ' Du kannst aber den Demo-Modus ohne Kamera testen!',
          'error'
        );
        return false;
      }

      if (facingModeOverride) {
        state.facingMode = facingModeOverride;
      }

      stopCamera();

      var videoConstraints = {
        facingMode: { ideal: state.facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      };

      var stream = null;
      var audioMissing = false;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: true
        });
      } catch (err) {
        // Retry video-only if audio permission/device failed
        if (err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError' || err.name === 'NotReadableError')) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: state.facingMode } },
              audio: false
            });
            audioMissing = true;
          } catch (videoErr) {
            handleCameraError(videoErr);
            return false;
          }
        } else {
          handleCameraError(err);
          return false;
        }
      }

      mediaStream = stream;
      els.cameraVideo.srcObject = stream;
      try {
        await els.cameraVideo.play();
      } catch (_playErr) {
        // Safari may resolve on loadedmetadata
      }

      state.isCameraRunning = true;
      state.demoMode = false;
      syncEngineState();
      updateCameraUI();

      if (audioMissing) {
        showGlobalBanner(
          'Kamera gestartet (ohne Mikrofon). Du kannst dein Wetterstudio testen – für Ton bitte ein Mikrofon erlauben.',
          'info'
        );
      }

      return true;
    }

    function handleCameraError(err) {
      var name = err && err.name ? err.name : '';
      var msg = 'Die Kamera konnte nicht gestartet werden.';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        msg = 'Kamera- oder Mikrofon-Zugriff wurde blockiert. Tippe in der Adresszeile auf das Kamera-/AA-Symbol und erlaube den Zugriff.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = 'An diesem Gerät wurde keine Kamera gefunden. Tippe auf „Demo-Modus ohne Kamera“, um das TV-Studio trotzdem anzusehen!';
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        msg = 'Die Kamera wird gerade von einer anderen App benutzt. Schließe andere Kamera-Apps und versuche es erneut.';
      } else if (!window.isSecureContext) {
        msg = 'Für die Kamera braucht der Browser eine sichere HTTPS-Verbindung (z. B. GitHub Pages) oder localhost.';
      }
      showGlobalBanner(msg, 'error');
      updateCameraUI();
    }

    function enableDemoMode() {
      stopCamera();
      state.demoMode = true;
      hideGlobalBanner();
      updateCameraUI();
      syncEngineState();
    }

    function switchCamera() {
      var nextFacing = state.facingMode === 'user' ? 'environment' : 'user';
      state.facingMode = nextFacing;
      state.mirror = nextFacing === 'user';
      savePrefs(state);
      els.mirrorCheckbox.checked = state.mirror;
      syncEngineState();
      if (state.isCameraRunning) {
        startCamera(nextFacing);
      } else {
        startCamera(nextFacing);
      }
    }

    els.overlayStartCamBtn.addEventListener('click', function () { startCamera(); });
    els.overlayDemoModeBtn.addEventListener('click', enableDemoMode);
    els.labCameraToggleBtn.addEventListener('click', function () {
      if (state.isCameraRunning) {
        stopCamera();
      } else {
        startCamera();
      }
    });
    els.labSwitchCameraBtn.addEventListener('click', switchCamera);
    els.studioSwitchCamBtn.addEventListener('click', switchCamera);

    // -----------------------------------------------------------------------
    // Step 3: Live Studio Day Buttons & Recording Lifecycle
    // -----------------------------------------------------------------------
    function renderStudioDayButtons() {
      els.studioDayButtons.innerHTML = '';
      Data.DAYS.forEach(function (dayObj) {
        var weatherId = state.forecast[dayObj.id] || 'sunny';
        var weatherObj = Data.getWeatherById(weatherId) || Data.WEATHERS[0];
        var isActive = state.activeDay === dayObj.id;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'studio-day-btn' + (isActive ? ' is-active' : '');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isActive));

        btn.innerHTML =
          '<span class="studio-day-emoji" aria-hidden="true">' + weatherObj.emoji + '</span>' +
          '<span class="studio-day-short">' + dayObj.short + '</span>';

        btn.addEventListener('click', function () {
          state.activeDay = dayObj.id;
          renderStudioDayButtons();
          syncEngineState();
        });

        els.studioDayButtons.appendChild(btn);
      });
    }

    var recorderSupported = typeof StudioRecorder.isSupported === 'function'
      ? StudioRecorder.isSupported()
      : false;

    if (!recorderSupported) {
      els.recToggleBtn.disabled = true;
      els.recSupportHint.hidden = false;
    }

    function updateRecButtonUI() {
      els.recToggleBtn.classList.remove('is-recording', 'is-countdown');
      els.recTimer.classList.remove('is-recording');

      if (state.countdown > 0) {
        els.recToggleBtn.classList.add('is-countdown');
        els.recBtnText.textContent = 'Startet in ' + state.countdown + ' … (Abbrechen)';
      } else if (state.isRecording) {
        els.recToggleBtn.classList.add('is-recording');
        els.recTimer.classList.add('is-recording');
        els.recBtnText.textContent = 'Aufnahme stoppen';
      } else {
        els.recBtnText.textContent = 'Aufnahme starten';
      }
    }

    function cancelCountdown() {
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      state.countdown = 0;
      syncEngineState();
      updateRecButtonUI();
    }

    function startCountdownAndRecord() {
      hideGlobalBanner();
      state.countdown = 3;
      els.recTimer.textContent = '00:00';
      syncEngineState();
      updateRecButtonUI();

      countdownInterval = setInterval(function () {
        state.countdown -= 1;
        if (state.countdown > 0) {
          syncEngineState();
          updateRecButtonUI();
        } else {
          clearInterval(countdownInterval);
          countdownInterval = null;
          beginRecordingNow();
        }
      }, 1000);
    }

    function beginRecordingNow() {
      try {
        recorder.start(els.studioCanvas, mediaStream);
        state.isRecording = true;
        state.recordingStartedAt = Date.now();
        syncEngineState();
        updateRecButtonUI();

        timerInterval = setInterval(function () {
          var elapsed = Date.now() - state.recordingStartedAt;
          els.recTimer.textContent = formatTimeMs(elapsed);
        }, 250);
      } catch (err) {
        state.isRecording = false;
        syncEngineState();
        updateRecButtonUI();
        showGlobalBanner(
          'Die Aufnahme konnte nicht gestartet werden (' + (err && err.message ? err.message : 'Unbekannter Fehler') + ').',
          'error'
        );
      }
    }

    async function stopRecordingNow() {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }

      els.recToggleBtn.disabled = true;
      try {
        var result = await recorder.stop();
        state.isRecording = false;
        syncEngineState();
        updateRecButtonUI();
        openRecordingPreview(result);
      } catch (err) {
        state.isRecording = false;
        syncEngineState();
        updateRecButtonUI();
        showGlobalBanner('Fehler beim Beenden der Aufnahme. Bitte versuche es noch einmal.', 'error');
      } finally {
        els.recToggleBtn.disabled = !recorderSupported;
      }
    }

    els.recToggleBtn.addEventListener('click', function () {
      if (!recorderSupported) return;
      if (state.countdown > 0) {
        cancelCountdown();
      } else if (state.isRecording) {
        stopRecordingNow();
      } else {
        startCountdownAndRecord();
      }
    });

    // -----------------------------------------------------------------------
    // Modals (Privacy & Recording Preview)
    // -----------------------------------------------------------------------
    function openModal(modalEl) {
      modalEl.hidden = false;
    }

    function closeModal(modalEl) {
      modalEl.hidden = true;
    }

    els.privacyBtn.addEventListener('click', function () {
      openModal(els.privacyModal);
    });

    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-close-modal');
        var target = document.getElementById(id);
        if (target) closeModal(target);
      });
    });

    els.privacyModal.addEventListener('click', function (event) {
      if (event.target === els.privacyModal) closeModal(els.privacyModal);
    });

    function cleanupCurrentRecording() {
      els.previewVideo.pause();
      els.previewVideo.removeAttribute('src');
      els.previewVideo.load();
      if (currentRecording && currentRecording.url) {
        try {
          URL.revokeObjectURL(currentRecording.url);
        } catch (_e) {
          // ignore
        }
      }
      currentRecording = null;
    }

    function openRecordingPreview(recording) {
      cleanupCurrentRecording();
      currentRecording = recording;

      if (recording && recording.url) {
        els.previewVideo.src = recording.url;
        els.recordingDurationText.textContent = 'Dauer: ' + formatTimeMs(recording.durationMs);
        openModal(els.recordingModal);
      }
    }

    function closeRecordingPreviewAndReset() {
      closeModal(els.recordingModal);
      cleanupCurrentRecording();
      els.recTimer.textContent = '00:00';
    }

    els.saveVideoBtn.addEventListener('click', function () {
      if (!currentRecording) return;
      var safePrefix = (state.stationName || 'weather-forecast')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'weather-forecast';
      recorder.download(currentRecording, safePrefix);
      showGlobalBanner(
        'Dein Video wurde gespeichert! Auf dem iPad findest du es in der App „Dateien“ unter „Downloads“.',
        'success'
      );
    });

    els.recordAgainBtn.addEventListener('click', closeRecordingPreviewAndReset);
    els.closeRecordingModalBtn.addEventListener('click', closeRecordingPreviewAndReset);

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (!els.privacyModal.hidden) closeModal(els.privacyModal);
        if (!els.recordingModal.hidden) closeRecordingPreviewAndReset();
      }
    });

    // Clean up media tracks if user leaves page
    window.addEventListener('beforeunload', function () {
      stopCamera();
      cleanupCurrentRecording();
    });

    // -----------------------------------------------------------------------
    // Initial Render
    // -----------------------------------------------------------------------
    renderMapSelector();
    updateTextModeUI();
    renderDayCards();
    renderWeatherPicker();
    renderStudioDayButtons();
    updateKeyColorUI();
    updateSlidersUI();
    updateMaskViewButtons();
    updateCameraUI();
    updateRecButtonUI();
    syncEngineState();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
