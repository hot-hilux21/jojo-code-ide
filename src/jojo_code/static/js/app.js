/* ============================================================
   Jojo Code - Frontend logic
   CodeMirror editor, code runner, config persistence, TTS
   ============================================================ */

(function () {
  'use strict';

  // ---------- Translations ----------
  // The server renders the page in the chosen language and embeds the same
  // catalogue here, so every string below comes from one JSON file rather
  // than being written out twice. A missing key shows the key itself, which
  // is deliberate: tests/test_i18n.py fails on that, and a reader would
  // rather see a gap than silently get English in the middle of Hindi.
  var CATALOGUE = {};
  var META = { locale: 'en', direction: 'ltr' };
  // Colour name → hex code dictionary for readers who know the name
  // but not the hex equivalent. Looked up when a hex input loses focus
  // or when the reader types a recognised name.
  var colourDictionary = {
    'aliceblue': '#f0f8ff', 'antiquewhite': '#faebd7', 'aqua': '#00ffff',
    'aquamarine': '#7fffd4', 'azure': '#f0ffff', 'beige': '#f5f5dc',
    'bisque': '#ffe4c4', 'black': '#000000', '#blue': '#0000ff',
    'blanchedalmond': '#ffebcd', 'brown': '#a52a2a', 'burlywood': '#deb887',
    'cadetblue': '#5f9ea0', 'chartreuse': '#7fff00', 'chocolate': '#d2691e',
    'coral': '#ff7f50', 'cornflowerblue': '#6495ed', 'cornsilk': '#fff8dc',
    'crimson': '#dc143c', 'cyan': '#00ffff', 'darkblue': '#00008b',
    'darkcyan': '#008b8b', 'darkgoldenrod': '#b8860b', 'darkgray': '#a9a9a9',
    'darkgreen': '#006400', 'darkgrey': '#a9a9a9', 'darkkhaki': '#bdb76b',
    'darkmagenta': '#8b008b', 'darkolivegreen': '#556b2f', 'darkorange': '#ff8c00',
    'darkorchid': '#9932cc', 'darkred': '#8b0000', 'darksalmon': '#e9967a',
    'darkseagreen': '#8fbc8f', 'darkslateblue': '#483d8b', 'darkslategray': '#2f4f4f',
    'darkturquoise': '#00ced1', 'darkviolet': '#9400d3', 'deeppink': '#ff1493',
    'deepskyblue': '#00bfff', 'dimgray': '#696969', 'dodgerblue': '#1e90ff',
    'firebrick': '#b22222', 'floralwhite': '#fffaf0', 'forestgreen': '#228b22',
    'fuchsia': '#ff00ff', 'gainsboro': '#dcdcdc', 'ghostwhite': '#f8f8ff',
    'gold': '#ffd700', 'goldenrod': '#daa520', 'gray': '#808080',
    'green': '#008000', 'greenyellow': '#adff2f', 'grey': '#808080',
    'honeydew': '#f0fff0', 'hotpink': '#ff69b4', 'indianred': '#cd5c5c',
    'indigo': '#4b0082', 'ivory': '#fffff0', 'khaki': '#f0e68c',
    'lavender': '#e6e6fa', 'lavenderblush': '#fff0f5', 'lawngreen': '#7cfb00',
    'lemonchiffon': '#fffacd', 'lightblue': '#add8e6', 'lightcoral': '#f08080',
    'lightcyan': '#e0ffff', 'lightgoldenrodyellow': '#fafad2',
    'lightgray': '#d3d3d3', 'lightgreen': '#90ee90', 'lightgrey': '#d3d3d3',
    'lightpink': '#ffb6c1', 'lightsalmon': '#ffa07a', 'lightseagreen': '#20b2aa',
    'lightskyblue': '#87cefa', 'lightslategray': '#778899',
    'lightsteelblue': '#b0c4de', 'lightyellow': '#ffffe0', 'lime': '#00ff00',
    'limegreen': '#32cd32', 'linen': '#faf0e6', 'magenta': '#ff00ff',
    'maroon': '#800000', 'mediumaquamarine': '#66cdaa', 'mediumblue': '#0000cd',
    'mediumorchid': '#ba55d3', 'mediumpurple': '#9370db', 'mediumseagreen': '#3cb371',
    'mediumslateblue': '#7b68ee', 'mediumspringgreen': '#00fa9a',
    'mediumturquoise': '#48d1cc', 'mediumvioletred': '#c71585', 'midnightblue': '#191970',
    'mintcream': '#f5fffa', 'mistyrose': '#ffe4e1', 'moccasin': '#ffe4b5',
    'navajowhite': '#ffdead', 'oldlace': '#fdf5e6', 'olive': '#808000',
    'olivedrab': '#6b8e23', 'orange': '#ffa500', 'orangered': '#ff4500',
    'orchid': '#da70d6', 'palegoldenrod': '#eee8aa', 'palegreen': '#98fb98',
    'paleturquoise': '#afeeee', 'palevioletred': '#db7093', 'papayawhip': '#ffefd5',
    'peachpuff': '#ffdab9', 'peru': '#cd853f', 'pink': '#ffc0cb',
    'plum': '#dda0dd', 'powderblue': '#b0e0e6', 'purple': '#800080',
    'rebeccapurple': '#663399', 'red': '#ff0000', 'rosybrown': '#bc8f8f',
    'royalblue': '#4169e1', 'saddlebrown': '#8b4513', 'salmon': '#fa8072',
    'sandybrown': '#f4a460', 'seagreen': '#2e8b57', 'seashell': '#fff5ee',
    'sienna': '#a0522d', 'silver': '#c0c0c0', 'skyblue': '#87ceeb',
    'slateblue': '#6a5acd', 'slategray': '#708090', 'snow': '#fffafa',
    'springgreen': '#00ff7f', 'steelblue': '#4682b4', 'tan': '#d2b48c',
    'teal': '#008080', 'thistle': '#d8bfd8', 'tomato': '#ff6347',
    'turquoise': '#40e0d0', 'violet': '#ee82ee', 'wheat': '#f5deb3',
    'white': '#ffffff', 'whitesmoke': '#f5f5f5', 'yellow': '#ffff00',
    'yellowgreen': '#9acd32',
  };
  //
  // Embedded in the page rather than fetched, because the tint has to be right
  // the first time it is painted. /api/themes may not have answered yet, and a
  // tint mixed against a placeholder background is unreadable.
  var PANEL_INFO = {};
  try {
    CATALOGUE = JSON.parse(document.getElementById('i18n-data').textContent) || {};
    META = JSON.parse(document.getElementById('i18n-meta').textContent) || META;
  } catch (err) {
    // No embedded catalogue: fall back to whatever the server already put
    // in the page. The page still works, just without JS-side strings.
  }

  try {
    PANEL_INFO = JSON.parse(
      document.getElementById('panel-info').textContent
    ) || {};
  } catch (err) {
    PANEL_INFO = {};
  }

  function t(key) {
    var text = CATALOGUE[key];
    if (typeof text !== 'string') return key;
    var args = Array.prototype.slice.call(arguments, 1);
    for (var i = 0; i < args.length; i++) {
      text = text.split('{' + i + '}').join(args[i]);
    }
    return text;
  }

  // ---------- Elements ----------
  var editorEl = document.getElementById('editor');
  var outputEl = document.getElementById('output');
  function breakLongSentences(text) {
    if (!text) return text;
    var sentences = String(text).match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [String(text)];
    var out = [];
    var count = 0;
    for (var i = 0; i < sentences.length; i++) {
      var s = sentences[i].trim();
      if (!s) continue;
      var words = s.split(/\s+/).filter(Boolean).length;
      if (count > 0 && count + words > 15) { out.push(''); count = 0; }
      out.push(s);
      count += words;
    }
    return out.join('\n');
  }

  var errorPanel = document.getElementById('error-panel');
  var errorMessage = document.getElementById('error-message');
  var errorTypeSelect = document.getElementById('error-type');
  var errorState = { friendly: '', original: '', line: null };
  var btnRun = document.getElementById('btn-run');
  var btnStop = document.getElementById('btn-stop');
  var btnClear = document.getElementById('btn-clear');
  var btnTts = document.getElementById('tts-toggle');
  var btnSave = document.getElementById('btn-save');
  var btnOpen = document.getElementById('btn-open');
  var btnReadLine = document.getElementById('btn-read-line');
  var fileInput = document.getElementById('file-input');
  var fontSelect = document.getElementById('font-select');
  var fontSize = document.getElementById('font-size');
  var fontSizeLabel = document.getElementById('font-size-label');
  var fontWeight = document.getElementById('font-weight');
  var fontWeightLabel = document.getElementById('font-weight-label');
  var lineHeight = document.getElementById('line-height');
  var lineHeightLabel = document.getElementById('line-height-label');
  var letterSpacing = document.getElementById('letter-spacing');
  var letterSpacingLabel = document.getElementById('letter-spacing-label');
  var wordSpacing = document.getElementById('word-spacing');
  var wordSpacingLabel = document.getElementById('word-spacing-label');
  var blurIntensity = document.getElementById('blur-intensity');
  var blurIntensityLabel = document.getElementById('blur-intensity-label');
  var blurField = document.getElementById('blur-field');
  var themeSelect = document.getElementById('theme-select');
  var contrastSelect = document.getElementById('contrast-select');
  var focusMode = document.getElementById('focus-mode');
  // Fade style: dim everything back, or soften it with a blur. One saved
  // value, with a copy in the editor strip. Focus mode alone decides when
  // it shows; off and gutter leave the screen sharp.
  var blurType = document.getElementById('blur-type');
  var paneBlurType = document.getElementById('pane-blur-type');
  // The fade dropdown in the editor strip's top right, plus the sliders that
  // dropdown shows. The dropdown writes the same focus_mode as the Settings
  // dropdown; the code slider writes the same blur_intensity, and the three
  // pane sliders each write their own surface's fade, so the parts of a
  // faded screen never have to move together.
  var paneFadeMode = document.getElementById('pane-fade-mode');
  var paneEditorBlur = document.getElementById('pane-editor-blur');
  var paneEditorBlurLabel = document.getElementById('pane-editor-blur-label');
  // The line-number tick in the editor's strip, and the chevron that replaces
  // it while the numbers are hidden. They are the same setting as the focus
  // mode dropdown, so the mode is what both of them read and write.
  var lineNumbersToggle = document.getElementById('line-numbers-toggle');
  // The fade tick and its slider, in the same strip as the line-number tick.
  // They read and write the same two settings as the Settings panel, so the
  // two views are brought back in step whoever changed them.
  var ttsVoice = document.getElementById('tts-voice');
  var ttsRate = document.getElementById('tts-rate');
  var ttsRateLabel = document.getElementById('tts-rate-label');
  var ttsVoiceGenderEl = document.getElementById('tts-voice-gender');
  var ttsHoverScopeEl = document.getElementById('tts-hover-scope');
  var ttsHoverDelay = document.getElementById('tts-hover-delay');
  var ttsHoverDelayLabel = document.getElementById('tts-hover-delay-label');
  var ttsHoverCodeEl = document.getElementById('tts-hover-code');
  var ttsHoverOutputEl = document.getElementById('tts-hover-output');
  var ttsHoverShellEl = document.getElementById('tts-hover-shell');
  var ttsClickEl = document.getElementById('tts-click');
  var ttsClickState = document.getElementById('tts-click-state');
  var ttsState = document.getElementById('tts-state');
  var btnReduceMotion = document.getElementById('reduce-motion');
  var reduceMotionState = document.getElementById('reduce-motion-state');
  var soundButton = document.getElementById('sound-enabled');
  var soundState = document.getElementById('sound-enabled-state');
  var btnTestVoice = document.getElementById('btn-test-voice');
  var autoUpdateEl = document.getElementById('auto-update-toggle');
  var autoUpdateState = document.getElementById('auto-update-state');
  var btnCheckUpdate = document.getElementById('btn-check-update');
  var updateStatus = document.getElementById('update-status');
  var updateVersion = document.getElementById('update-version');
  var updateInstallRow = document.getElementById('update-install-row');
  var btnInstallUpdate = document.getElementById('btn-install-update');
  var updateRestartRow = document.getElementById('update-restart-row');
  var btnRestartUpdate = document.getElementById('btn-restart-update');
  var saveWarnDialog = document.getElementById('save-warn-dialog');
  var btnSaveWarnCancel = document.getElementById('btn-save-warn-cancel');
  var btnSaveWarnConfirm = document.getElementById('btn-save-warn-confirm');
  var updateNotice = document.getElementById('update-notice');
  var updateChannelEl = document.getElementById('update-channel');
  // What runs the program, what stops one, the record button beside each
  // list, and the line under each that says what happened. Read from the
  // lists rather than kept in parallel beside them, so a setting on screen
  // and the press that fires cannot drift apart.
  var runKeyEl = document.getElementById('run-key');
  var stopKeyEl = document.getElementById('stop-key');
  var btnRecordRun = document.getElementById('btn-record-run');
  var btnRecordStop = document.getElementById('btn-record-stop');
  var recordRunText = document.getElementById('record-run-text');
  var recordStopText = document.getElementById('record-stop-text');
  var keyRunStatus = document.getElementById('keys-run-status');
  var keyStopStatus = document.getElementById('keys-stop-status');
  var settingsDialog = document.getElementById('settings-dialog');
  var btnSettings = document.getElementById('btn-settings');
  var btnCredits = document.getElementById('btn-credits');
  var creditsDialog = document.getElementById('credits-dialog');
  var btnCreditsClose = document.getElementById('btn-credits-close');
  var creditsOpener = null;
  var btnSettingsClose = document.getElementById('btn-settings-close');
  var settingsStatus = document.getElementById('settings-status');
  var btnQuit = document.getElementById('btn-quit');
  var quitDialog = document.getElementById('quit-dialog');
  var btnQuitKeep = document.getElementById('btn-quit-keep');
  var btnQuitConfirm = document.getElementById('btn-quit-confirm');
  var glossaryDialog = document.getElementById('glossary-dialog');
  var btnGlossary = document.getElementById('btn-glossary');
  var btnGlossaryClose = document.getElementById('btn-glossary-close');
  var btnFeedback = document.getElementById('btn-feedback');
  var btnFeedbackClose = document.getElementById('btn-feedback-close');
  var btnFeedbackSend = document.getElementById('btn-feedback-send');
  var feedbackDialog = document.getElementById('feedback-dialog');
  var feedbackName = document.getElementById('feedback-name');
  var feedbackEmail = document.getElementById('feedback-email');
  var feedbackPositive = document.getElementById('feedback-positive');
  var feedbackNegative = document.getElementById('feedback-negative');
  var feedbackStatus = document.getElementById('feedback-status');
  var feedbackOpener = null;
  var glossarySearch = document.getElementById('glossary-search');
  var glossaryStatus = document.getElementById('glossary-status');
  var glossaryEmpty = document.getElementById('glossary-empty');
  var fontBundledNote = document.getElementById('font-bundled-note');
  var fontUpload = document.getElementById('font-upload');
  var btnRemoveFont = document.getElementById('btn-remove-font');
  var fontUploadStatus = document.getElementById('font-upload-status');
  // The same choice offered on the first-run screen, for a reader who has not
  // settled on one of the bundled fonts yet.
  var setupFontUpload = document.getElementById('setup-font-upload');
  var setupFontUploadStatus = document.getElementById('setup-font-upload-status');
  var sampleText = document.getElementById('sample-text');
  var fontPreview = document.getElementById('font-preview');
  var fontPreviewText = document.getElementById('font-preview-text');
  var previewStatus = document.getElementById('preview-status');
  var highlightColorHex = document.getElementById('highlight-color-hex');
  var highlightColorPicker = document.getElementById('highlight-color-picker');
  var highlightError = document.getElementById('highlight-error');
  var highlightStatus = document.getElementById('highlight-status');
  var btnResetHighlight = document.getElementById('btn-reset-highlight');
  var languageSelect = document.getElementById('language-select');
  // The first-run setup screen. These are null once the reader has
  // finished it, because the server stops rendering it - so every use
  // below has to cope with that, and none of it may run at all.
  var setupDialog = document.getElementById('setup-dialog');
  var setupProgress = document.getElementById('setup-progress');
  var setupStatus = document.getElementById('setup-status');
  var setupBack = document.getElementById('setup-back');
  var setupNext = document.getElementById('setup-next');
  var setupSkip = document.getElementById('setup-skip');
  var btnSetupAgain = document.getElementById('btn-setup-again');
  var btnResetConfig = document.getElementById('btn-reset-config');
  var btnResetAll = document.getElementById('btn-reset-all');
  var resetConfigTimer = null;
  var resetConfigArmed = false;
  var btnExportConfig = document.getElementById('btn-export-config');
  var btnImportConfig = document.getElementById('btn-import-config');
  var configFileInput = document.getElementById('config-file-input');
  var backupStatus = document.getElementById('backup-status');

  var body = document.body;
  var ttsEnabled = btnTts.getAttribute('aria-checked') === 'true';
  // True, false, or null while the reader has not chosen and the system
  // preference is standing in.
  var reduceMotion = null;
  var accessCode = localStorage.getItem('jojo_code_code') || '';
  var settingsOpener = null;
  var speechRate = 0.9;
  var speechVoiceName = '';
  var ttsHoverScopeValue = 'controls';
  var ttsHoverDelayMs = 600;
  var ttsHoverCode = false;
  var ttsHoverOutput = false;
  var ttsHoverShell = false;
  var ttsClickToSpeak = true;
  var ttsVoiceGenderValue = 'male';

  // The blur slider means something while "fade the other lines" or
  // "fade everything except the code" is on, so it is disabled rather than
  // hidden - hidden would make the panel jump around as you switch modes.
  function syncBlurField() {
    var fading = focusMode.value === 'lines' || focusMode.value === 'fade';
    blurField.classList.toggle('is-disabled', !fading);
    blurIntensity.disabled = !fading;
    if (paneEditorBlur) {
      paneEditorBlur.disabled = !fading;
      paneEditorBlur.setAttribute('aria-disabled', String(!fading));
    }
    // The pane sliders only mean something while everything fades, so they
    // are disabled (and hidden by the stylesheet) in the other two modes.
    ['output', 'shell', 'settings'].forEach(function (key) {
      var element = document.getElementById('fade-' + key);
      if (!element) return;
      element.disabled = focusMode.value !== 'fade';
      element.setAttribute('aria-disabled', String(focusMode.value !== 'fade'));
    });
  }

  function promptForAccessCode() {
    var code = window.prompt(t('error.access_code_prompt'));
    if (code) {
      accessCode = code;
      localStorage.setItem('jojo_code_code', code);
      return true;
    }
    return false;
  }

  // A few counts on the maintainer's dashboard. Nothing leaves this server.
  function recordEvent(event) {
    fetch('/api/analytics/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: event, access_code: accessCode }),
    }).catch(function () {});
  }

  var achievementNames = {
    first_account: t('achievement.first_account'),
    first_run: t('achievement.first_run'),
    first_shell: t('achievement.first_shell'),
    first_cloud: t('achievement.first_cloud'),
    first_feedback: t('achievement.first_feedback'),
    doom: t('achievement.doom')
  };
  var rankNames = {
    bronze: t('rank.bronze'), silver: t('rank.silver'), gold: t('rank.gold'),
    platinum: t('rank.platinum'), diamond: t('rank.diamond'),
    elite: t('rank.elite'), unreal: t('rank.unreal')
  };

  function loadProgress() {
    var summary = document.getElementById('progress-summary');
    var track = document.getElementById('progress-track');
    var fill = document.getElementById('progress-fill');
    if (!summary || !window.CURRENT_USER) return;
    fetch('/api/progress').then(function (r) { return r.json(); }).then(function (p) {
      if (!p) return;
      var text = t('progress.rank') + ': ' + p.label + ' | ' +
        t('progress.level') + ' ' + p.level + ' | ' +
        t('progress.xp') + ' ' + p.xp;
      if (p.next_rank) {
        text += ' | ' + t('progress.next') + ': ' + (rankNames[p.next_rank] || p.next_rank) +
          ' (' + p.into_rank + '/' + p.rank_span + ')';
      }
      summary.textContent = text;
      if (track && fill) {
        fill.style.width = p.percent + '%';
        track.setAttribute('aria-valuenow', String(p.percent));
      }
      var streak = document.getElementById('progress-streak');
      if (streak && p.streak) {
        streak.textContent = t('progress.streak') + ': ' + p.streak.current +
          ' (' + t('progress.streak_best', p.streak.best) + ')';
      }
      var optin = document.getElementById('lb-optin');
      if (optin) optin.checked = !!window.CURRENT_USER && p.optin;
    }).catch(function () {});
  }

  function awardAchievement(key) {
    if (!window.CURRENT_USER) return;
    fetch('/api/achievements/award', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.new) return;
      var status = document.getElementById('achievement-status');
      if (status) status.textContent = achievementNames[d.key] || d.key;
      loadAchievements();
      loadProgress();
    }).catch(function () {});
  }

  function loadAchievements() {
    var list = document.getElementById('achievement-list');
    if (!list || !window.CURRENT_USER) return;
    fetch('/api/achievements').then(function (r) { return r.json(); }).then(function (d) {
      var earned = (d && d.earned) || [];
      var all = (d && d.all) || [];
      list.textContent = '';
      all.forEach(function (key) {
        var has = earned.indexOf(key) >= 0;
        var item = document.createElement('li');
        item.className = 'badge' + (has ? ' earned' : '');
        var name = document.createElement('span');
        name.textContent = achievementNames[key] || key;
        var state = document.createElement('span');
        state.textContent = has ? '\u2713' : t('achievement.locked');
        state.setAttribute('aria-label', has ? t('achievement.title') : t('achievement.locked'));
        item.appendChild(name);
        item.appendChild(state);
        list.appendChild(item);
      });
    }).catch(function () {});
  }

  // ---------- CodeMirror setup ----------
  var editor = CodeMirror(editorEl, {
    mode: 'python',
    lineNumbers: true,
    matchBrackets: true,
    styleActiveLine: true,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    lineWrapping: true,
    value: '# Welcome to Jojo Code!\n# Write Python code and press Run (or Ctrl+Enter).\n\nprint("Hello, world!")\n\nfor i in range(3):\n    print("Counting:", i)\n'
  });
  // Autosave: one toggle in the coding toolbar. On, the code is kept in the
  // browser on every change; when signed in, the same code is also written
  // to the reader's account under the fixed name autosave.py. Off, nothing
  // is written. The Save button still puts a copy on the computer.
  var AUTOSAVE_KEY = 'jojo_code_autosave';
  var AUTOSAVE_FILE = 'autosave.py';
  var autosaveEnabled = (function () {
    try { return localStorage.getItem('jojo_code_autosave_enabled') !== 'off'; } catch (e) { return true; }
  })();
  function setAutosaveEnabled(value) {
    autosaveEnabled = value;
    try { localStorage.setItem('jojo_code_autosave_enabled', value ? 'on' : 'off'); } catch (e) {}
    if (!value) return;
    try { localStorage.setItem(AUTOSAVE_KEY, editor.getValue()); } catch (e) {}
    pushCloudCode();
  }
  // Restore the browser copy on load. It is the reader's own last session,
  // whether or not they are signed in.
  try {
    var saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved && saved.trim()) editor.setValue(saved);
  } catch (e) {}

  var cloudTimer = null;
  function pushCloudCode() {
    if (!window.CURRENT_USER || !autosaveEnabled) return;
    fetch('/api/user/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: AUTOSAVE_FILE, code: editor.getValue() }),
    }).then(function () { updateLastSaved(); }).catch(function () {});
  }
  editor.on('change', function () {
    if (!autosaveEnabled) return;
    try { localStorage.setItem(AUTOSAVE_KEY, editor.getValue()); } catch (e) {}
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = setTimeout(pushCloudCode, 2000);
  });
  // A signed-in reader finds their cloud copy waiting, unless the browser
  // copy is newer. Both hold the same file name now, so there is one source.
  if (window.CURRENT_USER) {
    fetch('/api/user/files/' + encodeURIComponent(AUTOSAVE_FILE)).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.success && typeof d.code === 'string' && d.code.trim()) {
        var local = '';
        try { local = localStorage.getItem(AUTOSAVE_KEY) || ''; } catch (e) {}
        if (!local.trim() || local === d.code) {
          editor.setValue(d.code);
          try { localStorage.setItem(AUTOSAVE_KEY, d.code); } catch (e) {}
        }
      }
    }).catch(function () {});
  }

  // ---------- Indentation helpers ----------
  var indentAddBtn = document.getElementById('pane-indent-add');
  var indentFixBtn = document.getElementById('pane-indent-fix');

  function indentSelection() {
    if (!editor) return;
    var doc = editor.getDoc();
    var from = doc.getCursor('from');
    var to = doc.getCursor('to');
    if (from.line === to.line && from.ch === to.ch) {
      doc.replaceRange('    ', { line: from.line, ch: 0 });
      return;
    }
    for (var l = from.line; l <= to.line; l++) {
      doc.replaceRange('    ', { line: l, ch: 0 });
    }
  }

  function expectedIndents(lines) {
    var exp = [];
    var indent = 0;
    for (var i = 0; i < lines.length; i++) {
      var trimmed = lines[i].trim();
      if (trimmed === '') { exp.push(0); continue; }
      if (/^(elif|else|except|finally)\b/.test(trimmed)) {
        indent = Math.max(0, indent - 4);
      }
      var base = indent;
      exp.push(base);
      if (trimmed.endsWith(':')) {
        indent += 4;
      }
    }
    return exp;
  }

  function collectIndentFaults() {
    var lines = editor.getValue().split('\n');
    var exp = expectedIndents(lines);
    var faults = [];
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var trimmed = raw.trim();
      if (trimmed === '') continue;
      var leading = raw.slice(0, raw.length - trimmed.length);
      var actual = leading.replace(/\t/g, '    ').length;
      var hasTab = /\t/.test(raw.slice(0, raw.length - trimmed.length));
      if (hasTab || actual !== exp[i]) {
        faults.push({ line: i, reason: hasTab ? 'tabs' : 'indent' });
      }
    }
    return { lines: lines, expected: exp, faults: faults };
  }

  function applyIndentFix(lines, expected, faultLines) {
    var set = {};
    for (var k = 0; k < faultLines.length; k++) set[faultLines[k]] = true;
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var trimmed = lines[i].trim();
      if (trimmed === '') { out.push(''); continue; }
      if (set[i]) {
        out.push(' '.repeat(expected[i]) + trimmed);
      } else {
        out.push(lines[i]);
      }
    }
    return out.join('\n');
  }

  function showIndentToast(message, lines) {
    var toast = document.createElement('div');
    toast.className = 'indent-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    var msg = document.createElement('span');
    msg.textContent = message;
    toast.appendChild(msg);
    if (lines && lines.length) {
      var info = document.createElement('button');
      info.type = 'button';
      info.className = 'btn btn-small indent-toast-info';
      info.textContent = t('indent.info_symbol');
      info.setAttribute('aria-label', t('indent.show_fixed_lines'));
      info.addEventListener('click', function () {
        var dlg = document.createElement('dialog');
        dlg.className = 'indent-info';
        var h = document.createElement('h3');
        h.textContent = t('indent.fixed_lines_title');
        dlg.appendChild(h);
        var ul = document.createElement('ul');
        for (var i = 0; i < lines.length; i++) {
          var li = document.createElement('li');
          li.textContent = t('trace.col_line') + ' ' + lines[i];
          ul.appendChild(li);
        }
        dlg.appendChild(ul);
        var close = document.createElement('button');
        close.type = 'button';
        close.className = 'btn btn-small';
        close.textContent = t('account.close');
        close.addEventListener('click', function () { dlg.close(); dlg.remove(); });
        dlg.appendChild(close);
        document.body.appendChild(dlg);
        dlg.showModal();
      });
      toast.appendChild(info);
    }
    document.body.appendChild(toast);
    setTimeout(function () {
      toast.classList.add('indent-toast-hide');
      setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 400);
    }, 2600);
  }

  function collectIndentFaults() {
    var lines = editor.getValue().split('\n');
    var faults = [];
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var trimmed = raw.trim();
      if (trimmed === '') continue;
      var leading = raw.slice(0, raw.length - trimmed.length);
      if (/\t/.test(leading) && / /.test(leading)) {
        faults.push({ line: i, reason: 'mixed' });
      }
    }
    return { lines: lines, faults: faults };
  }

  function applyIndentFix(lines, faultLines) {
    var set = {};
    for (var k = 0; k < faultLines.length; k++) set[faultLines[k]] = true;
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var trimmed = lines[i].trim();
      if (trimmed === '') { out.push(''); continue; }
      if (set[i]) {
        var leading = lines[i].slice(0, lines[i].length - trimmed.length);
        var spaces = leading.replace(/\t/g, '    ');
        out.push(spaces + trimmed);
      } else {
        out.push(lines[i]);
      }
    }
    return out.join('\n');
  }

  function fixIndentation() {
    if (!editor) return;
    var info = collectIndentFaults();
    if (info.faults.length === 0) {
      showIndentToast(t('indent.no_faults'));
      return;
    }
    var allAtOnce = confirm(t('indent.fix_all_prompt', info.faults.length));
    if (allAtOnce) {
      var fixedLines = info.faults.map(function (f) { return f.line + 1; });
      editor.setValue(applyIndentFix(info.lines, info.faults.map(function (f) { return f.line; })));
      showIndentToast(t('indent.fixed_all', fixedLines.join(', ')), fixedLines);
      return;
    }
    var remaining = info.faults.slice();
    var fixed = [];
    function step() {
      if (remaining.length === 0) {
        if (fixed.length) showIndentToast(t('indent.fixed_all', fixed.join(', ')), fixed);
        return;
      }
      var fault = remaining.shift();
      var lineNo = fault.line + 1;
      var yes = confirm(t('indent.fault_at', lineNo));
      if (yes) {
        var currentLines = editor.getValue().split('\n');
        editor.setValue(applyIndentFix(currentLines, [fault.line]));
        fixed.push(lineNo);
        showIndentToast(t('indent.fixed_one', lineNo), [lineNo]);
      }
      if (remaining.length > 0) {
        var next = confirm(t('indent.move_next'));
        if (next) step();
      } else {
        if (fixed.length) showIndentToast(t('indent.fixed_all', fixed.join(', ')), fixed);
      }
    }
    step();
  }

  function cleanupComments() {
    if (!editor) return;
    var lines = editor.getValue().split('\n');
    var changed = 0;
    var out = lines.map(function (line) {
      var m = line.match(/^(\s*)#([^\s!].*)$/);
      if (m && !/^\s*#!/.test(line)) {
        changed++;
        return m[1] + '# ' + m[2];
      }
      return line;
    });
    if (changed === 0) {
      showIndentToast(t('indent.no_faults'));
      return;
    }
    if (!confirm(changed === 1
      ? t('cleanup.fix_prompt_one', changed)
      : t('cleanup.fix_prompt_many', changed))) return;
    editor.setValue(out.join('\n'));
    showIndentToast(t('cleanup.done'));
  }

  var cleanupBtn = document.getElementById('pane-cleanup');
  if (cleanupBtn) cleanupBtn.addEventListener('click', cleanupComments);

  if (indentAddBtn) indentAddBtn.addEventListener('click', indentSelection);
  if (indentFixBtn) indentFixBtn.addEventListener('click', fixIndentation);

  // ---------- Clear code and shell ----------
  var clearBtn = document.getElementById('btn-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (hasUnsavedChanges && hasUnsavedChanges()) {
        if (!confirm(t('logo.refresh_confirm'))) return;
      }
      if (editor) editor.setValue('');
      savedSnapshot = editor ? editor.getValue() : '';
      var shellOut = document.getElementById('shell-output');
      if (shellOut) shellOut.textContent = '';
      var outputEl = document.getElementById('output');
      if (outputEl) outputEl.textContent = '';
    });
  }

  // ---------- Unsaved-changes tracking ----------
  // The last text we know is safely on disk (or was freshly loaded). If the
  // editor differs from this, the reader has typed something not yet saved,
  // and we owe them a warning before the window goes away. No change
  // listener is needed: comparing on demand is cheaper and cannot drift.
  var savedSnapshot = editor.getValue();

  // Clicking the logo refreshes the page, warning about unsaved code first.
  var brandLogo = document.querySelector('button.brand-logo');
  if (brandLogo) {
    brandLogo.addEventListener('click', function () {
      if (hasUnsavedChanges && hasUnsavedChanges()) {
        if (!confirm(t('logo.refresh_confirm'))) return;
      }
      location.reload();
    });
  }

  // Drag and drop a .py or .txt file onto the editor to load it.
  if (editorEl) {
    editorEl.addEventListener('dragover', function (e) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    editorEl.addEventListener('drop', function (e) {
      e.preventDefault();
      var files = e.dataTransfer ? e.dataTransfer.files : null;
      if (!files || !files.length) return;
      var file = files[0];
      if (!/\.(py|txt)$/i.test(file.name || '')) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        editor.setValue(ev.target.result || '');
        savedSnapshot = editor.getValue();
      };
      reader.readAsText(file);
    });
  }

  function hasUnsavedChanges() {
    return editor.getValue() !== savedSnapshot;
  }

  window.addEventListener('beforeunload', function (e) {
    if (!hasUnsavedChanges()) return;
    e.preventDefault();
    e.returnValue = '';
    return false;
  });

  // ---------- Theme colours ----------
  // The palettes live on the server (routes.THEMES) and arrive from
  // /api/themes. Keeping one copy means the code colours can never drift
  // away from the colours in style.css. Until the fetch lands we fall
  // back to the current theme's background so the editor never flashes
  // white.
  var themePalette = { bg: '#0b0b0b', fg: '#ffffff' };
  var contrastMode = 'normal';

  function fetchThemes() {
    return fetch('/api/themes')
      .then(function (res) { return res.json(); })
      .then(function (data) {
        Object.keys(data).forEach(function (key) {
          themePalette[key] = data[key];
        });
        populateThemeSelect(data);
        applyTheme(themeSelect.value);
      })
      .catch(function () {
        // Offline: the editor keeps its neutral fallback colours.
      });
  }

  function populateThemeSelect(themes) {
    var current = themeSelect.value || body.getAttribute('data-theme');
    themeSelect.innerHTML = '';
    Object.keys(themes).forEach(function (key) {
      var option = document.createElement('option');
      option.value = key;
      // Theme names are proper-noun-ish labels the reader has to scan, so
      // they come from the catalogue like every other visible word. The
      // server name is the fallback for a theme added without a translation.
      var translated = CATALOGUE['theme.' + key];
      option.textContent = typeof translated === 'string' ? translated : themes[key].name;
      if (key === current) option.selected = true;
      themeSelect.appendChild(option);
    });
  }

  // Extra-high contrast pushes the token colours apart without changing
  // the hue, so a reader who needs more separation gets it without
  // having to learn a new colour scheme.
  function contrastAdjust(hex) {
    if (contrastMode !== 'high') return hex;
    // When on a custom theme, the reader has already chosen readable colours,
    // so we only remap if the colour is in the high-contrast palette.
    // Otherwise return the original hex so the custom theme isn't broken.
    var c = contrastPalette[themeSelect.value] || contrastPalette.high;
    if (themeSelect.value === 'custom') {
      // Custom theme: only remap if the exact colour is in the palette
      return c[hex] !== undefined ? c[hex] : hex;
    }
    // Preset themes: remap freely from the palette
    return c[hex] || hex;
  }

  // High-contrast remaps, keyed by the exact base hex so a palette change
  // on the server can never silently skip a colour here. Each target is
  // pushed further from its background, not re-hued, so the theme still
  // looks like itself. Verified by tests/test_contrast.py.
  // Keys cover fg, gutter_fg and every syntax colour.
  var contrastPalette = {
    'high-contrast': {
      '#ffffff': '#ffffff', '#a8a8a8': '#d0d0d0', '#e8e8e8': '#ffffff',
      '#93e6a8': '#c9f5d6', '#ff9a9a': '#ffc9c9', '#93d4ff': '#c9e9ff',
      '#b4b4b4': '#e0e0e0', '#ffd93d': '#ffe98a'
    },
    dark: {
      '#e6e6e6': '#ffffff', '#98a0a8': '#c0c8d0',
      '#b9d99f': '#d6efc4', '#8fc0f5': '#c2ddff', '#93a18d': '#bccbb5',
      '#e3c583': '#f5e3bd', '#8ad4e8': '#c4eef7', '#c8cfd6': '#e4e9ee',
      '#c2cad2': '#dee4ea', '#dde2e8': '#f2f5f8'
    },
    pastel: {
      '#453f3a': '#000000', '#6b6258': '#4a443c',
      '#9a4a12': '#6d300a', '#427a20': '#2c5414', '#6f675c': '#4e4840',
      '#8a6412': '#5e440b', '#1f6a94': '#144a67', '#3a4a52': '#26333a',
      '#584f47': '#3a342e'
    },
    light: {
      '#2b2b2b': '#000000', '#565656': '#3a3a3a',
      '#7a1fa2': '#5c1478', '#1b6b2f': '#114a1f', '#5c5c5c': '#3d3d3d',
      '#a03000': '#702100', '#0057b8': '#003d80', '#3d3d3d': '#262626',
      '#4a4a4a': '#333333'
    },
    ocean: {
      '#e8eef7': '#f4f8fc', '#9fb0c4': '#b8c6d6',
      '#8fc7ff': '#a8d4ff', '#a8e6c1': '#c2f0d4', '#8fa3b8': '#a8b8c8',
      '#ffd98a': '#ffe6ab', '#7fd4ff': '#9adfff', '#dbe6f2': '#eaf1f8',
      '#b8c8da': '#ccd8e6', '#c2d0e0': '#d4deea'
    },
    forest: {
      '#e6efe6': '#f2f8f2', '#9cb3a0': '#b4c8b8',
      '#a8e6a8': '#c2f0c2', '#e6d9a8': '#f0e6c2', '#8fa893': '#a8bcaa',
      '#e6c88a': '#f0d8ab', '#8fd4c1': '#aae0d0', '#d8e6d8': '#e8f2e8',
      '#b0c4b4': '#c4d4c8', '#bcccb8': '#ccd8c8'
    },
    white: {
      '#1a1a1a': '#000000', '#595959': '#000000', '#8a1a1a': '#000000',
      '#1b5e20': '#000000', '#4d4d4d': '#000000', '#7a4b00': '#000000',
      '#0b4a8a': '#000000', '#4a1a1a': '#000000', '#333333': '#000000'
    },
    amoled: {
      '#f2f2f2': '#ffffff', '#a8a8a8': '#ffffff', '#ff9a9a': '#ffffff',
      '#93e6a8': '#ffffff', '#b4b4b4': '#ffffff', '#ffd93d': '#ffffff',
      '#93d4ff': '#ffffff', '#ffb3b3': '#ffffff', '#e0e0e0': '#ffffff'
    },
    red: {
      '#f5f0f0': '#ffffff', '#c0a8a8': '#ffffff', '#ff9a9a': '#ffffff',
      '#a8e6b8': '#ffffff', '#c4b4b4': '#ffffff', '#ffd98a': '#ffffff',
      '#ffb8b8': '#ffffff', '#ffc4c4': '#ffffff', '#e0d4d4': '#ffffff'
    },
    orange: {
      '#f7f2e8': '#ffffff', '#c4b69f': '#ffffff', '#ffb366': '#ffffff',
      '#b9e6a8': '#ffffff', '#c9beb0': '#ffffff', '#ffe08a': '#ffffff',
      '#ffc999': '#ffffff', '#ffcf9f': '#ffffff', '#e6dccd': '#ffffff'
    },
    yellow: {
      '#f7f4e6': '#ffffff', '#c8c0a0': '#ffffff', '#ffe066': '#ffffff',
      '#b9e6a8': '#ffffff', '#c9c3b0': '#ffffff', '#ffe9a0': '#ffffff',
      '#fff0b3': '#ffffff', '#ffecb3': '#ffffff', '#e8e2cc': '#ffffff'
    },
    green: {
      '#eef7ee': '#ffffff', '#a8c4ad': '#ffffff', '#a8e6a8': '#ffffff',
      '#d6e6a8': '#ffffff', '#b4c8b8': '#ffffff', '#ffe08a': '#ffffff',
      '#8fd4c1': '#ffffff', '#c2e6c2': '#ffffff', '#d8e8d8': '#ffffff'
    },
    blue: {
      '#eef4fb': '#ffffff', '#a4b8cc': '#ffffff', '#8fc7ff': '#ffffff',
      '#a8e6c1': '#ffffff', '#b0c0d0': '#ffffff', '#ffd98a': '#ffffff',
      '#7fd4ff': '#ffffff', '#c2d8f0': '#ffffff', '#d6e2ee': '#ffffff'
    },
    indigo: {
      '#f0eefb': '#ffffff', '#b0aac8': '#ffffff', '#b3a8ff': '#ffffff',
      '#a8e6c1': '#ffffff', '#bcb8cc': '#ffffff', '#ffd98a': '#ffffff',
      '#9fc4ff': '#ffffff', '#c8c0ff': '#ffffff', '#ded8f0': '#ffffff'
    },
    violet: {
      '#f7eefb': '#ffffff', '#c4a8cc': '#ffffff', '#e0a8ff': '#ffffff',
      '#a8e6c1': '#ffffff', '#c4b4c8': '#ffffff', '#ffd98a': '#ffffff',
      '#b8c4ff': '#ffffff', '#e8c0ff': '#ffffff', '#e6d8ee': '#ffffff'
    }
  };

  // The user's own colour for the line they are working on. Empty means
  // "use the theme". The highlight sits behind the code, so the rule is
  // the opposite of a text colour: instead of pushing the colour away
  // from the background until it is readable, a highlight that would
  // swallow the text is faded toward the background until the theme's
  // text clears AA on it. Either way the reader's hue is kept.
  var customHighlightColor = '';

  function highlightColour(palette) {
    if (customHighlightColor) {
      return ensureHighlightReadable(
        customHighlightColor, palette.bg, palette.fg);
    }
    // A palette that has not arrived yet carries neither key, and
    // "undefined33" is not a colour: it would be written into the theme
    // rules and quietly dropped, leaving no highlight at all.
    if (!palette.selection) return palette.highlight || '';
    return palette.highlight || palette.selection + '33';
  }

  // The <style> element the theme is written into. Created once and
  // reused, so a theme or colour change rewrites the rules rather than
  // stacking new ones.
  var themeStyleEl = null;

  function syncQuickThemeButtons(themeKey) {
    document.querySelectorAll('.theme-quick-btn[data-theme-mode]').forEach(function (btn) {
      var on = btn.getAttribute('data-theme-mode') === themeKey;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('active', on);
    });
  }

  function applyTheme(themeKey) {
    var c = themePalette[themeKey] || themePalette;
    if (!c.bg) return;
    // The bundled CodeMirror build applies the theme class (cm-s-*) but
    // ships without the defineTheme/defineStyle API, so the theme is
    // written as CSS rules instead of being registered with CodeMirror.
    // The rules target the class CodeMirror puts on the wrapper when the
    // theme option is set, which is exactly what defineTheme would have
    // generated. The style element is reused, so a theme or colour change
    // rewrites the rules rather than stacking new ones.
    var rules = [
      '.cm-s-accessible-theme { background: ' + c.bg + '; color: ' + contrastAdjust(c.fg) + ' }',
      '.cm-s-accessible-theme .CodeMirror-gutters { background-color: ' + c.gutter_bg + '; color: ' + c.gutter_fg + '; }',
      '.cm-s-accessible-theme .CodeMirror-linenumber { color: ' + c.gutter_fg + '; }',
      '.cm-s-accessible-theme .CodeMirror-cursor { border-left: 2px solid ' + c.cursor + '; }',
      '.cm-s-accessible-theme .CodeMirror-selected { background-color: ' + highlightColour(c) + '; }',
      '.cm-s-accessible-theme .CodeMirror-activeline-background { background-color: ' + highlightColour(c) + '; }',
      '.cm-s-accessible-theme .cm-keyword { color: ' + contrastAdjust(c.keyword) + '; font-weight: bold; }',
      '.cm-s-accessible-theme .cm-string { color: ' + contrastAdjust(c.string) + '; }',
      '.cm-s-accessible-theme .cm-comment { color: ' + contrastAdjust(c.comment) + '; font-style: italic; }',
      '.cm-s-accessible-theme .cm-number { color: ' + contrastAdjust(c.number) + '; }',
      '.cm-s-accessible-theme .cm-def { color: ' + contrastAdjust(c.function) + '; }',
      '.cm-s-accessible-theme .cm-variable-2 { color: ' + contrastAdjust(c.variable) + '; }',
      '.cm-s-accessible-theme .cm-variable-3 { color: ' + contrastAdjust(c.function) + '; }',
      '.cm-s-accessible-theme .cm-operator { color: ' + contrastAdjust(c.operator) + '; }',
      '.cm-s-accessible-theme .cm-punctuation { color: ' + contrastAdjust(c.punctuation) + '; }',
      '.cm-s-accessible-theme .cm-bracket { color: ' + contrastAdjust(c.punctuation) + '; }',
      '.cm-s-accessible-theme .cm-builtin { color: ' + contrastAdjust(c.function) + '; }',
      '.cm-s-accessible-theme .cm-atom { color: ' + contrastAdjust(c.number) + '; }',
      '.cm-s-accessible-theme .cm-meta { color: ' + contrastAdjust(c.comment) + '; }'
    ].join('\n');
    if (!themeStyleEl) {
      themeStyleEl = document.createElement('style');
      themeStyleEl.id = 'cm-theme-style';
      document.head.appendChild(themeStyleEl);
    }
    themeStyleEl.textContent = rules;
    editor.setOption('theme', 'accessible-theme');
    applyCustomChrome(themeKey);
    syncQuickThemeButtons(themeKey);
    updatePreview();
  }

  // ---------- The custom theme ----------
  // The reader's own theme. Ten colours are picked in Settings; the rest
  // of the palette is derived from them so the derived colours can never
  // cost contrast. The server is the authority (custom_palette and
  // custom_chrome in routes.py); these two functions are the browser's
  // copies, so a pick previews live and a theme change lands without a
  // reload. tests/test_contrast.py checks the server's derivation, and the
  // dom harness checks these against the same rules.
  var CUSTOM_CHROME_KEYS = [
    '--bg', '--fg', '--accent', '--accent-fg', '--panel-bg',
    '--panel-border', '--muted', '--error-bg', '--error-border',
    '--error-fg', '--error-line', '--focus-ring'
  ];

  // Only these picks are text drawn on a background, so only these have a
  // contrast question to answer. Asking the others the same question is
  // asking about nothing: the background measured against itself is 1:1, so
  // "Editor background" was flagged "Too low" the moment any other field was
  // touched, and the page and selection colours were judged against a
  // background they are not drawn on. Those are instrument panels, not text;
  // the text placed on them is clamped in customChrome, so no pick of theirs
  // can fail. The error message colour is text for the error wash and gets
  // the same question.
  var TEXT_ON_BACKGROUND = ['fg', 'keyword', 'string', 'comment',
    'number', 'function', 'error'];

  function customPalette(picks) {
    var T = AccessibleTint;
    var bg = T.parseHex(picks.bg);
    var fg = T.readableTextOn(bg, picks.fg);
    var keyword = T.readableTextOn(bg, picks.keyword);
    var string = T.readableTextOn(bg, picks.string);
    var comment = T.readableTextOn(bg, picks.comment);
    var number = T.readableTextOn(bg, picks.number);
    var fn = T.readableTextOn(bg, picks.function);
    var error = T.parseHex(picks.error || '#ff6b6b');
    // The page around the editor, picked on its own so a reader can set the
    // shell apart from the code. Read raw; text placed on it is clamped
    // against it in customChrome.
    var page = T.parseHex(picks.page || picks.bg);
    // Selected text is a picked colour, faded toward the background until
    // the foreground clears AA on it, the same way a panel tint is faded
    // toward its panel.
    var selection = T.toHex(T.tintReadableOn(
      picks.selection || T.mixHex(bg, fg, 0.25), bg, [fg]));
    var gutterBg = T.mixHex(bg, fg, 0.04);
    return {
      name: 'Custom',
      page: T.toHex(page),
      bg: T.toHex(bg),
      fg: fg,
      selection: selection,
      highlight: T.mixHex(bg, fg, 0.06),
      cursor: fg,
      gutter_bg: gutterBg,
      // Clamped against the background like every other text colour; the
      // gutter is only 4% away from it, so this clears on the gutter too.
      gutter_fg: T.readableTextOn(bg, T.mixHex(fg, bg, 0.35)),
      keyword: keyword,
      string: string,
      comment: comment,
      number: number,
      function: fn,
      error: T.toHex(error),
      variable: fg,
      operator: keyword,
      punctuation: fg
    };
  }

  function customChrome(palette) {
    var T = AccessibleTint;
    // The page the reader sees around the editor: its own picked colour,
    // falling back to the editor background for built-in themes.
    var pageHex = palette.page || palette.bg;
    var bg = T.parseHex(palette.bg);
    var page = T.parseHex(pageHex);
    // Body text is clamped against the page, not the editor, so it stays
    // readable wherever it lands.
    var fg = T.readableTextOn(page, palette.fg);
    var panel = T.parseHex(palette.gutter_bg);
    var accent = T.parseHex(palette.fg);
    var black = [0, 0, 0], white = [255, 255, 255];
    var accentFg;
    if (T.contrastRatio(black, accent) >= 4.5) {
      accentFg = '#000000';
    } else if (T.contrastRatio(white, accent) >= 4.5) {
      accentFg = '#ffffff';
    } else {
      // A mid-grey accent clears neither extreme. Fade it toward the page
      // until the extreme that clears on the page clears on it - the fade
      // always has a known-good side.
      accentFg = T.contrastRatio(white, page) >= T.contrastRatio(black, page)
        ? '#ffffff' : '#000000';
      accent = T.tintReadableOn(T.toHex(accent), page, [accentFg]);
    }
    var errorBg = T.mixHex(page, '#ff6b6b', 0.12);
    var errorFgBase, errorBorderBase;
    if (palette.error) {
      errorFgBase = palette.error; errorBorderBase = palette.error;
    } else if (T.luminance(page) < 0.5) {
      errorFgBase = '#ffb3b3'; errorBorderBase = '#ff6b6b';
    } else {
      errorFgBase = '#8f2f1a'; errorBorderBase = '#c0523f';
    }
    return {
      '--bg': pageHex,
      '--fg': fg,
      '--accent': T.toHex(accent),
      '--accent-fg': accentFg,
      '--panel-bg': palette.gutter_bg,
      '--panel-border': T.mixHex(page, fg, 0.2),
      '--muted': T.readableTextOn(panel, T.mixHex(fg, page, 0.25)),
      '--error-bg': errorBg,
      '--error-border': T.readableTextOn(errorBg, errorBorderBase),
      '--error-fg': T.readableTextOn(errorBg, errorFgBase),
      '--error-line': 'color-mix(in srgb, var(--error-border) 16%, transparent)',
      '--focus-ring': fg
    };
  }

  function applyCustomChrome(themeKey) {
    var palette = themePalette[themeKey];
    if (themeKey !== 'custom' || !palette || !palette.bg) {
      // A preset theme's chrome comes from the stylesheet. The inline
      // variables are removed so they cannot win the cascade over it.
      CUSTOM_CHROME_KEYS.forEach(function (key) {
        body.style.removeProperty(key);
      });
      return;
    }
    var chrome = customChrome(palette);
    Object.keys(chrome).forEach(function (key) {
      body.style.setProperty(key, chrome[key]);
    });
  }

  // ---------- Fonts ----------
  // The font stacks live in routes.py and arrive here on each <option>
  // as data-family, so there is only ever one copy of them. An earlier
  // version kept a second list in this file, which is how OpenDyslexic
  // could be listed but not actually load.
  var DEFAULT_FONT_FAMILY = '"OpenDyslexic3", "OpenDyslexic", "Atkinson Hyperlegible", "Nunito", "Mukta", "Almarai", "Andika", "Segoe UI", "Helvetica Neue", "Noto Sans", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Yu Gothic", "Hiragino Sans", "Noto Sans CJK JP", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", sans-serif';

  function fontFamilyFor(fontKey) {
    var option = fontSelect && fontSelect.querySelector(
      'option[value="' + (fontKey || '').replace(/"/g, '') + '"]');
    var family = option && option.getAttribute('data-family');
    return family || DEFAULT_FONT_FAMILY;
  }

  // ---------- Colour ----------
  // The user can pick any colour for their code. That is a genuine
  // accessibility risk: a pale yellow on a light theme, or near-black on
  // a dark one, is unreadable. Rather than block the choice, the colour
  // is moved - along the lightness axis only, so the hue the user chose
  // is preserved - until it clears WCAG AA (4.5:1) against the theme it
  // is being used on. Contrast-mode remapping still applies on top.
  function hexToRgb(hex) {
    var value = String(hex || '').replace('#', '').trim();
    if (value.length === 3) {
      value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16)
    };
  }

  function relativeLuminance(rgb) {
    var channels = [rgb.r, rgb.g, rgb.b].map(function (channel) {
      var part = channel / 255;
      return part <= 0.03928 ? part / 12.92
        : Math.pow((part + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrastRatio(first, second) {
    var a = relativeLuminance(first);
    var b = relativeLuminance(second);
    var lighter = Math.max(a, b);
    var darker = Math.min(a, b);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function rgbToHex(rgb) {
    return '#' + [rgb.r, rgb.g, rgb.b].map(function (channel) {
      return ('0' + Math.max(0, Math.min(255, Math.round(channel)))
        .toString(16)).slice(-2);
    }).join('');
  }

  function ensureReadable(hex, backgroundHex, minimum) {
    var target = minimum || 4.5;
    var rgb = hexToRgb(hex);
    var bg = hexToRgb(backgroundHex);
    if (!rgb || !bg) return hex;
    if (contrastRatio(rgb, bg) >= target) return rgbToHex(rgb);

    // Move away from the background, whichever end is closer, so the
    // user's hue is kept and only the brightness changes.
    var backgroundIsDark = relativeLuminance(bg) < 0.5;
    var step = backgroundIsDark ? 12 : -12;
    var moved = { r: rgb.r, g: rgb.g, b: rgb.b };
    for (var i = 0; i < 40; i++) {
      moved = {
        r: moved.r + step,
        g: moved.g + step,
        b: moved.b + step
      };
      if (moved.r < 0 || moved.r > 255 || moved.g < 0 || moved.g > 255
          || moved.b < 0 || moved.b > 255) {
        break;
      }
      if (contrastRatio(moved, bg) >= target) return rgbToHex(moved);
    }
    return backgroundIsDark ? '#ffffff' : '#000000';
  }

  // A highlight sits behind the text, so the direction is the reverse of
  // ensureReadable: a colour that would swallow the theme's text is faded
  // toward the background until the text clears AA on it. The background
  // is the safe anchor because the theme's own text already clears 4.5:1
  // against it, and contrast is monotonic along the fade, so the first
  // stop that passes is the lightest touch that works.
  function ensureHighlightReadable(hex, backgroundHex, textHex) {
    var rgb = hexToRgb(hex);
    var bg = hexToRgb(backgroundHex);
    var text = hexToRgb(textHex);
    if (!rgb || !bg || !text) return hex;
    if (contrastRatio(text, rgb) >= 4.5) return rgbToHex(rgb);
    for (var i = 0; i < 20; i++) {
      rgb = {
        r: Math.round(rgb.r + (bg.r - rgb.r) * 0.1),
        g: Math.round(rgb.g + (bg.g - rgb.g) * 0.1),
        b: Math.round(rgb.b + (bg.b - rgb.b) * 0.1)
      };
      if (contrastRatio(text, rgb) >= 4.5) return rgbToHex(rgb);
    }
    return rgbToHex(bg);
  }

  // The four places the chosen font can be used: the checkbox in the Font
  // group, the config key that tick saves under, and the token the
  // stylesheet reads for that area. One table, so the four are handled the
  // same way instead of repeating the same three lines four times.
  var FONT_AREAS = [
    { box: 'font-code', key: 'font_in_code', token: '--font-code' },
    { box: 'font-output', key: 'font_in_output', token: '--font-output' },
    { box: 'font-shell', key: 'font_in_shell', token: '--font-shell' },
    { box: 'font-ui', key: 'font_in_ui', token: '--font-ui' }
  ];

  function fontAreaBoxes() {
    return FONT_AREAS.map(function (area) {
      return { area: area, box: document.getElementById(area.box) };
    });
  }

  function applyFont(fontKey, familyOverride) {
    // The wizard offers the same fonts as radios rather than as the
    // settings <select>, so it passes the stack it was rendered with.
    // Reading it from the select would quietly fall back to the default
    // family and the preview would show the wrong font.
    var family = familyOverride || fontFamilyFor(fontKey);
    fontAreaBoxes().forEach(function (entry) {
      if (!entry.box || entry.box.checked) {
        // A ticked area takes the chosen font. It goes onto the token and
        // not straight onto the element, because the stylesheet is what
        // decides each pane's font: an inline family on the body was
        // ignored by the output and the shell, which name a token of their
        // own, and by CodeMirror, whose rule is marked important. Writing
        // the one value once is what makes it reach all four.
        body.style.setProperty(entry.area.token, family);
      } else {
        // Unticked, so the area keeps the font the stylesheet gives it on
        // its own. Removing the value rather than writing a default back
        // is what keeps that default in one place, in style.css.
        body.style.removeProperty(entry.area.token);
      }
    });
    // Font metrics changed - recalculate the gutter width so line
    // numbers never overlap the code.
    editor.refresh();
    updatePreview();
  }

  function applyFontSize(size) {
    // The page keeps its own size because the output and the shell size their
    // text relative to it, so that one still has to move.
    body.style.fontSize = size + 'px';
    // The editor does not use the page size. .editor and .CodeMirror both read
    // var(--font-size), and CodeMirror pins its own with !important, so the
    // inline font-size that used to be written here was already being ignored
    // by the code the reader is looking at. Writing the token instead is what
    // makes the slider reach the code at all - and it is written on the body so
    // that a pane which is still following the reading settings has something
    // to follow.
    body.style.setProperty('--font-size', size + 'px');
    fontSizeLabel.textContent = size + 'px';
    editor.refresh();
    updatePreview();
    // Every path that changes a reading setting comes through here, including
    // the notching buttons, which deliberately never fire the slider's own
    // event. Syncing here rather than in the sliders' listeners is what keeps
    // a following pane's number true whichever way the setting was moved.
    syncFollowingPanes();
  }

  // The weight is a token rather than an inline font-weight, so it reaches
  // the editor as well as the page: .CodeMirror reads var(--font-weight)
  // with !important, and an inline declaration would lose to that.
  function applyFontWeight(weight) {
    body.style.setProperty('--font-weight', String(weight));
    body.setAttribute('data-font-weight', weight);
    fontWeightLabel.textContent = weight;
    editor.refresh();
    updatePreview();
  }

  // These three were stored in the config and rendered onto <body>, but
  // nothing ever read them, so the settings did nothing. The tokens
  // already exist in style.css and body already consumes them, so all
  // that is needed is to write the new value.
  function applyLineHeight(value) {
    body.style.setProperty('--line-height', value);
    body.setAttribute('data-line-height', value);
    lineHeightLabel.textContent = value;
    editor.refresh();
    syncFollowingPanes();
  }

  function applyLetterSpacing(value) {
    body.style.setProperty('--letter-spacing', value + 'px');
    body.setAttribute('data-letter-spacing', value);
    letterSpacingLabel.textContent = value + 'px';
    editor.refresh();
    syncFollowingPanes();
  }

  function applyWordSpacing(value) {
    body.style.setProperty('--word-spacing', value + 'px');
    body.setAttribute('data-word-spacing', value);
    wordSpacingLabel.textContent = value + 'px';
    editor.refresh();
    syncFollowingPanes();
  }

  // The notching buttons either side of the two spacing sliders.
  //
  // Dragging a slider thumb is a poor target for a shaky hand and a worse
  // one behind a screen magnifier, and the arrow keys only work once the
  // slider has focus. The buttons are a second way in, not a replacement.
  //
  // Everything is read from the slider being driven rather than written out
  // again here. A button that disagrees with its own slider is a control
  // that lies: the value stops short or overshoots, and the reader is shown
  // a number the server then rejects.
  var stepperButtons = [
    'line-height-less', 'line-height-more',
    'letter-spacing-less', 'letter-spacing-more',
    'word-spacing-less', 'word-spacing-more',
  ].map(function (id) {
    return document.getElementById(id);
  }).filter(function (button) {
    return !!button;
  });

  function stepperTarget(button) {
    var id = button.getAttribute('data-target');
    // A button with no target is a mistake in the markup, not something a
    // reader can press, so it is skipped rather than looked up as "null".
    return id ? document.getElementById(id) : null;
  }

  // The nearest value the slider can actually take. Snapping to the step
  // grid first, then rounding, is what keeps 1.4 + 0.1 from arriving as
  // 1.5000000000000002 and being shown in the field.
  function notchTo(target, value) {
    var min = parseFloat(target.getAttribute('min'));
    var max = parseFloat(target.getAttribute('max'));
    var increment = parseFloat(target.getAttribute('step')) || 0.1;
    var snapped = min + (Math.round((value - min) / increment) * increment);
    return Math.min(max, Math.max(min, Number(snapped.toFixed(2))));
  }

  // At the end of its travel a button is disabled rather than doing nothing,
  // so a reader is told the value cannot go further this way instead of
  // pressing it and watching nothing happen.
  function paintStepperLimits() {
    stepperButtons.forEach(function (button) {
      var target = stepperTarget(button);
      if (!target) return;
      var value = parseFloat(target.value);
      var step = parseFloat(button.getAttribute('data-step'));
      if (isNaN(value) || isNaN(step)) return;
      if (step < 0) {
        button.disabled = value <= parseFloat(target.getAttribute('min'));
      } else {
        button.disabled = value >= parseFloat(target.getAttribute('max'));
      }
    });
  }

  stepperButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var target = stepperTarget(button);
      if (!target) return;
      var step = parseFloat(button.getAttribute('data-step'));
      var next = notchTo(target, parseFloat(target.value) + step);
      if (isNaN(next)) return;
      target.value = String(next);
      // The slider's own listeners are not told, because no event happened
      // on it. Applying and saving here keeps one place where each value
      // becomes a setting, rather than two that can drift apart.
      if (target === lineHeight) {
        applyLineHeight(target.value);
        saveConfig({ line_height: next });
      } else if (target === letterSpacing) {
        applyLetterSpacing(target.value);
        saveConfig({ letter_spacing: next });
      } else if (target === wordSpacing) {
        applyWordSpacing(next);
        saveConfig({ word_spacing: next });
      }
      paintStepperLimits();
    });
  });

  // The stored value runs 0..1 and the reader sees it as a percentage. 0 is
  // off: at the bottom of the slider every line stays fully legible, so the
  // control that says fade is on cannot leave a line faded a little. 1 takes
  // the other lines down to the floor the stylesheet clamps to.
  function applyBlurIntensity(value, source) {
    var amount = 1 - (value * 0.85);
    body.style.setProperty('--blur-amount', amount.toFixed(2));
    // The blur style uses the same slider. Nested elements stack their
    // filters, so two and a half pixels at the top is plenty; zero at the
    // bottom leaves everything sharp.
    body.style.setProperty('--blur-px', (value * 2.5).toFixed(2) + 'px');
    var percent = Math.round(value * 100) + '%';
    if (blurIntensityLabel) blurIntensityLabel.textContent = percent;
    if (blurIntensity && blurIntensity.value !== String(value)) {
      blurIntensity.value = String(value);
    }
    // The editor strip slider sees the value whoever moved it, the same
    // mirror rule the Settings dropdown and the mode dropdown already use.
    if (paneEditorBlur && source !== paneEditorBlur) {
      paneEditorBlur.value = String(value);
    }
    // The slider itself must not be rewritten while the reader drags it,
    // but its number must always follow the value. Guarding both was what
    // left the strip stuck at the old percentage.
    if (paneEditorBlurLabel) paneEditorBlurLabel.textContent = percent;
  }

  // The other surfaces of fade-all. Each keeps its own value: dimming the
  // output never drags the shell or the Settings dialog down with it.
  function applyPaneFade(key, value, source) {
    var element = document.getElementById('fade-' + key);
    var label = document.getElementById('fade-' + key + '-label');
    body.setAttribute('data-fade-' + key, value);
    body.style.setProperty('--fade-' + key, (1 - value * 0.85).toFixed(2));
    if (element && source !== element) element.value = String(value);
    if (label) label.textContent = Math.round(value * 100) + '%';
  }

  function applyContrast(value) {
    contrastMode = value;
    body.setAttribute('data-contrast', value);
    applyTheme(themeSelect.value);
  }

  // The last mode that showed the numbers. Hiding them is its own mode, so
  // the tick has to remember what to put back when it is ticked again:
  // otherwise a reader who hid the numbers while using "fade other lines"
  // would get plain "off" back and lose a setting they never touched.
  var lastVisibleFocusMode = 'off';

  // The two style dropdowns are views of one setting. Whichever the reader
  // uses, both land on the same saved value and the body tells the
  // stylesheet which effect to draw.
  function applyBlurType(type, source) {
    body.setAttribute('data-blur-type', type);
    if (blurType && source !== blurType) blurType.value = type;
    if (paneBlurType && source !== paneBlurType) paneBlurType.value = type;
  }

  function applyFocusMode(mode) {
    body.setAttribute('data-focus-mode', mode);
    syncFocusChrome();
    // Hide the gutter through CodeMirror's native option rather than CSS
    // display:none. Toggling lineNumbers makes CodeMirror re-measure and
    // drop the gutter column, so the numbers never ghost over the code.
    if (mode === 'gutter') {
      if (editor.getOption('lineNumbers')) editor.setOption('lineNumbers', false);
    } else {
      if (!editor.getOption('lineNumbers')) editor.setOption('lineNumbers', true);
      lastVisibleFocusMode = mode;
    }
    // The tick and the Settings dropdown are two views of one setting, so
    // both are brought back in step whoever changed it.
    if (lineNumbersToggle) lineNumbersToggle.checked = mode !== 'gutter';
    // The fade tick and its slider are the same setting seen a third way.
    if (focusMode && focusMode.value !== mode) {
      focusMode.value = mode;
      syncBlurField();
    }
    // The editor strip dropdown is a fourth view of the same mode. It only
    // offers the fade states, so the gutter state (the line-number tick's
    // own setting) reads as "off" there; the tick keeps telling the truth.
    if (paneFadeMode) {
      var fadeView = mode === 'lines' || mode === 'fade' ? mode : 'off';
      if (paneFadeMode.value !== fadeView) paneFadeMode.value = fadeView;
    }
    editor.refresh();
    setTimeout(editor.refresh.bind(editor), 40);
  }

  // ---------- Config persistence ----------
  function saveConfig(partial) {
    var payload = {};
    Object.keys(partial).forEach(function (key) { payload[key] = partial[key]; });
    payload.access_code = accessCode;
    // The server needs a locale so the sentences it sends back match what
    // is on screen. A caller that is changing the language passes its own,
    // and that has to win - overwriting it here made the picker save
    // nothing at all and reload straight back into the old language.
    if (payload.locale) {
      META.locale = payload.locale;
    } else {
      payload.locale = META.locale;
    }
    return fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (result.ok) {
          if (settingsStatus) {
            settingsStatus.textContent = t('settings.saved');
            settingsStatus.classList.remove('is-error');
          }
        } else {
          reportSaveError(result.data);
        }
        return result;
      })
      .catch(function () {
        // Offline or server error - the setting still applies for this
        // session, so say so rather than pretending it failed.
        if (settingsStatus) {
          settingsStatus.textContent = t('settings.not_saved');
          settingsStatus.classList.add('is-error');
        }
      });
  }

  function reportSaveError(data) {
    if (!settingsStatus) return;
    settingsStatus.textContent = (data && data.error) || t('settings.save_failed');
    settingsStatus.classList.add('is-error');
  }

  // ---------- Settings dialog ----------
  // targetID is optional: the Credits button opens the same dialog but lands
  // on the group it names, instead of on the first control at the top.
  function openSettings(targetID) {
    settingsOpener = document.activeElement;
    syncBlurField();
    if (typeof settingsDialog.showModal === 'function') {
      settingsDialog.showModal();
    } else {
      settingsDialog.setAttribute('open', '');
    }
    // The trigger says whether the dialog it named is open, so a reader
    // hears "expanded" and not just "Settings, button".
    if (btnSettings) btnSettings.setAttribute('aria-expanded', 'true');
    var target = targetID && document.getElementById(targetID);
    if (target) {
      target.scrollIntoView({ block: 'start' });
      target.focus();
      return;
    }
    // Land focus on the first real control, not the close button.
    var first = settingsDialog.querySelector('select, input, button');
    if (first) first.focus();
  }

  function applySettingsSearch(query) {
    var q = (query || '').trim().toLowerCase();
    var groups = settingsDialog ? settingsDialog.querySelectorAll('.settings-group') : [];
    var visibleGroups = 0;
    Array.prototype.forEach.call(groups, function (group) {
      var fields = group.querySelectorAll('.field');
      var legend = group.querySelector('legend');
      var legendText = legend ? legend.textContent.toLowerCase() : '';
      var legendMatch = !!q && legendText.indexOf(q) !== -1;
      var anyField = false;
      Array.prototype.forEach.call(fields, function (field) {
        var match = !q || legendMatch || field.textContent.toLowerCase().indexOf(q) !== -1;
        field.hidden = !match;
        if (match) anyField = true;
      });
      var showGroup = !q || legendMatch || anyField || fields.length === 0;
      group.hidden = !showGroup;
      if (showGroup) visibleGroups++;
      // keep the matching nav link in step
      var id = group.id;
      if (id) {
        var link = settingsDialog.querySelector('.settings-nav-list a[href="#' + id + '"]');
        if (link && link.parentElement) link.parentElement.hidden = !showGroup;
      }
    });
    var status = document.getElementById('settings-search-status');
    if (status) {
      if (!q) status.textContent = '';
      else if (visibleGroups === 0) status.textContent = t('settings.search_no_results');
      else status.textContent = '';
    }
  }

  var settingsSearchInput = document.getElementById('settings-search');
  if (settingsSearchInput) {
    settingsSearchInput.addEventListener('input', function () {
      applySettingsSearch(settingsSearchInput.value);
    });
  }

  function closeSettings() {
    if (settingsSearchInput) {
      settingsSearchInput.value = '';
      applySettingsSearch('');
    }
    if (typeof settingsDialog.close === 'function') {
      settingsDialog.close();
    } else {
      settingsDialog.removeAttribute('open');
    }
    if (btnSettings) btnSettings.setAttribute('aria-expanded', 'false');
    // Send focus back where it came from, so keyboard and screen reader
    // users are not dropped at the top of the page.
    if (settingsOpener && typeof settingsOpener.focus === 'function') {
      settingsOpener.focus();
    }
  }

  // ---------- The credits dialog ----------
  // Same shape as Settings: modal, Escape to close, focus returned to the
  // opener. The credit list lives here as its own dialog rather than in a
  // settings group, so the box is only ever reachable through the Credits
  // button.
  function openCredits() {
    creditsOpener = document.activeElement;
    if (typeof creditsDialog.showModal === 'function') {
      creditsDialog.showModal();
    } else {
      creditsDialog.setAttribute('open', '');
    }
    if (btnCredits) btnCredits.setAttribute('aria-expanded', 'true');
  }

  function closeCredits() {
    if (typeof creditsDialog.close === 'function') {
      creditsDialog.close();
    } else {
      creditsDialog.removeAttribute('open');
    }
    if (btnCredits) btnCredits.setAttribute('aria-expanded', 'false');
    if (creditsOpener && typeof creditsOpener.focus === 'function') {
      creditsOpener.focus();
    }
  }

  // ---------- The Python dictionary ----------
  // Every entry is already in the page, put there by the server, so the only
  // thing below does is hide rows. That is deliberate: the panel is whole
  // before any script runs, and nothing here can lose an entry.
  var glossaryOpener = null;
  var glossaryRowCache = null;

  function collectGlossaryRows() {
    // Read once and keep. The list cannot change while the page is up.
    if (glossaryRowCache) return glossaryRowCache;
    glossaryRowCache = [];
    if (!glossaryDialog) return glossaryRowCache;
    var entries = glossaryDialog.querySelectorAll('[data-glossary-entry]');
    for (var i = 0; i < entries.length; i++) {
      glossaryRowCache.push({
        entry: entries[i],
        // textContent rather than a copy of the entry text: it is what the
        // reader can actually see, with the backticks already turned into
        // code elements by the server.
        text: (entries[i].textContent || '').toLowerCase()
      });
    }
    return glossaryRowCache;
  }

  function filterGlossary() {
    if (!glossaryDialog) return;
    var needle = (glossarySearch ? glossarySearch.value : '').trim().toLowerCase();
    var rows = collectGlossaryRows();
    var shown = 0;
    var i;
    for (i = 0; i < rows.length; i++) {
      var keep = !needle || rows[i].text.indexOf(needle) !== -1;
      rows[i].entry.hidden = !keep;
      if (keep) shown++;
    }
    // A heading left over nothing reads as an empty section rather than as a
    // search that found nothing, so a section with no visible entry goes with
    // its entries.
    var sections = glossaryDialog.querySelectorAll('[data-glossary-section]');
    for (i = 0; i < sections.length; i++) {
      sections[i].hidden = !sections[i].querySelector('[data-glossary-entry]:not([hidden])');
    }
    if (glossaryEmpty) glossaryEmpty.hidden = shown !== 0;
    // Spoken as well as drawn, because for a reader who cannot see the list
    // the count is the only feedback that the typing did anything.
    if (glossaryStatus) {
      var total = parseInt(glossaryDialog.getAttribute('data-total'), 10) || rows.length;
      glossaryStatus.textContent = shown === 0
        ? t('glossary.empty')
        : t('glossary.count', shown, total);
    }
  }

  function openGlossary() {
    if (!glossaryDialog) return;
    glossaryOpener = document.activeElement;
    if (typeof glossaryDialog.showModal === 'function') {
      glossaryDialog.showModal();
    } else {
      glossaryDialog.setAttribute('open', '');
    }
    if (btnGlossary) btnGlossary.setAttribute('aria-expanded', 'true');
    // Land on the search box. Somebody who opens a dictionary is looking
    // something up, and typing at it is the shortest way there.
    if (glossarySearch) glossarySearch.focus();
  }

  if (glossaryDialog) {
    glossaryDialog.addEventListener('click', function (event) {
      var btn = event.target && event.target.closest ? event.target.closest('.glossary-copy') : null;
      if (!btn) return;
      var target = document.getElementById(btn.getAttribute('data-target'));
      var code = target ? (target.value || target.textContent || '') : '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code);
      } else {
        var ta = document.createElement('textarea');
        ta.value = code;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
      }
      var original = btn.textContent;
      btn.textContent = t('glossary.copied');
      setTimeout(function () { btn.textContent = original; }, 1200);
    });
  }

  function closeGlossary() {
    if (!glossaryDialog) return;
    if (typeof glossaryDialog.close === 'function') {
      glossaryDialog.close();
    } else {
      glossaryDialog.removeAttribute('open');
    }
    if (btnGlossary) btnGlossary.setAttribute('aria-expanded', 'false');
    if (glossaryOpener && typeof glossaryOpener.focus === 'function') {
      glossaryOpener.focus();
    }
  }

  function openFeedback() {
    if (!feedbackDialog) return;
    feedbackOpener = document.activeElement;
    if (typeof feedbackDialog.showModal === 'function') {
      feedbackDialog.showModal();
    } else {
      feedbackDialog.setAttribute('open', '');
    }
    if (btnFeedback) btnFeedback.setAttribute('aria-expanded', 'true');
    if (feedbackText) feedbackText.focus();
  }

  function closeFeedback() {
    if (!feedbackDialog) return;
    if (typeof feedbackDialog.close === 'function') {
      feedbackDialog.close();
    } else {
      feedbackDialog.removeAttribute('open');
    }
    if (btnFeedback) btnFeedback.setAttribute('aria-expanded', 'false');
    if (feedbackOpener && typeof feedbackOpener.focus === 'function') {
      feedbackOpener.focus();
    }
  }

  if (btnFeedback) {
    btnFeedback.addEventListener('click', openFeedback);
  }
  if (btnFeedbackClose) {
    btnFeedbackClose.addEventListener('click', function (event) {
      event.preventDefault();
      closeFeedback();
    });
  }
  if (feedbackDialog) {
    feedbackDialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeFeedback();
    });
  }
  if (btnFeedbackSend) {
    btnFeedbackSend.addEventListener('click', function (event) {
      event.preventDefault();
      var ratingEl = document.querySelector('input[name="feedback-rating"]:checked');
      var rating = ratingEl ? parseInt(ratingEl.value, 10) : 0;
      var payload = {
        name: feedbackName ? feedbackName.value.trim() : '',
        email: feedbackEmail ? feedbackEmail.value.trim() : '',
        rating: rating,
        positive: feedbackPositive ? feedbackPositive.value.trim() : '',
        negative: feedbackNegative ? feedbackNegative.value.trim() : '',
      };
      if (!payload.positive && !payload.negative) return;
      fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (response) {
        if (feedbackStatus) {
          feedbackStatus.textContent = response.ok ? t('settings.saved') : t('settings.save_failed');
        }
        if (response.ok) {
          recordEvent('feedback_sent');
          awardAchievement('first_feedback');
          if (feedbackPositive) feedbackPositive.value = '';
          if (feedbackNegative) feedbackNegative.value = '';
        }
      }).catch(function () {
        if (feedbackStatus) feedbackStatus.textContent = t('settings.save_failed');
      });
    });
  }

  var acctUsername = document.getElementById('acct-username');
  var acctUsernameLabel = document.getElementById('acct-username-label');
  var acctEmail = document.getElementById('acct-email');
  var acctEmailRow = document.getElementById('acct-email-row');
  var acctPassword = document.getElementById('acct-password');
  var acctStatus = document.getElementById('acct-status');
  var acctHeading = document.getElementById('account-heading');
  var acctLoginBtn = document.getElementById('acct-login');
  var acctCreate = document.getElementById('acct-create');
  var acctOtpRow = document.getElementById('acct-otp-row');
  var acctCode = document.getElementById('acct-code');
  var acctOtpConfirm = document.getElementById('acct-otp-confirm');
  var acctResetRow = document.getElementById('acct-reset-password-row');
  var acctResetPassword = document.getElementById('acct-reset-password');
  var signUp = false;
  var otpPurpose = '';

  // One box, two jobs. The link below the fields switches between signing
  // in and creating an account: the heading and the button both say which
  // one is about to happen. Signup needs an email, not a username; the
  // server picks the username after the code is confirmed.
  function setAccountMode(toSignUp) {
    signUp = !!toSignUp;
    if (acctHeading) acctHeading.textContent = signUp ? t('account.sign_up') : t('account.login');
    if (acctLoginBtn) acctLoginBtn.textContent = signUp ? t('account.sign_up') : t('account.login');
    if (acctCreate) acctCreate.textContent = signUp ? t('account.have_account') : t('account.create_account');
    if (acctEmailRow) acctEmailRow.hidden = !signUp;
    if (acctUsername) acctUsername.hidden = signUp;
    if (acctUsernameLabel) {
      acctUsernameLabel.hidden = signUp;
      acctUsernameLabel.textContent = t('account.username_or_email');
    }
    otpPurpose = '';
    if (acctOtpRow) acctOtpRow.hidden = true;
    if (acctResetRow) acctResetRow.hidden = true;
    if (acctStatus) acctStatus.textContent = '';
  }

  // The server answers with short machine codes. Readers get a sentence.
  var plainError = {
    'exists': t('error.plain.exists'),
    'bad_email': t('error.plain.bad_email'),
    'short_password': t('error.plain.short_password'),
    'bad_code': t('error.plain.bad_code'),
    'no_code': t('error.plain.no_code'),
    'no_user': t('error.plain.no_user'),
    'no_email': t('error.plain.no_email'),
    'mail_failed': t('error.plain.mail_failed'),
    'invalid credentials': t('error.plain.invalid_credentials'),
    'bad_username': t('error.plain.bad_username')
  };

  function acctError(data) {
    var code = data && data.error;
    if (code && plainError[code]) return plainError[code];
    return code || t('account.failed');
  }

  function showOtp(isReset) {
    otpPurpose = isReset ? 'reset' : 'register';
    if (acctOtpRow) acctOtpRow.hidden = false;
    if (acctResetRow) acctResetRow.hidden = !isReset;
  }

  if (acctCreate) {
    acctCreate.addEventListener('click', function (e) {
      e.preventDefault();
      setAccountMode(!signUp);
    });
  }
  function acctPost(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); });
  }
  // One button, two endpoints. Which one it calls is decided by the mode
  // the reader is in, not by a second button that duplicates the fields.
  var acctLogin = document.getElementById('acct-login');
  if (acctLogin) acctLogin.addEventListener('click', function () {
    if (signUp) {
      acctPost('/api/auth/register', { email: acctEmail.value, password: acctPassword.value })
        .then(function (r) {
          if (acctStatus) acctStatus.textContent = r.ok ? t('account.code_sent') : acctError(r.data);
          if (r.ok) showOtp(false);
        });
      return;
    }
    acctPost('/api/auth/login', { username: acctUsername.value, password: acctPassword.value })
      .then(function (r) {
        if (acctStatus) acctStatus.textContent = r.ok ? t('account.status_logged_in') : acctError(r.data);
        if (r.ok) { recordEvent('login'); window.location.reload(); }
      });
  });
  var acctForgot = document.getElementById('acct-forgot');
  if (acctForgot) acctForgot.addEventListener('click', function (e) {
    e.preventDefault();
    acctPost('/api/auth/reset/request', { username: acctUsername.value })
      .then(function (r) {
        if (acctStatus) acctStatus.textContent = r.ok ? t('account.code_sent') : acctError(r.data);
        if (r.ok) showOtp(true);
      });
  });
  if (acctOtpConfirm) acctOtpConfirm.addEventListener('click', function () {
    var url = otpPurpose === 'register' ? '/api/auth/register/confirm' : '/api/auth/reset/confirm';
    var body = otpPurpose === 'register'
      ? { email: acctEmail.value, code: acctCode.value }
      : { username: acctUsername.value, code: acctCode.value, new_password: acctResetPassword.value };
    var done = otpPurpose === 'register' ? 'account.status_registered' : 'account.password_changed';
    acctPost(url, body).then(function (r) {
      if (acctStatus) acctStatus.textContent = r.ok ? t(done) : acctError(r.data);
      if (r.ok && otpPurpose === 'register') {
        recordEvent('signup');
        awardAchievement('first_account');
        window.location.reload();
      }
    });
  });
  var acctUsernameSave = document.getElementById('acct-username-save');
  if (acctUsernameSave) acctUsernameSave.addEventListener('click', function () {
    var field = document.getElementById('acct-new-username');
    var status = document.getElementById('acct-username-status');
    acctPost('/api/auth/username', { username: field.value }).then(function (r) {
      if (status) status.textContent = r.ok ? t('settings.saved') : acctError(r.data);
      if (r.ok) field.value = r.data.username;
    });
  });
  var acctEmailSend = document.getElementById('acct-email-send');
  var acctEmailConfirm = document.getElementById('acct-email-confirm');
  if (acctEmailSend) acctEmailSend.addEventListener('click', function () {
    var field = document.getElementById('acct-new-email');
    var status = document.getElementById('acct-email-status');
    acctPost('/api/auth/email/request', { email: field.value }).then(function (r) {
      if (status) status.textContent = r.ok ? t('account.code_sent') : acctError(r.data);
    });
  });
  if (acctEmailConfirm) acctEmailConfirm.addEventListener('click', function () {
    var email = (document.getElementById('acct-new-email') || {}).value;
    var code = (document.getElementById('acct-email-code') || {}).value;
    var status = document.getElementById('acct-email-status');
    acctPost('/api/auth/email/confirm', { email: email, code: code }).then(function (r) {
      if (status) status.textContent = r.ok ? t('settings.saved') : acctError(r.data);
    });
  });
  var acctPasswordChange = document.getElementById('acct-password-change');
  if (acctPasswordChange) acctPasswordChange.addEventListener('click', function () {
    var current = document.getElementById('acct-current-password');
    var next = document.getElementById('acct-new-password');
    var status = document.getElementById('acct-password-status');
    acctPost('/api/auth/change-password', { current: current.value, new: next.value })
      .then(function (r) {
        if (status) status.textContent = r.ok ? t('account.password_changed') :
          (r.data.error === 'wrong password' ? t('account.password_wrong') : t('account.password_short'));
        if (r.ok) { current.value = ''; next.value = ''; }
      });
  });
  // ---------- What the account keeps on the server ----------
  // The settings the reader chose and the files they saved, both held
  // against their account so they can be fetched back on any machine.
  var acctFileName = document.getElementById('acct-file-name');
  var acctFileSave = document.getElementById('acct-file-save');
  var acctFileList = document.getElementById('acct-file-list');
  var acctFilesEmpty = document.getElementById('acct-files-empty');
  var acctSettingsSave = document.getElementById('acct-settings-save');
  var acctSettingsLoad = document.getElementById('acct-settings-load');

  // The status line. There is one in each box that says something, and the
  // message goes to whichever of them is on screen.
  function sayServerStatus(text) {
    var lines = document.querySelectorAll('.acct-status');
    for (var i = 0; i < lines.length; i++) {
      lines[i].textContent = text || '';
    }
  }

  function loadAccountFiles() {
    if (!acctFileList) return;
    fetch('/api/user/files').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.success) {
        sayServerStatus((d && d.error) || t('account.failed'));
        return;
      }
      acctFileList.innerHTML = '';
      var files = d.files || [];
      if (acctFilesEmpty) acctFilesEmpty.hidden = files.length > 0;
      files.forEach(function (file) {
        var item = document.createElement('li');
        var name = document.createElement('span');
        name.textContent = file.name;
        item.appendChild(name);

        var open = document.createElement('button');
        open.type = 'button';
        open.className = 'btn btn-small';
        open.textContent = t('account.file_import');
        open.addEventListener('click', function () {
          fetch('/api/user/files/' + encodeURIComponent(file.name))
            .then(function (r) { return r.json(); })
            .then(function (answer) {
              if (!answer || !answer.success) {
                sayServerStatus((answer && answer.error) || t('account.failed'));
                return;
              }
              // Importing puts the file's contents in the editor, so the
              // reader can carry on from where the file left off.
              if (editor) editor.setValue(answer.code || '');
              sayServerStatus(t('account.file_imported'));
            }).catch(function () { sayServerStatus(t('account.failed')); });
        });
        item.appendChild(open);

        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'btn btn-small';
        remove.textContent = t('account.file_delete');
        remove.addEventListener('click', function () {
          if (!confirm(t('account.file_delete_confirm'))) return;
          fetch('/api/user/files/' + encodeURIComponent(file.name), { method: 'DELETE' })
            .then(function (r) { return r.json(); })
            .then(function (answer) {
              if (!answer || !answer.success) {
                sayServerStatus((answer && answer.error) || t('account.failed'));
                return;
              }
              loadAccountFiles();
              sayServerStatus(t('account.file_deleted'));
            }).catch(function () { sayServerStatus(t('account.failed')); });
        });
        item.appendChild(remove);

        acctFileList.appendChild(item);
      });
    }).catch(function () { sayServerStatus(t('account.failed')); });
  }

  if (acctFileSave) {
    acctFileSave.addEventListener('click', function () {
      var name = acctFileName ? acctFileName.value.trim() : '';
      if (!name) {
        sayServerStatus(t('account.failed'));
        return;
      }
      fetch('/api/user/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, code: editor ? editor.getValue() : '' }),
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.success) {
          sayServerStatus((d && d.error) || t('account.failed'));
          return;
        }
        if (acctFileName) acctFileName.value = '';
        loadAccountFiles();
        recordEvent('file_saved');
        sayServerStatus(t('account.file_saved'));
      }).catch(function () { sayServerStatus(t('account.failed')); });
    });
  }

  if (acctSettingsSave) {
    acctSettingsSave.addEventListener('click', function () {
      // The app's own settings are the source of truth; this saves a copy
      // against the account so it can be fetched back later.
      fetch('/api/config').then(function (r) { return r.json(); }).then(function (config) {
        return fetch('/api/user/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: config }),
        });
      }).then(function (r) { return r.json(); }).then(function (d) {
        sayServerStatus(d && d.success ? t('account.settings_saved') : t('account.failed'));
      }).catch(function () { sayServerStatus(t('account.failed')); });
    });
  }

  if (acctSettingsLoad) {
    acctSettingsLoad.addEventListener('click', function () {
      fetch('/api/user/settings').then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.success) {
          sayServerStatus((d && d.error) || t('account.failed'));
          return;
        }
        var settings = d.settings || {};
        if (!Object.keys(settings).length) {
          sayServerStatus(t('account.failed'));
          return;
        }
        // The saved copy is written back over the app's own settings, and
        // the page reloads so every control is drawn from the new values.
        saveConfig(settings).then(function (result) {
          if (result && result.ok) {
            window.location.reload();
            return;
          }
          sayServerStatus(t('account.failed'));
        });
      }).catch(function () { sayServerStatus(t('account.failed')); });
    });
  }

  // ---------- Package manager (desktop build only) ----------
  // The button is not drawn on the hosted copy, so these lookups come back
  // empty there and every use below is guarded.
  var packagesBtn = document.getElementById('packages-btn');
  var packagesModal = document.getElementById('packages-modal');
  var packagesClose = document.getElementById('packages-close');
  var pkgName = document.getElementById('pkg-name');
  var pkgInstall = document.getElementById('pkg-install');
  var pkgStatus = document.getElementById('pkg-status');
  var pkgList = document.getElementById('pkg-list');
  var pkgEmpty = document.getElementById('pkg-empty');
  function loadPackages() {
    fetch('/api/packages/list').then(function (r) { return r.json(); }).then(function (d) {
      if (!pkgList) return;
      pkgList.innerHTML = '';
      var pkgs = (d && d.packages) || [];
      if (pkgEmpty) pkgEmpty.hidden = pkgs.length > 0;
      pkgs.forEach(function (p) {
        var li = document.createElement('li');
        li.textContent = p;
        pkgList.appendChild(li);
      });
    }).catch(function () {});
  }
  if (packagesBtn && packagesModal) {
    packagesBtn.addEventListener('click', function () {
      packagesModal.style.display = 'flex';
      loadPackages();
    });
  }
  if (packagesClose && packagesModal) {
    packagesClose.addEventListener('click', function () {
      packagesModal.style.display = 'none';
    });
  }
  // A click on the backdrop closes a modal, but only if the press started
  // there too. Dragging a selection inside the box and releasing over the
  // backdrop fires a click on the backdrop as well; without the second
  // check that drag would throw the box away mid-selection.
  function wireBackdropDismiss(modal) {
    if (!modal) return;
    var pressStartedOutside = false;
    modal.addEventListener('pointerdown', function (event) {
      pressStartedOutside = event.target === modal;
    });
    modal.addEventListener('click', function (event) {
      if (event.target === modal && pressStartedOutside) {
        modal.style.display = 'none';
      }
      pressStartedOutside = false;
    });
  }
  wireBackdropDismiss(packagesModal);
  if (pkgInstall) {
    pkgInstall.addEventListener('click', function () {
      if (pkgStatus) pkgStatus.textContent = t('packages.installing');
      fetch('/api/packages/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: pkgName ? pkgName.value : '' }),
      }).then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, data: d }; });
      }).then(function (r) {
        if (pkgStatus) {
          pkgStatus.textContent = r.ok
            ? t('packages.installed')
            : (r.data.error || t('packages.failed'));
        }
        if (r.ok) {
          loadPackages();
          if (pkgName) pkgName.value = '';
        }
      }).catch(function () {
        if (pkgStatus) pkgStatus.textContent = t('packages.failed');
      });
    });
  }

  // ---------- The profile menu ----------
  // The profile button opens a menu rather than a box: signed out it offers
  // the way in, signed in it offers the files, the account settings and the
  // way out. The login box itself stays a login box.
  var accountBtn = document.getElementById('account-btn');
  var accountModal = document.getElementById('account-modal');
  var accountClose = document.getElementById('account-close');
  var accountMenu = document.getElementById('account-menu');
  var menuSignIn = document.getElementById('menu-signin');
  var menuFiles = document.getElementById('menu-files');
  var menuProfile = document.getElementById('menu-profile');
  var menuSignOut = document.getElementById('menu-signout');
  var filesModal = document.getElementById('files-modal');
  var filesClose = document.getElementById('files-close');
  var profileModal = document.getElementById('profile-modal');
  var profileClose = document.getElementById('profile-close');
  var accountPicture = document.getElementById('acct-picture');
  var accountPictureStatus = document.getElementById('acct-picture-status');
  var avatarDrop = document.getElementById('avatar-drop');
  var accountAvatar = document.getElementById('account-avatar');
  var accountName = document.getElementById('account-name');
  var accountButtonIcon = document.querySelector('#account-btn .btn-icon');

  function closeAccountMenu() {
    if (!accountMenu) return;
    accountMenu.hidden = true;
    if (accountBtn) accountBtn.setAttribute('aria-expanded', 'false');
  }

  function openAccountMenu() {
    if (!accountMenu) return;
    accountMenu.hidden = false;
    if (accountBtn) accountBtn.setAttribute('aria-expanded', 'true');
    var first = accountMenu.querySelector('button');
    if (first) first.focus();
  }

  if (accountBtn && accountMenu) {
    accountBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      if (accountMenu.hidden) openAccountMenu(); else closeAccountMenu();
    });
    // A click anywhere else closes it, and Escape closes it too.
    document.addEventListener('click', function (event) {
      if (accountMenu.hidden) return;
      if (accountMenu.contains(event.target) || (accountBtn && accountBtn.contains(event.target))) return;
      closeAccountMenu();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !accountMenu.hidden) {
        closeAccountMenu();
        if (accountBtn) accountBtn.focus();
      }
    });
  }

  if (menuSignIn && accountModal) {
    menuSignIn.addEventListener('click', function () {
      closeAccountMenu();
      accountModal.style.display = 'flex';
    });
  }

  if (menuFiles && filesModal) {
    menuFiles.addEventListener('click', function () {
      closeAccountMenu();
      filesModal.style.display = 'flex';
      loadAccountFiles();
    });
  }

  if (menuProfile && profileModal) {
    menuProfile.addEventListener('click', function () {
      closeAccountMenu();
      profileModal.style.display = 'flex';
      var nameField = document.getElementById('acct-new-username');
      if (nameField && window.CURRENT_USER) nameField.value = window.CURRENT_USER;
      loadAchievements();
      loadProgress();
    });
  }

  var lbOptin = document.getElementById('lb-optin');
  if (lbOptin) lbOptin.addEventListener('change', function () {
    acctPost('/api/leaderboard/optin', { on: lbOptin.checked }).catch(function () {});
  });
  var lbShow = document.getElementById('lb-show');
  if (lbShow) lbShow.addEventListener('click', function () {
    var list = document.getElementById('lb-list');
    var status = document.getElementById('lb-status');
    if (list) list.hidden = false;
    fetch('/api/leaderboard').then(function (r) { return r.json(); }).then(function (d) {
      var rows = (d && d.rows) || [];
      if (status && !rows.length) status.textContent = t('leaderboard.empty');
      if (!list) return;
      list.textContent = '';
      rows.forEach(function (row) {
        var item = document.createElement('li');
        item.textContent = row.username + ' - ' + row.label + ' - ' + t('leaderboard.xp', row.xp);
        list.appendChild(item);
      });
    }).catch(function () {});
  });

  if (menuSignOut) {
    menuSignOut.addEventListener('click', function () {
      closeAccountMenu();
      fetch('/api/auth/disconnect', { method: 'POST' })
        .then(function () { window.location.reload(); });
    });
  }

  if (filesClose && filesModal) {
    filesClose.addEventListener('click', function () { filesModal.style.display = 'none'; });
  }
  wireBackdropDismiss(filesModal);
  if (profileClose && profileModal) {
    profileClose.addEventListener('click', function () { profileModal.style.display = 'none'; });
  }
  wireBackdropDismiss(profileModal);

  // The picture the reader chose, kept on the server with the account.
  function showAccountAvatar(dataUrl) {
    if (!accountAvatar) return;
    if (dataUrl) {
      accountAvatar.src = dataUrl;
      accountAvatar.style.display = '';
      if (accountButtonIcon) accountButtonIcon.hidden = true;
      if (accountName) {
        accountName.textContent = window.CURRENT_USER || '';
        accountName.hidden = !window.CURRENT_USER;
      }
    } else {
      accountAvatar.removeAttribute('src');
      accountAvatar.style.display = 'none';
      if (accountButtonIcon) accountButtonIcon.hidden = false;
      if (accountName) accountName.hidden = true;
    }
  }

  function loadAccountAvatar() {
    if (!window.CURRENT_USER) return;
    fetch('/api/user/avatar').then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.success && d.avatar) showAccountAvatar(d.avatar);
    }).catch(function () {});
  }

  function uploadAvatarFile(file) {
    if (!file) return;
    if (file.size > 300000) {
      if (accountPictureStatus) accountPictureStatus.textContent = t('account.picture_too_big');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = reader.result;
      fetch('/api/user/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: dataUrl }),
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.success) {
          if (accountPictureStatus) accountPictureStatus.textContent = t('account.failed');
          return;
        }
        showAccountAvatar(dataUrl);
        recordEvent('avatar_uploaded');
        if (accountPictureStatus) accountPictureStatus.textContent = t('account.picture_saved');
      }).catch(function () {
        if (accountPictureStatus) accountPictureStatus.textContent = t('account.failed');
      });
    };
    reader.onerror = function () {
      if (accountPictureStatus) accountPictureStatus.textContent = t('account.failed');
    };
    reader.readAsDataURL(file);
  }

  if (accountPicture) {
    accountPicture.addEventListener('change', function () {
      uploadAvatarFile(accountPicture.files && accountPicture.files[0]);
      accountPicture.value = '';
    });
  }
  if (avatarDrop) {
    avatarDrop.addEventListener('click', function () {
      if (accountPicture) accountPicture.click();
    });
    avatarDrop.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (accountPicture) accountPicture.click();
      }
    });
    avatarDrop.addEventListener('dragover', function (event) {
      event.preventDefault();
      avatarDrop.classList.add('is-over');
    });
    avatarDrop.addEventListener('dragleave', function () {
      avatarDrop.classList.remove('is-over');
    });
    avatarDrop.addEventListener('drop', function (event) {
      event.preventDefault();
      avatarDrop.classList.remove('is-over');
      uploadAvatarFile(event.dataTransfer && event.dataTransfer.files[0]);
    });
  }

  loadAccountAvatar();

  if (accountClose && accountModal) {
    accountClose.addEventListener('click', function () { accountModal.style.display = 'none'; });
  }
  wireBackdropDismiss(accountModal);

  if (settingsDialog) {
    settingsDialog.addEventListener('click', function (event) {
      if (event.target === settingsDialog) closeSettings();
    });
  }
  if (glossaryDialog) {
    glossaryDialog.addEventListener('click', function (event) {
      if (event.target === glossaryDialog) closeGlossary();
    });
  }

  var glossaryFocus = document.getElementById('glossary-focus');
  if (glossaryFocus) {
    glossaryFocus.value = body.getAttribute('data-focus-mode') || 'off';
    glossaryFocus.addEventListener('change', function () {
      body.setAttribute('data-focus-mode', glossaryFocus.value);
      saveConfig({ focus_mode: glossaryFocus.value });
    });
  }

  // ---------- First-run setup ----------
  // Three steps: language, reading font, and a very short tour. It is shown
  // only until the reader has finished it, which is why the server decides
  // whether it exists at all.
  //
  // The step is derived from the panels in the page rather than from a list
  // written out here, so adding a step to index.html cannot leave this
  // file stepping past the end of its own navigation.
  function setupCustomChosen() {
    var chosen = setupDialog.querySelector('input[name="setup-theme"]:checked');
    if (chosen) return chosen.value === 'custom';
    return body.getAttribute('data-theme') === 'custom';
  }

  function setupPanels() {
    if (!setupDialog) return [];
    var found = setupDialog.querySelectorAll('.setup-panel');
    var panels = [];
    Array.prototype.forEach.call(found, function (panel) {
      // The custom-colour step is not part of a run that did not choose
      // the custom theme. It stays in the markup because the reader can
      // still go back and change their mind, and it is hidden here so no
      // count includes a question they are not being asked.
      if (panel.getAttribute('data-setup-optional') === 'custom' &&
          !setupCustomChosen()) {
        return;
      }
      panels.push(panel);
    });
    return panels;
  }

  function setupCurrentStep() {
    var panels = setupPanels();
    for (var i = 0; i < panels.length; i++) {
      if (!panels[i].hidden) return i + 1;
    }
    return 1;
  }

  // opts.focus === false keeps the reader where they are. Picking a colour in
  // the wizard starts a custom theme and redraws the panel they are already
  // on; moving focus back to the legend there scrolled the dialog to the top
  // and threw them off the colour they had just chosen.
  function showSetupStep(step, opts) {
    var panels = setupPanels();
    var total = panels.length;
    if (!total) return;
    step = Math.max(1, Math.min(step, total));

    for (var i = 0; i < total; i++) {
      panels[i].hidden = (i + 1) !== step;
    }
    if (setupProgress) setupProgress.textContent = t('setup.step_of', step, total);
    if (setupBack) setupBack.hidden = step === 1;
    // The last step finishes rather than advancing, so the button says so.
    if (setupNext) {
      setupNext.textContent = step === total ? t('setup.start') : t('setup.next');
    }
    if (opts && opts.focus === false) return;
    // Move focus to the new question. Staying on the Next button would
    // leave a screen reader announcing the same button after it changes.
    var heading = panels[step - 1].querySelector('.setup-legend');
    if (heading && heading.focus) heading.focus();
  }

  function setupError() {
    if (!setupStatus) return;
    setupStatus.hidden = false;
    setupStatus.textContent = t('setup.error_saved');
  }

  // Reached at the end. Reloading is the point: the whole page, wizard
  // included, is drawn by the server in the chosen language and font, so
  // this is the only way the reader ever sees the app as they set it up.
  function finishSetup(extra) {
    var payload = extra || {};
    payload.setup_complete = true;
    saveConfig(payload).then(function (result) {
      if (result && result.ok) {
        window.location.reload();
        return;
      }
      setupError();
    });
  }

  function openSetup() {
    if (!setupDialog) return;
    if (typeof setupDialog.showModal === 'function') {
      setupDialog.showModal();
    } else {
      setupDialog.setAttribute('open', '');
    }
    var heading = setupDialog.querySelector('.setup-panel:not([hidden]) .setup-legend');
    if (heading && heading.focus) heading.focus();
  }

  if (setupDialog) {
    // Escape does not close this one. The screen exists to be answered,
    // and dismissing it by reflex would leave the reader on the default
    // font with no idea there was a choice to make. Skipping is a visible
    // button instead, so there is still a way out.
    setupDialog.addEventListener('cancel', function (event) {
      event.preventDefault();
    });

    if (setupNext) {
      setupNext.addEventListener('click', function () {
        var panels = setupPanels();
        var step = setupCurrentStep();
        if (step >= panels.length) {
          finishSetup();
          return;
        }
        showSetupStep(step + 1);
      });
    }

    if (setupBack) {
      setupBack.addEventListener('click', function () {
        showSetupStep(setupCurrentStep() - 1);
      });
    }

    if (setupSkip) {
      // Only marks the setup done. Anything already chosen stays chosen,
      // so a reader who picked a font and then bailed out keeps it.
      setupSkip.addEventListener('click', function () {
        finishSetup();
      });
    }

    // The language is one dropdown, the same control the Settings screen
    // uses, rather than six rows on the first screen. A change reloads,
    // because the whole page is drawn in the chosen language.
    var setupLocaleSelect = document.getElementById('setup-locale');
    if (setupLocaleSelect) {
      setupLocaleSelect.addEventListener('change', function () {
        var chosen = setupLocaleSelect.value;
        if (!chosen || chosen === META.locale) return;
        body.setAttribute('data-locale', chosen);
        // Saving the step first is what stops the reload from throwing
        // the reader back to the first question they already answered.
        saveConfig({ locale: chosen, setup_step: setupCurrentStep() })
          .then(function (result) {
            if (result && result.ok) {
              window.location.reload();
              return;
            }
            setupError();
          });
      });
    }

    // Choosing a font applies it to the whole page, wizard included, rather
    // than to a snippet in isolation: the point is to see the font against
    // the real interface before agreeing to it. Saved straight away, so a
    // reader who chooses a font and then skips does not lose the choice.
    // Shared with a font the reader adds, so the two cannot come to mean
    // different things.
    var setupFontSelect = document.getElementById('setup-font');
    var setupFontSample = document.getElementById('setup-font-sample');

    function chooseSetupFont(key, family) {
      applyFont(key, family);
      body.setAttribute('data-font', key);
      // The sample line is written in the font it is demonstrating, so the
      // choice is judged against real text rather than taken on trust. The
      // server wrote the saved font's sample; this keeps it in step.
      if (setupFontSample) setupFontSample.style.fontFamily = family || '';
      saveConfig({ font: key }).then(function (result) {
        if (!result || !result.ok) setupError();
      });
    }

    // A font the reader adds joins the dropdown as one more choice, and is
    // selected, so the control always names the font that is in use.
    function addSetupFontOption(key, font) {
      if (!setupFontSelect) return null;
      var family = (font && font.family) || '';
      var option = document.createElement('option');
      option.value = key;
      option.textContent = (font && font.name) || key;
      option.setAttribute('data-family', family);
      option.style.fontFamily = family;
      setupFontSelect.appendChild(option);
      setupFontSelect.value = key;
      return option;
    }

    if (setupFontSelect) {
      setupFontSelect.addEventListener('change', function () {
        var chosen = setupFontSelect.options[setupFontSelect.selectedIndex];
        chooseSetupFont(setupFontSelect.value,
          chosen && chosen.getAttribute('data-family'));
      });
    }

    if (setupFontUpload) {
      setupFontUpload.addEventListener('change', function () {
        uploadFontFile(setupFontUpload, setupFontUploadStatus, function (data) {
          addSetupFontOption(data.key, data.font);
          chooseSetupFont(data.key, data.font && data.font.family);
          showStatus(
            setupFontUploadStatus, t('font.upload_success', data.key), false);
        });
      });
    }

    // One place decides what choosing a theme does, whether it came from one
    // of the four tiles, the longer list, or a colour square on a tile.
    // opts.focus === false is used by the list, where the reader is working a
    // dropdown and moving focus away mid-choice would be a small theft.
    function chooseSetupTheme(chosen, opts) {
      if (!chosen) return;
      // The editor behind the wizard repaints so the reader sees the theme
      // against real code, not just the swatches.
      applyTheme(chosen);
      body.setAttribute('data-theme', chosen);
      // Choosing Custom adds the colour step; choosing a preset takes it
      // away. The progress line has to be recounted either way.
      showSetupStep(setupCurrentStep(), opts);
      // Saved straight away, so a reader who chooses a theme and then
      // skips does not lose the choice.
      saveConfig({ theme: chosen }).then(function (result) {
        if (!result || !result.ok) setupError();
      });
    }

    var themeRadios = setupDialog.querySelectorAll('input[name="setup-theme"]');
    Array.prototype.forEach.call(themeRadios, function (radio) {
      radio.addEventListener('change', function () {
        // A tile wins over a choice from the longer list, so the list goes
        // back to its placeholder rather than naming a theme that is no
        // longer on.
        var longer = document.getElementById('setup-theme-more');
        if (longer) longer.value = '';
        chooseSetupTheme(radio.value);
      });
    });

    // The rest of the presets, one list away. Picking one clears the tiles,
    // so exactly one control names the theme in use rather than a tile
    // staying lit for a theme that is no longer on.
    var setupThemeMore = document.getElementById('setup-theme-more');
    if (setupThemeMore) {
      setupThemeMore.addEventListener('change', function () {
        if (!setupThemeMore.value) return;
        Array.prototype.forEach.call(themeRadios, function (radio) {
          radio.checked = false;
        });
        chooseSetupTheme(setupThemeMore.value, { focus: false });
      });
    }

    // ---------- The custom colours step ----------
    // The same ten roles and the same live preview as the builder in
    // Settings, with its own ids because both live in one document.
    var setupColourFields = ['page', 'bg', 'fg', 'selection', 'keyword',
      'string', 'comment', 'number', 'function', 'error'];

    function setupColourHex(key) {
      return document.getElementById('setup-theme-custom-' + key);
    }

    function setupColourPicker(key) {
      return document.getElementById('setup-theme-custom-' + key + '-picker');
    }

    function setupColourPicks() {
      var picks = {};
      setupColourFields.forEach(function (key) {
        var field = setupColourHex(key);
        picks[key] = field ? field.value : '';
      });
      return picks;
    }

    function paintSetupContrast(key) {
      var status = document.getElementById(
        'setup-theme-custom-' + key + '-status');
      var field = setupColourHex(key);
      var bgField = setupColourHex('bg');
      if (!status || !field || !bgField) return;
      // The wizard asks for the five readability colours - page, bg, fg,
      // selection and the error message - and carries the code colours
      // through hidden. Only the text picks have a contrast question; the
      // rest are panels and are shown no status line at all.
      if (TEXT_ON_BACKGROUND.indexOf(key) === -1) {
        status.hidden = true;
        return;
      }
      var ratio = 0;
      try {
        ratio = AccessibleTint.contrastRatio(
          AccessibleTint.parseHex(field.value),
          AccessibleTint.parseHex(bgField.value));
      } catch (error) {
        status.hidden = true;
        return;
      }
      status.hidden = false;
      status.textContent = ratio >= 4.5
        ? t('theme.custom_contrast_ok')
        : t('theme.custom_contrast_fail') +
          ' ' + t('theme.custom_contrast_fixed',
                  correctedTextColour(key, setupColourHex, setupColourFields));
    }

    function repaintSetupColours() {
      var palette;
      try {
        palette = customPalette(setupColourPicks());
      } catch (error) {
        return; // a field is mid-typing; the save validates it
      }
      themePalette.custom = palette;
      if (setupCustomChosen()) applyTheme('custom');
      setupColourFields.forEach(paintSetupContrast);
    }

    function saveSetupColours() {
      var payload = {};
      setupColourFields.forEach(function (key) {
        payload['theme_custom_' + key] = setupColourHex(key).value;
      });
      return saveConfig(payload).then(function (result) {
        if (!result || !result.ok) setupError();
      });
    }

    setupColourFields.forEach(function (key) {
      var hex = setupColourHex(key);
      var picker = setupColourPicker(key);
      if (hex) {
        hex.addEventListener('input', function () {
          // Allow colour names from the dictionary, auto-converting to hex.
          // A half-typed "#ff0" parses as #ffff00 and flashes the page; wait
          // for a complete #rrggbb or a recognised name before previewing.
          var val = hex.value.trim().toLowerCase();
          if (colourDictionary && colourDictionary[val]) {
            hex.value = colourDictionary[val];
            if (picker) picker.value = colourDictionary[val];
            repaintSetupColours();
            return;
          }
          if (!/^#[0-9a-fA-F]{6}$/.test(hex.value)) return;
          if (picker) picker.value = hex.value;
          repaintSetupColours();
        });
        hex.addEventListener('change', function () {
          saveSetupColours();
        });
      }
      if (picker) {
        picker.addEventListener('input', function () {
          hex.value = picker.value;
          repaintSetupColours();
        });
        picker.addEventListener('change', function () {
          saveSetupColours();
        });
      }
    });

    // The hex grid is a group of real radios, so arrow keys move between
    // its cells and the browser announces the choice. Choosing a cell
    // writes its value into the field and the native picker beside it.
    var swatchRadios = setupDialog.querySelectorAll(
      'input[name^="setup-theme-swatch-"]');
    Array.prototype.forEach.call(swatchRadios, function (radio) {
      radio.addEventListener('change', function () {
        var key = radio.getAttribute('data-custom-key');
        var hex = setupColourHex(key);
        var picker = setupColourPicker(key);
        if (hex) hex.value = radio.value;
        if (picker) picker.value = radio.value;
        repaintSetupColours();
        saveSetupColours();
      });
    });
    // The tick beside each colour commits it, same as the Settings builder:
    // nothing is saved by leaving a field, so a reader who clicks off a
    // half-finished pick does not overwrite the theme with a guess.
    Array.prototype.forEach.call(
      setupDialog.querySelectorAll('.setup-theme-confirm'),
      function (button) {
        button.addEventListener('click', function () {
          saveSetupColours();
        });
      });
  }

  // For anyone who skipped the first-run screen and wants it after all.
  if (btnSetupAgain) {
    btnSetupAgain.addEventListener('click', function () {
      saveConfig({ setup_complete: false, setup_step: 1 }).then(function (result) {
        if (result && result.ok) {
          window.location.reload();
          return;
        }
        if (settingsStatus) {
          settingsStatus.textContent = t('setup.error_saved');
          settingsStatus.classList.add('is-error');
        }
      });
    });
  }

  // Reset every setting to the defaults. One function for the button in
  // Settings and the emergency one in the corner, so the two cannot come to
  // mean different things. Two clicks on purpose: the first arms the button,
  // the second does it, so a reader who pressed it by accident has a visible
  // way out. The button disarms itself after a few seconds so it cannot stay
  // dangerous. Reloading is the point, exactly as it is for the language
  // picker and the setup screen: the whole page is drawn by the server from
  // the saved config, so a reload is the only way every control and every
  // panel agrees with what was just reset.
  function wireResetButton(button) {
    if (!button) return;
    var resetArmed = false;
    var resetTimer = null;
    var idleLabel = button.textContent;
    button.addEventListener('click', function () {
      if (!resetArmed) {
        resetArmed = true;
        button.textContent = t('settings.reset_confirm');
        button.classList.add('is-armed');
        resetTimer = setTimeout(function () {
          resetArmed = false;
          button.textContent = idleLabel;
          button.classList.remove('is-armed');
        }, 6000);
        return;
      }
      clearTimeout(resetTimer);
      button.disabled = true;
      fetch('/api/config/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_code: accessCode, locale: META.locale })
      })
        .then(function (res) {
          return res.json().then(function (data) { return { ok: res.ok, data: data }; });
        })
        .then(function (result) {
          if (result.ok) {
            // A flag, not the words. The banner translates what it says
            // when it shows it, so a message stored here in English would
            // be the one string every other language never reaches.
            localStorage.setItem('reset-setup-message', '1');
            window.location.reload();
            return;
          }
          resetFailed();
        })
        .catch(resetFailed);
    });

    function resetFailed() {
      button.disabled = false;
      button.textContent = idleLabel;
      button.classList.remove('is-armed');
      resetArmed = false;
      if (settingsStatus) {
        settingsStatus.textContent = t('settings.not_saved');
        settingsStatus.classList.add('is-error');
      }
    }
  }

  wireResetButton(btnResetConfig);
  wireResetButton(btnResetAll);

  // WCAG 2.4.11, focus not obscured, for the corner button. It floats over
  // the panes, so a control it covered would leave a keyboard user with
  // nothing on screen to show where focus went. When the newly focused
  // control sits under it, the button steps aside and comes back as soon as
  // focus moves on. It is never the target itself, so Tab still reaches it.
  if (btnResetAll) {
    document.addEventListener('focusin', function (event) {
      var target = event.target;
      if (!target || typeof target.getBoundingClientRect !== 'function' ||
          typeof btnResetAll.getBoundingClientRect !== 'function' ||
          btnResetAll === target ||
          (btnResetAll.contains && btnResetAll.contains(target))) {
        btnResetAll.classList.remove('is-ducked');
        return;
      }
      var inner = target.getBoundingClientRect();
      if (!inner.width && !inner.height) {
        btnResetAll.classList.remove('is-ducked');
        return;
      }
      var outer = btnResetAll.getBoundingClientRect();
      var overlaps = !(
        inner.right < outer.left || inner.left > outer.right ||
        inner.bottom < outer.top || inner.top > outer.bottom);
      btnResetAll.classList.toggle('is-ducked', overlaps);
    });
    document.addEventListener('focusout', function () {
      btnResetAll.classList.remove('is-ducked');
    });
  }

  // ---------- Settings backup ----------
  // Export is a plain download: the browser saves the file the server
  // sends and the page is left alone. Import reads the file the reader
  // chose, sends it to the server, and reloads so the new settings are
  // painted from the top rather than half-applied.
  function showBackupStatus(message, isError) {
    if (!backupStatus) return;
    backupStatus.textContent = message;
    backupStatus.classList.toggle('is-error', !!isError);
  }

  if (btnExportConfig) {
    btnExportConfig.addEventListener('click', function () {
      // A download, not a navigation: the server sends the file with a
      // Content-Disposition header, so the browser saves it and stays put.
      window.location.href = '/api/config/export';
    });
  }

  if (btnImportConfig && configFileInput) {
    btnImportConfig.addEventListener('click', function () {
      configFileInput.click();
    });

    configFileInput.addEventListener('change', function () {
      var file = configFileInput.files && configFileInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed;
        try {
          parsed = JSON.parse(reader.result);
        } catch (error) {
          showBackupStatus(t('config.import_not_a_file'), true);
          return;
        }
        // The file the app writes wraps the settings under "config". A
        // bare settings object is accepted too, so a hand-written file
        // works as well as one the app saved.
        var settings = (parsed && typeof parsed === 'object' && parsed.config)
          ? parsed.config
          : parsed;
        fetch('/api/config/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            config: settings,
            access_code: accessCode,
            locale: META.locale
          })
        })
          .then(function (res) {
            return res.json().then(function (data) { return { ok: res.ok, data: data }; });
          })
          .then(function (result) {
            if (result.ok) {
              showBackupStatus(t('config.import_success'), false);
              window.location.reload();
              return;
            }
            showBackupStatus(
              (result.data && result.data.error) || t('config.import_failed'), true);
          })
          .catch(function () {
            showBackupStatus(t('config.import_failed'), true);
          });
      };
      reader.onerror = function () {
        showBackupStatus(t('config.import_failed'), true);
      };
      reader.readAsText(file);
    });
  }

  // ---------- TTS ----------
  // The browser already knows how to read a line out loud; what it does not
  // know is that this app is meant for people who would rather not have to
  // work out what a button does before pressing it. So four separate
  // decisions decide whether something is spoken: what its name is, whether
  // it is worth saying, which voice says it, and whether to wait first.
  //
  // Nothing here touches the editor or the output. Those are the places
  // where speaking on hover turns into noise - a reader moving the pointer
  // across a screen of code would set off a queue of voices, and worse,
  // cancel the error they were trying to hear.
  var MAX_SPEECH_CHARS = 400;

  // Never read aloud, at any scope: the places a hover would be a nuisance
  // rather than a help.
  var NEVER_SPOKEN = '#editor, #output, .CodeMirror, [contenteditable=""], '
    + '[contenteditable="true"]';

  // What "the things that do something" means for the hover scope. Inputs
  // and selects are in here because their label is exactly the thing a
  // reader wants before touching them, and the name of a text field is
  // usually the one thing the page does not show in the same place.
  var HOVER_CONTROLS = 'button, a[href], input, select, textarea, [role="switch"], '
    + '[role="button"], [role="tab"], summary, label, legend, h1, h2, h3, h4, h5, h6, th';

  // Only read when the scope is "all". This is the difference between a
  // helpful app and an unusable one, which is why it is the reader's call.
  var HOVER_TEXT = 'p, li, td, dt, dd, blockquote, figcaption, caption, '
    + '.field-help, .settings-legend, .switch-text, .notice, .tagline';

  function cleanText(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  }

  // Element.closest is avoided deliberately: walking the chain by hand is
  // the same answer, and the DOM test harness has no layout engine to
  // implement it with.
  function closestOf(el, selectors) {
    var node = el;
    while (node && node !== document.body) {
      if (node.matches && node.matches(selectors)) return node;
      node = node.parentNode;
    }
    return null;
  }

  function isHidden(el) {
    return !!(closestOf(el, '[hidden], [aria-hidden="true"]'));
  }

  // The name of a thing, in the order a screen reader would go looking for
  // it. Returns an empty string when there is genuinely nothing to say,
  // which is the signal not to speak rather than to read out a stray
  // punctuation mark.
  function labelFor(el) {
    if (!el) return '';
    var tag = (el.tagName || '').toLowerCase();
    var name = cleanText(el.getAttribute && el.getAttribute('aria-label'));

    if (!name && el.labels && el.labels.length) {
      name = cleanText(el.labels[0].textContent);
    }
    if (!name) {
      var wrapping = closestOf(el, 'label');
      if (wrapping) name = cleanText(wrapping.textContent);
    }

    // A control's own text: what a button says, or which option a
    // dropdown is currently showing. Reading only the label of a dropdown
    // would leave the reader knowing the field name and none of its
    // contents.
    var own = '';
    if (tag === 'select') {
      var option = el.options && el.selectedIndex >= 0
        ? el.options[el.selectedIndex]
        : null;
      own = cleanText(option && (option.textContent || option.text));
    } else if (tag === 'input') {
      if (el.type === 'checkbox' || el.type === 'radio') {
        own = el.checked ? t('speak.on') : t('speak.off');
      } else if (el.type === 'range' || el.type === 'number') {
        own = cleanText(el.value);
      } else {
        own = cleanText(el.getAttribute && el.getAttribute('placeholder'));
      }
    } else if (tag === 'img') {
      own = '';
    } else {
      own = cleanText(el.textContent);
    }

    if (own === name) own = '';
    if (name && own) return name + ', ' + own;
    if (own) return own;
    if (name) return name;

    return cleanText(el.getAttribute && el.getAttribute('title'));
  }

  // A switch is read with its state, the way VoiceOver and NVDA read it.
  // Without the state, "Reduce motion" sounds identical whether the app is
  // about to obey the request or ignore it.
  function withState(text, el) {
    if (!el || !el.getAttribute) return text;
    if (el.getAttribute('role') !== 'switch') return text;
    return text + ', ' + t(el.getAttribute('aria-checked') === 'true'
      ? 'speak.on' : 'speak.off');
  }

  function shorten(text) {
    if (text.length <= MAX_SPEECH_CHARS) return text;
    return text.slice(0, MAX_SPEECH_CHARS).replace(/\s+\S*$/, '') + t('speak.cut_off');
  }

  function whatToSay(el) {
    if (!el || isHidden(el) || closestOf(el, NEVER_SPOKEN)) return '';
    return shorten(withState(labelFor(el), el));
  }

  function loadVoices() {
    if (!('speechSynthesis' in window) || !ttsVoice) return;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;

    // A choice the reader made themselves is remembered in speechVoiceName,
    // not in the picker's value, because loadVoices moves that value around
    // to show the automatic choice below. Reading it from the wrong one is
    // how a hand-picked voice gets quietly forgotten on the next reload.
    var current = speechVoiceName;
    ttsVoice.innerHTML = '';
    var def = document.createElement('option');
    def.value = '';
    def.textContent = t('speak.system_default');
    ttsVoice.appendChild(def);

    // The picker is in the same order pickVoice would choose from: the
    // reader's own language first, and within it the voices matching the
    // preferred gender. Operating systems list voices alphabetically by
    // English name, which for a Hindi or Arabic reader puts a page of
    // English options above the one voice that reads their language.
    var ordered = voicesForLocale(voices);
    ordered.forEach(function (voice) {
      var option = document.createElement('option');
      // value holds the voice name; the language is shown so a reader
      // can tell two similarly named voices apart.
      option.value = voice.name;
      option.textContent = voice.name + ' (' + voice.lang + ')';
      ttsVoice.appendChild(option);
    });

    if (current) {
      ttsVoice.value = current;
      // A voice can be removed from the machine between one visit and the
      // next, and a picker pointed at an option that is no longer there shows
      // nothing at all. Treat that as no choice, so the fallback below
      // applies and the reader is shown what will actually be read out.
      if (ttsVoice.value !== current) current = '';
    }

    if (!current) {
      // No voice of their own, so the app is choosing one for them. Leaving
      // the picker on "System default" would then be a small lie: the
      // system default is not what is read out, and a reader who wanted to
      // see which voice that is had no way to find out. Showing the actual
      // choice makes the guess visible and lets them correct it in one
      // click, without saving anything they did not pick themselves.
      var chosen = pickVoice();
      if (chosen) ttsVoice.value = chosen.name;
    }
  }

  // The speech API does not report whether a voice is male or female, so
  // this is a guess from the name, and it is only ever a guess: it is used
  // to order the choices, never to hide a voice the reader picked.
  //
  // The names are grouped by the languages the app ships in, because they
  // are not one list that grows. Windows names its voices after people,
  // and names them differently for each language - "Zira" is the English
  // one, "Swara" is the Hindi one, "Hoda" is the Arabic one - so a list
  // with only English names in it silently matched nothing for a Hindi or
  // Arabic reader, who would have been handed whatever voice happened to
  // be first. Adding a language means adding its names here.
  //
  // What is left over is 'unknown', which is the honest answer for a voice
  // nobody has heard of, and it falls back to the browser's own choice.
  var VOICE_NAMES = {
    en: {
      female: 'female|woman|girl|samantha|karen|serena|moira|tessa|fiona|'
        + 'victoria|zira|allison|ava|amelie|katja|lucia|marlene|nicky|petra|'
        + 'helena|susan|agnes|carla|catherine|alice|joana|nora|sonia|paulina|'
        + 'aria|jenny|michelle|natural|hazel|zoe',
      male: 'male|man|boy|david|daniel|alex|fred|thomas|oliver|james|george|'
        + 'paul|mark|rishi|diego|mateo|riccardo|yannick|albert|aaron|ryan|'
        + 'markus|brandon|christopher|eric|guy|jake|roger|steffan',
    },
    hi: {
      // Windows: Swara and Hemant. Google: several Hindi voices, and the
      // ones that name their gender say so outright.
      female: 'female|woman|girl|swara|lakshmi|sangeeta|kalpana|lekha|asha',
      male: 'male|man|boy|hemant|madhur|rishi|raj|aarav|ravi',
    },
    fr: {
      // Windows: Denise and Henri. macOS adds a few more.
      female: 'female|femme|woman|girl|denise|amélie|amelie|audrey|marie|'
        + 'chantal|virginie|lucie',
      male: 'male|homme|man|boy|henri|thomas|bernard|nicolas|olivier|'
        + 'georges|antoine|mathieu|frédéric|frederic',
    },
    es: {
      // Windows Mexico: Sabina and Diego. Windows Spain: Helena and Pablo.
      female: 'female|mujer|woman|girl|sabina|helena|monica|lucia|paula|'
        + 'carmen|rosa|valentina',
      male: 'male|hombre|man|boy|diego|pablo|javier|raul|carlos|miguel|'
        + 'sergio|antonio',
    },
    ar: {
      // Windows Arabic: Hoda and Naayf. Google Arabic voices are named
      // after the dialect, and say their gender where they know it.
      female: 'female|امرأة|woman|girl|hoda|huuda|leila|maja|female-arabic',
      male: 'male|رجل|man|boy|naayf|خليل|male-arabic',
    },
    uk: {
      // Windows and Edge Ukrainian: Ostap and Polina. Google names its
      // Ukrainian voice in Ukrainian, so the endonym is matched too.
      female: 'female|woman|girl|жінка|поліна|polina|тетяна|tetyana|'
        + 'ukrainian-female',
      male: 'male|man|boy|чоловік|остап|ostap|ukrainian-male',
    },
    ru: {
      // Windows Russian: Irina and Pavel. Edge natural voices are Dariya
      // and Dmitry; Yandex voices are named Alena and Filipp. Google names
      // its Russian voices in Russian, so the endonyms are matched too.
      female: 'female|woman|girl|женщина|ирин|irina|дарья|dariya|daria|'
        + 'алена|alena|елена|elena|ольга|olga|анна|anna|мария|maria|'
        + 'татьяна|tatiana|светлана|svetlana|russian-female',
      male: 'male|man|boy|мужчина|павел|pavel|дмитрий|dmitry|dmitri|'
        + 'филипп|filipp|иван|ivan|александр|alexander|сергей|sergei|'
        + 'максим|maxim|russian-male',
    },
  };

  // The names are matched on word boundaries, and "\\b" is the wrong tool
  // for that here. It only treats a letter as a word character where the
  // engine says so, which for "Amélie" it does but for "رجل" it does not:
  // both boundaries land in the wrong place and the Arabic name is never
  // found, leaving an Arabic reader with the system's arbitrary choice.
  // Asking for "not a letter and not a digit" instead is the rule that was
  // meant, and it behaves the same in every language on the list.
  function namePattern(names) {
    return new RegExp('(^|[^\\p{L}\\p{N}])(' + names + ')($|[^\\p{L}\\p{N}])', 'iu');
  }

  function voiceGender(voice) {

    var name = ((voice && voice.name) || '') + ' ' + ((voice && voice.voiceURI) || '');
    var locale = String(META.locale || 'en').toLowerCase().split(/[-_]/)[0];
    // The reader's own language is tried first, then English, because a
    // Windows install lists its Hindi voices in English on some versions.
    var order = [locale, 'en'];
    for (var i = 0; i < order.length; i++) {
      var set = VOICE_NAMES[order[i]];
      if (!set) continue;
      if (namePattern(set.female).test(name)) return 'female';
      if (namePattern(set.male).test(name)) return 'male';
    }
    return 'unknown';
  }

  // Voices that sound the right language first, so a Hindi interface is
  // not read by an English voice simply because it was listed earlier.
  // Within each language group, the voices matching the preferred gender
  // come first, so the automatic choice and the top of the picker agree
  // with each other.
  function voicesForLocale(voices) {
    var wanted = String(META.locale || 'en').toLowerCase();
    var exact = [];
    var sameLanguage = [];
    var rest = [];
    voices.forEach(function (voice) {
      var lang = String(voice.lang || '').toLowerCase();
      if (lang === wanted) exact.push(voice);
      else if (lang.split(/[-_]/)[0] === wanted.split(/[-_]/)[0]) sameLanguage.push(voice);
      else rest.push(voice);
    });

    var preferred = ttsVoiceGenderValue;
    var sort = function (list) {
      if (preferred === 'any') return list;
      var match = [];
      var other = [];
      list.forEach(function (voice) {
        if (voiceGender(voice) === preferred) match.push(voice);
        else other.push(voice);
      });
      return match.concat(other);
    };

    return sort(exact).concat(sort(sameLanguage), sort(rest));
  }

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    // A voice the reader chose themselves always wins, whatever the
    // gender preference says. They can see the name; the app cannot.
    for (var i = 0; i < voices.length; i++) {
      if (speechVoiceName && voices[i].name === speechVoiceName) return voices[i];
    }
    if (ttsVoiceGenderValue === 'any') return null;
    // A saved voice that is not installed any more is deliberately still
    // saved, so it comes back if the reader puts it back. It cannot be used
    // today, though, and the alternative is leaving speech to whatever the
    // operating system picks - which for a non-English reader is usually an
    // English voice. So the preference below is used instead, and the picker
    // shows the voice that is really being read out.

    var ordered = voicesForLocale(voices);
    for (var j = 0; j < ordered.length; j++) {
      if (voiceGender(ordered[j]) === ttsVoiceGenderValue) return ordered[j];
    }
    // Nothing installed matches the preference. Saying nothing would be
    // worse than a wrong guess, so the browser picks its own default.
    return null;
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    var words = cleanText(text);
    if (!words) return;
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(words);
    utterance.rate = speechRate;
    utterance.pitch = 1.0;
    // Without this the voice reads Hindi and French words in an English
    // accent, which is the one thing that makes a foreign interface
    // genuinely hard to follow.
    if (META.locale) utterance.lang = META.locale;
    var voice = pickVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  // ---------- Hover and click ----------
  // Both are delegated from the document, so the page does not grow a
  // listener every time the editor is redrawn.
  var hoverTimer = null;
  var hoverTarget = null;

  function hoverTargetFor(el, event) {
    if (!ttsEnabled) return null;
    var pane = hoverPaneKey(el, event);
    if (pane) return pane;
    if (ttsHoverScopeValue === 'off') return null;
    var control = closestOf(el, HOVER_CONTROLS);
    if (control) return control;
    if (ttsHoverScopeValue !== 'all') return null;
    return closestOf(el, HOVER_TEXT);
  }

  // The line under the pointer, or null when the editor cannot be asked -
  // which is also the case in a test without a real CodeMirror.
  function pointerLine(event) {
    if (!event || !editor || typeof editor.coordsChar !== 'function') return null;
    var pos = editor.coordsChar({ left: event.clientX, top: event.clientY });
    if (!pos || pos.line == null) return null;
    return pos.line;
  }

  // The three panes can be read on hover as well, when the reader ticks
  // them. A key comes back rather than an element: the code's words depend
  // on which line the pointer is on, and naming the line means moving down
  // the code reads each line as it arrives instead of one endless
  // paragraph. The panes come first so that pointing at code or results
  // reads them, and only a pointer over none of the three falls through to
  // the page's own controls and text.
  function hoverPaneKey(el, event) {
    if (ttsHoverCode && closestOf(el, '#editor, .CodeMirror')) {
      var line = pointerLine(event);
      if (line !== null) return 'code:' + line;
      return null;
    }
    if (ttsHoverOutput && closestOf(el, '#output')) return 'output';
    if (ttsHoverShell && shellOutput && closestOf(el, '#shell-output')) {
      return 'shell';
    }
    return null;
  }

  // What a pane key says. The results and the shell are capped like every
  // other spoken phrase: a long run is cut at a word boundary rather than
  // read back whole. The code pane reads the one line, not the file.
  function hoverPaneWords(key) {
    if (key === 'output') {
      return shorten(cleanText(outputEl ? outputEl.textContent : ''));
    }
    if (key === 'shell') {
      return shorten(cleanText(shellOutput ? shellOutput.textContent : ''));
    }
    if (key.indexOf('code:') === 0 && editor && editor.getLine) {
      var line = parseInt(key.slice(5), 10);
      if (!isNaN(line)) return shorten(cleanText(editor.getLine(line)));
    }
    return '';
  }

  function clearHover() {
    if (hoverTimer !== null) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
    hoverTarget = null;
  }

  function onMouseOver(event) {
    var target = hoverTargetFor(event && event.target, event);
    if (!target) {
      clearHover();
      return;
    }
    // Moving between a button and the words inside it is still one thing
    // under the pointer, and a screen reader would not repeat itself here.
    if (target === hoverTarget) return;
    clearHover();
    hoverTarget = target;
    hoverTimer = setTimeout(function () {
      hoverTimer = null;
      var words = typeof hoverTarget === 'string'
        ? hoverPaneWords(hoverTarget)
        : whatToSay(hoverTarget);
      if (words) speak(words);
    }, Math.max(0, ttsHoverDelayMs || 0));
  }

  function onMouseOut(event) {
    var from = hoverTargetFor(event && event.target, event);
    if (!from) return;
    var to = hoverTargetFor(event && event.relatedTarget, event);
    if (to === from) return;
    clearHover();
  }

  // Capture phase, and this is the whole reason for it. A click on Run
  // starts the program, whose output then speaks and replaces whatever was
  // said here. Speaking the button name afterwards would cancel the output
  // the reader actually asked for.
  function onClick(event) {
    if (!ttsClickToSpeak || !ttsEnabled) return;
    var el = event && event.target;
    if (!el || closestOf(el, NEVER_SPOKEN)) return;
    if (el.disabled) return;
    var words = whatToSay(el);
    if (words) speak(words);
  }

  document.addEventListener('mouseover', onMouseOver);
  document.addEventListener('mouseout', onMouseOut);
  document.addEventListener('click', onClick, true);

  // ---------- Run code ----------
  var errorMarkers = [];

  function clearErrorMarkers() {
    errorMarkers.forEach(function (m) { m.clear(); });
    errorMarkers = [];
  }

  function highlightErrorLine(lineNumber) {
    clearErrorMarkers();
    if (!lineNumber) return;
    var line = lineNumber - 1; // CodeMirror lines are 0-based
    if (line < 0 || line >= editor.lineCount()) return;
    var marker = editor.markText(
      { line: line, ch: 0 },
      { line: line, ch: editor.getLine(line).length },
      { className: 'cm-error-line' }
    );
    errorMarkers.push(marker);
    editor.scrollIntoView({ line: line, ch: 0 }, 100);
    editor.setCursor({ line: line, ch: 0 });
  }

  // The answers this program has been given, one per question it has asked,
  // and the code they were collected against.
  //
  // The program is started again from the top with all of them on every
  // answer rather than left running while the reader types. That keeps every
  // request the same one-shot run the app already knew how to do, with nothing
  // alive in between to time out and nothing to clean up if a reader closes
  // the tab halfway through answering.
  var pendingAnswers = [];
  var answersForCode = null;
  var answerForm = document.getElementById('answer-form');
  var answerInput = document.getElementById('answer-input');
  var answerStatus = document.getElementById('answer-status');

  // The program that is running now, if any. Its name lets a stop find that
  // program and not another, and the flag stops the run's own result being
  // read back after the reader has already stopped it.
  var currentRun = null;

  function newRunId() {
    // Any unique name will do. It travels to the server and becomes part of a
    // file name there, which checks it before it is used.
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'run' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function updateStopButton() {
    if (!btnStop) return;
    // Only while a program is running. Once the reader stops it the program is
    // going, so there is nothing left for the button to do.
    btnStop.hidden = !(currentRun && !currentRun.stopped);
  }

  // Stop the program that is running. The program is a separate process from
  // the app, so the window, the editor and the transcripts carry on exactly as
  // they are; only the reader's code stops.
  function stopRun() {
    if (!currentRun || currentRun.stopped) return false;
    var runId = currentRun.id;
    currentRun.stopped = true;
    updateStopButton();
    fetch('/api/run/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        run_id: runId,
        access_code: accessCode,
        locale: META.locale
      })
    }).catch(function () {
      // The stop travels on its own. If it cannot be sent the run still ends
      // at its own ceiling, which is where it ended before this existed.
    });
    // Said straight away rather than waiting for the run to come back, because
    // the reader has asked for it and the interface should not sit on the word
    // "Running" while that travels.
    rememberTrace(null);
    answerForm.hidden = true;
    errorPanel.hidden = true;
    outputEl.textContent = t('output.stopped');
    return true;
  }

  function runCode() {
    pendingAnswers = [];
    answersForCode = null;
    recordEvent('code_run');
    awardAchievement('first_run');
    startRun();
  }

  function startRun() {
    var code = editor.getValue();
    // Editing the code invalidates the answers: they belong to the program
    // that asked for them, and replaying them into a different one would give
    // an answer to a question this version never asked. Restarting with none
    // is the honest result, because that run asks its first question again.
    if (code !== answersForCode) {
      pendingAnswers = [];
      answersForCode = code;
    }
    outputEl.textContent = t('output.running');
    errorPanel.hidden = true;
    answerForm.hidden = true;
    clearErrorMarkers();

    var runId = newRunId();
    currentRun = { id: runId, stopped: false };
    updateStopButton();

    fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: code,
        access_code: accessCode,
        locale: META.locale,
        answers: pendingAnswers,
        run_id: runId
      })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        // The run is over by the time a result arrives, so the stop button has
        // nothing left to act on. A run the reader stopped is not read back:
        // its result would replace the message they asked for with a halved
        // transcript presented as a finished program.
        var wasStopped = currentRun && currentRun.stopped;
        currentRun = null;
        updateStopButton();
        if (wasStopped) {
          return;
        }
        if (data.code_required) {
          if (promptForAccessCode()) {
            runCode();
          } else {
            outputEl.textContent = t('output.locked');
            errorMessage.textContent = data.error;
            errorPanel.hidden = false;
          }
          return;
        }
        rememberTrace(data.trace);
        // An empty transcript is a real state while waiting: a bare input()
        // has printed nothing, and the row beneath it is the whole question.
        // "(no output)" would say the program did nothing while it is in fact
        // sat there waiting to be answered.
        outputEl.textContent = data.output
          || (data.awaiting_answer ? '' : t('output.no_output'));
        if (data.awaiting_answer) {
          // The program stopped because it wanted an answer it had not been
          // given, which is a question rather than a failure. What it asked
          // is already the last line of the output, so the row turns up
          // beneath it with the cursor ready and nothing to explain.
          errorPanel.hidden = true;
          answerForm.hidden = false;
          answerStatus.textContent = t('output.answer_waiting');
          answerInput.focus();
          playSound('pause');
          if (ttsEnabled) {
            // Only what has not been said yet. The program is started again
            // from the top on every answer, so reading the whole output would
            // repeat the earlier questions on each one; the question at the
            // end of it is the only new part.
            var question = (data.output || '').split('\n').pop().trim();
            speak(question || t('output.answer_waiting'));
          }
          return;
        }
        answerForm.hidden = true;
        answerStatus.textContent = '';
        if (data.error) {
          var showSystem = errorTypeSelect && errorTypeSelect.value === 'system';
          errorState.friendly = data.error;
          errorState.original = data.original_error || '';
          errorState.line = data.error_line;
           var errorText = showSystem
             ? (errorState.original || errorState.friendly)
             : errorState.friendly;
           errorMessage.textContent = breakLongSentences(errorText);
          errorPanel.hidden = false;
          var fixBtn = document.getElementById('btn-fix-indent-error');
          if (fixBtn) {
            var isIndent = /indent/i.test(data.error || '') || /mixed/i.test(data.error || '');
            fixBtn.hidden = !isIndent;
            if (isIndent) {
              fixBtn.onclick = function () {
                fixIndentation();
                fixBtn.hidden = true;
              };
            }
          }
          highlightErrorLine(showSystem ? null : data.error_line);
          playSound('error');
          if (ttsEnabled) speak(data.error);
        } else {
          errorPanel.hidden = true;
          playSound('success');
          if (ttsEnabled) speak(data.output || t('speak.finished'));
        }
      })
      .catch(function () {
        var wasStopped = currentRun && currentRun.stopped;
        currentRun = null;
        updateStopButton();
        if (wasStopped) {
          return;
        }
        rememberTrace(null);
        answerForm.hidden = true;
        outputEl.textContent = t('output.runner_unreachable');
        errorMessage.textContent = t('output.server_down');
        errorPanel.hidden = false;
        playSound('error');
      });
  }

  // One more answer, then the program runs again from the top with all of
  // them. The form hides immediately, so a second click or a second Enter
  // cannot add an answer to a question the program has already been given.
  answerForm.addEventListener('submit', function (event) {
    event.preventDefault();
    pendingAnswers.push(answerInput.value);
    answerInput.value = '';
    startRun();
  });

  // ---------- Trace table ----------
  // What each line did to the reader's variables, captured while the program
  // ran and offered afterwards. Every run is traced rather than only the ones
  // that ask, because the button is pressed once the run is already over and
  // there is no second chance to collect it.
  var traceButton = document.getElementById('btn-trace');
  var traceWindow = document.getElementById('trace-window');
  var traceRows = document.getElementById('trace-rows');
  var traceNote = document.getElementById('trace-note');
  var traceScroll = document.getElementById('trace-scroll');
  var traceGrip = document.getElementById('trace-grip');
  var traceCloseBtn = document.getElementById('trace-close');

  // The last run's trace, or null when there is nothing worth opening.
  var lastTrace = null;
  var traceOffset = { x: 0, y: 0 };
  var traceDrag = null;
  var TRACE_STEP = 16;

  function moveTrace(x, y) {
    traceOffset.x = x;
    traceOffset.y = y;
    // transform and nothing else. A drag writes this on every pointer move,
    // so a property that takes part in layout would relayout the page at
    // pointer speed, under the code the reader is trying to read.
    traceWindow.style.transform =
      'translate(' + traceOffset.x + 'px, ' + traceOffset.y + 'px)';
  }

  // The button's highlight is the state of the window: lit when the table is
  // open, plain when it is closed. It is one answer told two ways, the class
  // for the reader who can see it and aria-expanded for the one who cannot.
  function paintTraceButton() {
    if (!traceButton) return;
    var open = !!(traceWindow && traceWindow.open);
    traceButton.classList.toggle('active', open);
    traceButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function rememberTrace(trace) {
    lastTrace = trace && trace.available ? trace : null;
    if (!traceButton || !traceWindow) return;
    traceButton.disabled = lastTrace === null;
    // A disabled button is not focusable, so the title is the only place a
    // reader who has not run anything yet can find out why it is dead.
    traceButton.title = lastTrace === null
      ? t('trace.not_run_yet')
      : t('trace.button_title');
    // The table describes one run. If it is open while another run finishes,
    // it shows the new one rather than going stale in front of the reader.
    if (traceWindow.open) {
      if (lastTrace === null) {
        traceWindow.close();
      } else {
        renderTrace();
      }
    }
    paintTraceButton();
  }

  function renderTrace() {
    // Every cell is written with textContent. These values are the reader's own
    // code run through repr(), so a string holding markup has to appear as
    // those characters instead of becoming part of the page.
    traceRows.textContent = '';
    traceNote.hidden = true;
    traceScroll.hidden = false;

    var rows = lastTrace.rows || [];
    if (rows.length === 0) {
      traceScroll.hidden = true;
      traceNote.textContent = t('trace.empty');
      traceNote.hidden = false;
      return;
    }

    var fragment = document.createDocumentFragment();
    rows.forEach(function (row) {
      var tr = document.createElement('tr');
      var line = document.createElement('td');
      line.className = 'trace-line';
      line.textContent = String(row[0]);
      var name = document.createElement('td');
      name.className = 'trace-name';
      name.textContent = String(row[1]);
      var value = document.createElement('td');
      value.className = 'trace-value';
      value.textContent = String(row[2]);
      tr.appendChild(line);
      tr.appendChild(name);
      tr.appendChild(value);
      fragment.appendChild(tr);
    });
    traceRows.appendChild(fragment);

    if (lastTrace.truncated) {
      traceNote.textContent = t('trace.truncated', lastTrace.shown, lastTrace.steps);
      traceNote.hidden = false;
    }
  }

  function openTrace() {
    if (!lastTrace) return;
    renderTrace();
    // show() and not showModal(). The reader is holding the table against the
    // code, so the page behind it has to stay readable and reachable.
    traceWindow.show();
    traceWindow.focus();
    paintTraceButton();
  }

  if (traceButton && traceWindow && traceRows && traceGrip && traceCloseBtn) {
    traceButton.addEventListener('click', openTrace);

    traceCloseBtn.addEventListener('click', function () {
      traceWindow.close();
    });

    traceWindow.addEventListener('close', function () {
      paintTraceButton();
      if (!traceButton.disabled) traceButton.focus();
    });

    // Dragging. Pointer capture keeps the window on the pointer when the
    // pointer outruns it, which is what a quick drag does.
    traceGrip.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      traceDrag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        originX: traceOffset.x,
        originY: traceOffset.y
      };
      traceGrip.setPointerCapture(event.pointerId);
      // Stops the drag from selecting the heading text as it passes over it.
      event.preventDefault();
    });

    traceGrip.addEventListener('pointermove', function (event) {
      if (!traceDrag || event.pointerId !== traceDrag.id) return;
      moveTrace(
        traceDrag.originX + (event.clientX - traceDrag.x),
        traceDrag.originY + (event.clientY - traceDrag.y)
      );
    });

    function endTraceDrag(event) {
      if (!traceDrag || event.pointerId !== traceDrag.id) return;
      traceDrag = null;
    }

    traceGrip.addEventListener('pointerup', endTraceDrag);
    traceGrip.addEventListener('pointercancel', endTraceDrag);

    // The same movement from the keyboard. Arrow keys nudge, and Home puts the
    // window back where it started, which is what somebody wants after moving
    // it somewhere awkward.
    traceGrip.addEventListener('keydown', function (event) {
      var dx = 0;
      var dy = 0;
      if (event.key === 'ArrowLeft') { dx = -TRACE_STEP; }
      else if (event.key === 'ArrowRight') { dx = TRACE_STEP; }
      else if (event.key === 'ArrowUp') { dy = -TRACE_STEP; }
      else if (event.key === 'ArrowDown') { dy = TRACE_STEP; }
      else if (event.key === 'Home') { moveTrace(0, 0); event.preventDefault(); return; }
      else { return; }
      moveTrace(traceOffset.x + dx, traceOffset.y + dy);
      // Otherwise the arrow keys scroll the table underneath as well.
      event.preventDefault();
    });

    // WCAG 2.4.11, focus not obscured. The window floats over the page because
    // it is deliberately not modal: the reader holds the table against the code
    // behind it. The cost is that a control can take focus while sitting
    // entirely underneath, which leaves a keyboard user with nothing on screen
    // to show where they are. When that happens the window gives way. It is
    // only closed when the new focus target is completely covered, never when
    // the target is merely beside or behind part of it, so a reader comparing a
    // row with the code on the other side keeps the table open.
    document.addEventListener('focusin', function (event) {
      if (!traceWindow.open) return;
      var target = event.target;
      if (!target || typeof target.getBoundingClientRect !== 'function') return;
      if (traceWindow.contains && traceWindow.contains(target)) return;

      var inner = target.getBoundingClientRect();
      var outer = traceWindow.getBoundingClientRect();
      // The stub in the harness, and any browser that predates the feature,
      // answers with zeroes rather than a rect; treating that as "covered"
      // would close the window on every focus move.
      if (!inner.width && !inner.height) return;

      var covered =
        inner.left >= outer.left &&
        inner.left + inner.width <= outer.left + outer.width &&
        inner.top >= outer.top &&
        inner.top + inner.height <= outer.top + outer.height;
      if (covered) traceWindow.close();
    });
  }

  // ---------- Save / Open files ----------
  function updateLastSaved() {
    var el = document.getElementById('last-saved-time');
    if (el) el.textContent = t('nav.last_saved', new Date().toLocaleTimeString(META.locale));
  }
  function saveFile() {
    var content = editor.getValue();
    var suggestedName = 'my_code.py';

    if (window.showSaveFilePicker) {
      window.showSaveFilePicker({
        suggestedName: suggestedName,
        types: [{ description: t('file.python_type'), accept: { 'text/x-python': ['.py'] } }]
      })
        .then(function (handle) { return handle.createWritable(); })
        .then(function (writable) {
          return writable.write(content).then(function () { return writable.close(); });
        })
        .then(function () {
          savedSnapshot = content;
          outputEl.textContent = t('output.saved');
          errorPanel.hidden = true;
          updateLastSaved();
        })
        .catch(function (err) {
          if (err.name !== 'AbortError') {
            outputEl.textContent = t('output.save_failed');
          }
        });
    } else {
      // Fallback: download the file
      var blob = new Blob([content], { type: 'text/x-python' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = suggestedName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      savedSnapshot = content;
      outputEl.textContent = t('output.downloaded');
      errorPanel.hidden = true;
      updateLastSaved();
    }
  }

  function openFile() {
    if (window.showOpenFilePicker) {
      window.showOpenFilePicker({
        types: [{ description: t('file.python_type'), accept: { 'text/x-python': ['.py'] } }]
      })
        .then(function (handles) { return handles[0].getFile(); })
        .then(function (file) { return file.text(); })
        .then(function (text) {
          editor.setValue(text);
          savedSnapshot = text;
          clearErrorMarkers();
          outputEl.textContent = t('output.opened');
          errorPanel.hidden = true;
        })
        .catch(function (err) {
          if (err.name !== 'AbortError') {
            outputEl.textContent = t('output.open_failed');
          }
        });
    } else {
      fileInput.click();
    }
  }

  // ---------- Read line aloud ----------
  function readLine() {
    var selection = editor.getSelection();
    var text = selection || editor.getLine(editor.getCursor().line);
    if (text && text.trim()) {
      speak(text);
    }
  }

  // ---------- Event wiring ----------
  btnRun.addEventListener('click', runCode);
  if (btnStop) btnStop.addEventListener('click', stopRun);

  // ---------- Key presses: what runs the program, and what stops it ----------

  // Both presses come from the two lists in Settings rather than being
  // written into this file, so what the reader chose on screen is what fires.
  // They are handled here, on the document, and not in the editor's own key
  // map: one place to look, one press that can never be handled twice, and a
  // stop that reaches the program from wherever focus happens to be.
  var lastEscape = 0;
  var DOUBLE_ESCAPE_MS = 700;

  function currentRunKey() {
    return runKeyEl ? runKeyEl.value : 'Ctrl+Enter';
  }

  function currentStopKey() {
    return stopKeyEl ? stopKeyEl.value : 'Escape Escape';
  }

  // Escape pressed twice is the one stop that is not a single combination,
  // and it is the default. Spelled with a space so it reads the same in the
  // list, in the config file and on screen.
  function keyParts(combo) {
    if (combo === 'Escape Escape') return { base: 'Escape', mods: [] };
    var pieces = String(combo == null ? '' : combo).split('+');
    return {
      base: pieces[pieces.length - 1],
      mods: pieces.slice(0, pieces.length - 1)
    };
  }

  function pressMatches(combo, event) {
    var wanted = keyParts(combo);
    // The base key and every modifier must line up exactly, so a stored
    // press only ever fires on the press it names.
    if (event.key !== wanted.base) return false;
    // Ctrl and Cmd are the same key here. The list says Ctrl because that
    // is the key on the Windows build, and the same press is Cmd when the
    // app is opened in a browser.
    var ctrl = event.ctrlKey === true || event.metaKey === true;
    if (ctrl !== (wanted.mods.indexOf('Ctrl') !== -1)) return false;
    if ((event.altKey === true) !== (wanted.mods.indexOf('Alt') !== -1)) return false;
    if ((event.shiftKey === true) !== (wanted.mods.indexOf('Shift') !== -1)) return false;
    return true;
  }

  function editorHasFocus() {
    // The editor's own answer where it offers one. It keeps a field of its
    // own over the code, which is easy to mistake for anything else, so
    // reading whichever element happens to have focus would be a guess.
    if (editor && typeof editor.hasFocus === 'function') return !!editor.hasFocus();
    var active = document.activeElement;
    return !!(active && editorEl && editorEl.contains && editorEl.contains(active));
  }

  // What the reader just pressed, written the way the lists write it. A key
  // press that is not one ordinary key with at least one modifier comes back
  // as null, and is refused below rather than stored and left doing nothing.
  function spellPress(event) {
    var mods = [];
    if (event.ctrlKey === true || event.metaKey === true) mods.push('Ctrl');
    if (event.altKey === true) mods.push('Alt');
    if (event.shiftKey === true) mods.push('Shift');
    // Any base the server accepts can be the base, which includes named keys
    // such as Enter, not only a single letter, digit, or underscore. A
    // modifier held on its own is not a press. This keeps the spelling in
    // step with the shape the server accepts.
    if (!/^[A-Za-z0-9_]+$/.test(event.key)) return null;
    if (event.key === 'Ctrl' || event.key === 'Alt' || event.key === 'Shift') return null;
    if (mods.length === 0) return null;
    mods.push(event.key);
    return mods.join('+');
  }

  // The same rule the server checks, written out rather than asked for, so a
  // press it would refuse is not offered to the reader in the first place.
  function pressIsSupported(which, combo) {
    if (!combo) return false;
    if (combo === 'Escape Escape') return which === 'stop';
    var pieces = combo.split('+');
    // No modifier at all is refused: a bare letter has to keep typing that
    // letter, and Escape has to keep meaning the key that closes a box.
    if (pieces.length < 2) return false;
    // A modifier name written as the base (Ctrl+Shift) is not a press.
    var base = pieces[pieces.length - 1];
    return base !== 'Ctrl' && base !== 'Alt' && base !== 'Shift';
  }

  var RECORD_ROWS = {
    run: {
      select: runKeyEl, text: recordRunText, status: keyRunStatus,
      button: btnRecordRun, config: 'run_key'
    },
    stop: {
      select: stopKeyEl, text: recordStopText, status: keyStopStatus,
      button: btnRecordStop, config: 'stop_key'
    }
  };

  var recording = null;

  // The record button, for a reader who would rather press the keys than read
  // for them. Its own words become what the button says while it is waiting,
  // and they are what a screen reader reads too.
  function startRecording(which) {
    if (recording) stopRecording();
    var row = RECORD_ROWS[which];
    if (!row || !row.select) return;
    recording = which;
    if (row.button) {
      row.button.classList.add('is-recording');
      row.button.setAttribute('aria-label', t('keys.recording'));
    }
    if (row.text) row.text.textContent = t('keys.recording');
    if (row.status) row.status.textContent = t('keys.recording');
  }

  // Ended by the press itself, by clicking the same button again, or by the
  // dialog that offered it closing. Whichever of the three it was, the row
  // goes back to how it looked before the reader started.
  function stopRecording() {
    var which = recording;
    recording = null;
    if (!which) return null;
    var row = RECORD_ROWS[which];
    if (row.button) {
      row.button.classList.remove('is-recording');
      row.button.removeAttribute('aria-label');
    }
    if (row.text) row.text.textContent = t('keys.record');
    return row;
  }

  function optionFor(select, value) {
    var options = select.options || [];
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return options[i];
    }
    return null;
  }

  function applyPress(which, combo) {
    var row = RECORD_ROWS[which];
    var select = row.select;
    // A recorded press is not one of the offered ones, so it is added to the
    // list rather than left out of it. The list has to show what is in use,
    // or the setting looks like it never took.
    if (!optionFor(select, combo)) {
      var option = document.createElement('option');
      option.value = combo;
      option.textContent = combo;
      select.appendChild(option);
    }
    select.value = combo;
    if (row.status) row.status.textContent = t('settings.saved');
    var payload = {};
    payload[row.config] = combo;
    saveConfig(payload);
  }

  function handleRecordKey(event) {
    var which = recording;
    var row = RECORD_ROWS[which];
    var modHeld = event.ctrlKey === true || event.metaKey === true
      || event.altKey === true || event.shiftKey === true;
    // A modifier on its own is half a press. The reader has not finished, so
    // it is neither recorded nor a way out of the recording.
    if (event.key === 'Control' || event.key === 'Alt' || event.key === 'Shift'
        || event.key === 'Meta') {
      event.preventDefault();
      return;
    }
    // Escape with nothing held down means never mind. It is not offered as a
    // press to record for the same reason it is not offered bare in the list:
    // it is already the key that closes a box. Stopping it here is also what
    // keeps the dialog open while the reader changes their mind.
    if (event.key === 'Escape' && !modHeld) {
      stopRecording();
      if (row && row.status) row.status.textContent = '';
      event.preventDefault();
      return;
    }
    // Everything else is taken as the press being recorded, and kept from
    // reaching anything else on the way.
    event.preventDefault();
    event.stopPropagation();
    var combo = spellPress(event);
    stopRecording();
    if (!pressIsSupported(which, combo)) {
      if (row && row.status) row.status.textContent = t('keys.rejected');
      return;
    }
    applyPress(which, combo);
  }

  // Escape twice in quick succession stops the running program. A single
  // Escape is left alone so the dialogs still close with it, and this listens
  // on the document rather than the editor because focus may be anywhere: a
  // reader who has clicked the output to read it is not in the editor at all.
  // Running is read in the same listener, and fires only while the editor has
  // focus, which is where it has always fired.
  document.addEventListener('keydown', function (event) {
    // A recording takes the next press for itself, and nothing else fires: a
    // press that also ran the program while the reader was binding it would
    // be a surprising thing to have happen.
    if (recording) {
      handleRecordKey(event);
      return;
    }

    // Ctrl+S (or Cmd+S) saves the code to a file.
    if ((event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'S')) {
      event.preventDefault();
      event.stopPropagation();
      saveFile();
      return;
    }

    if (event.key === 'Escape' && currentStopKey() === 'Escape Escape') {
      var now = Date.now();
      if (now - lastEscape > DOUBLE_ESCAPE_MS) {
        lastEscape = now;
        return;
      }
      lastEscape = 0;
      if (stopRun()) {
        event.preventDefault();
      }
      return;
    }

    if (pressMatches(currentStopKey(), event)) {
      if (stopRun()) {
        event.preventDefault();
      }
      return;
    }

    if (pressMatches(currentRunKey(), event) && editorHasFocus()) {
      // Stopped here as well as handled here: the editor's own handler would
      // put a new line under the cursor for the one press that means "run
      // what is already there".
      event.preventDefault();
      event.stopPropagation();
      runCode();
    }
  }, true);

  // A recording belongs to the dialog that offered it. Closing the dialog
  // ends it, or the next press anywhere would be read as the one the reader
  // meant to bind with while they were doing something else entirely.
  if (settingsDialog) settingsDialog.addEventListener('close', stopRecording);

  // Choosing from the list and recording a press write the same setting, so
  // neither can show the other one's choice as something different.
  if (runKeyEl) {
    runKeyEl.addEventListener('change', function () {
      if (keyRunStatus) keyRunStatus.textContent = '';
      saveConfig({ run_key: runKeyEl.value });
    });
  }

  if (stopKeyEl) {
    stopKeyEl.addEventListener('change', function () {
      if (keyStopStatus) keyStopStatus.textContent = '';
      saveConfig({ stop_key: stopKeyEl.value });
    });
  }

  // Clicking the same button again is the way out that needs no keyboard, for
  // a reader who has started a recording and decided against it with the
  // pointer rather than Escape.
  if (btnRecordRun) {
    btnRecordRun.addEventListener('click', function () {
      if (recording === 'run') {
        stopRecording();
        if (keyRunStatus) keyRunStatus.textContent = '';
      } else {
        startRecording('run');
      }
    });
  }

  if (btnRecordStop) {
    btnRecordStop.addEventListener('click', function () {
      if (recording === 'stop') {
        stopRecording();
        if (keyStopStatus) keyStopStatus.textContent = '';
      } else {
        startRecording('stop');
      }
    });
  }

  btnClear.addEventListener('click', function () {
    outputEl.textContent = '';
    errorPanel.hidden = true;
  });

  if (errorTypeSelect) {
    errorTypeSelect.addEventListener('change', function () {
      saveConfig({ error_type: errorTypeSelect.value });
      if (!errorState.friendly && !errorState.original) return;
      var showSystem = errorTypeSelect.value === 'system';
      errorMessage.textContent = showSystem
        ? (errorState.original || errorState.friendly)
        : errorState.friendly;
      highlightErrorLine(showSystem ? null : errorState.line);
    });
  }

  var btnUndo = document.getElementById('btn-undo');
  var btnRedo = document.getElementById('btn-redo');
  var btnAutoSave = document.getElementById('btn-autosave');
  var btnSaveCloud = document.getElementById('btn-save-cloud');
  if (btnUndo) btnUndo.addEventListener('click', function () { if (editor) editor.undo(); });
  if (btnRedo) btnRedo.addEventListener('click', function () { if (editor) editor.redo(); });

  function syncAutosaveButton() {
    if (!btnAutoSave) return;
    btnAutoSave.setAttribute('aria-pressed', autosaveEnabled ? 'true' : 'false');
    btnAutoSave.classList.toggle('active', autosaveEnabled);
  }
  syncAutosaveButton();

  function saveToCloud() {
    if (!window.CURRENT_USER) {
      if (accountModal) accountModal.style.display = 'flex';
      return;
    }
    fetch('/api/user/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: AUTOSAVE_FILE, code: editor.getValue() }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.success) return;
      setAutosaveEnabled(true);
      syncAutosaveButton();
      updateLastSaved();
      recordEvent('cloud_saved');
    }).catch(function () {});
  }
  if (btnSaveCloud) btnSaveCloud.addEventListener('click', saveToCloud);
  if (btnAutoSave) btnAutoSave.addEventListener('click', function () {
    setAutosaveEnabled(!autosaveEnabled);
    syncAutosaveButton();
  });

  // Save and open. The save button had no listener at all in this branch,
  // so pressing it did nothing at all.
  if (btnSave) btnSave.addEventListener('click', saveFile);

  btnOpen.addEventListener('click', openFile);

  fileInput.addEventListener('change', function () {
    var file = fileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      editor.setValue(reader.result);
      savedSnapshot = reader.result;
      clearErrorMarkers();
      outputEl.textContent = t('output.opened');
      errorPanel.hidden = true;
    };
    reader.readAsText(file);
    fileInput.value = '';
  });

  btnReadLine.addEventListener('click', readLine);

  btnTts.addEventListener('click', function () {
    ttsEnabled = !ttsEnabled;
    btnTts.setAttribute('aria-checked', ttsEnabled ? 'true' : 'false');
    btnTts.classList.toggle('active', ttsEnabled);
    if (ttsState) ttsState.textContent = ttsEnabled ? t('speak.on') : t('speak.off');
    saveConfig({ tts_enabled: ttsEnabled });
    if (ttsEnabled) {
      speak(t('speak.enabled'));
    }
  });

  // ---------- Sound ----------
  // No sound ships with the app. playSound(name) is the one hook: drop the
  // reader's own clips into an audio folder and the hook plays them when a
  // named event fires. A missing clip stays silent, and the reader's Sound
  // setting is the only silencer overall.
  var soundClips = {};
  var soundEnabled = body.getAttribute('data-sound') === 'true';

  function loadSound(name) {
    if (Object.prototype.hasOwnProperty.call(soundClips, name)) {
      return soundClips[name];
    }
    var clip = null;
    try {
      clip = new Audio(META.audio + name + '.wav');
      clip.preload = 'auto';
    } catch (error) {
      // No Audio constructor: the app works, it just does not speak.
      clip = null;
    }
    soundClips[name] = clip;
    return clip;
  }

  function playSound(name) {
    if (!soundEnabled) return;
    var clip = loadSound(name);
    if (!clip) return;
    try {
      clip.currentTime = 0;
      var started = clip.play();
      // A browser that has not seen a click yet may refuse to start audio.
      // That is not a fault worth reporting: the next press is allowed.
      if (started && typeof started.catch === 'function') {
        started.catch(function () {});
      }
    } catch (error) {
      // Silence is an acceptable outcome for a sound effect.
    }
  }

  function paintSoundSwitch() {
    if (!soundButton) return;
    soundButton.setAttribute('aria-checked', soundEnabled ? 'true' : 'false');
    soundButton.classList.toggle('active', soundEnabled);
    if (soundState) {
      soundState.textContent = soundEnabled ? t('switch.on') : t('switch.off');
    }
  }

  function applySound(on) {
    soundEnabled = !!on;
    body.setAttribute('data-sound', soundEnabled ? 'true' : 'false');
    paintSoundSwitch();
  }

  paintSoundSwitch();

  if (soundButton) {
    soundButton.addEventListener('click', function () {
      var next = !soundEnabled;
      applySound(next);
      saveConfig({ sound_enabled: next });
      // Play the click that turned it on, so the reader hears what they
      // just chose. Turning it off stays silent, which is the point.
      if (next) playSound('press');
    });
  }

  // One listener for the whole page rather than one per button: the
  // toolbar, the dialogs and the settings panels all get the click without
  // every one of them remembering to ask for it.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (!target.closest('button, .btn')) return;
    // The Sound switch plays its own click after saving, so skip it here to
    // avoid two tones on one press.
    if (target.closest('#sound-enabled')) return;
    playSound('press');
  }, true);

  // ---------- Motion ----------
  // The CSS stops transitions and animations when the body says so. What
  // this switch has to get right is the difference between "off" and "not
  // chosen yet": until the reader picks, the operating system preference
  // decides, and the switch shows whatever the system is asking for rather
  // than sitting at a default the reader never agreed to.
  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener: null };

  function systemPrefersReducedMotion() {
    return !!(prefersReducedMotion && prefersReducedMotion.matches);
  }

  function paintMotionSwitch() {
    if (!btnReduceMotion) return;
    var on = reduceMotion;
    btnReduceMotion.setAttribute('aria-checked', on ? 'true' : 'false');
    btnReduceMotion.classList.toggle('active', on);
    if (reduceMotionState) {
      reduceMotionState.textContent = on ? t('switch.on') : t('switch.off');
    }
  }

  function applyMotion(on) {
    // 'unset' is never sent back: by this point the system preference has
    // been folded in, and the attribute is always a real answer.
    body.setAttribute('data-reduce-motion', on ? 'true' : 'false');
    reduceMotion = on;
    paintMotionSwitch();
  }

  reduceMotion = body.getAttribute('data-reduce-motion') === 'true';
  if (body.getAttribute('data-reduce-motion') === 'unset') {
    // First run, or nobody has chosen yet: follow the system without
    // writing anything to disk, so a later change to the system setting
    // still takes effect.
    reduceMotion = systemPrefersReducedMotion();
    body.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
  }
  paintMotionSwitch();

  // While nothing has been chosen, a change in the system setting should
  // take effect without a reload. Once the reader has chosen, their choice
  // stands and the system no longer gets a say here.
  var motionChosenByReader = body.getAttribute('data-reduce-motion') !== 'unset';
  if (prefersReducedMotion && prefersReducedMotion.addEventListener) {
    prefersReducedMotion.addEventListener('change', function () {
      if (!motionChosenByReader) applyMotion(systemPrefersReducedMotion());
    });
  }

  if (btnReduceMotion) {
    btnReduceMotion.addEventListener('click', function () {
      applyMotion(!reduceMotion);
      motionChosenByReader = true;
      saveConfig({ reduce_motion: reduceMotion });
    });
  }

  // ---------- Frosted panels ----------
  // A look, not a legibility aid. The switch is off until asked for, and it
  // only ever changes panels and bars - the editor and the text behind it
  // keep their solid background, so turning it on cannot cost contrast on
  // the words the reader is actually trying to read.
  // A material name is only ever one of these four, because the server
  // will not save anything else. The fallback is 'off' rather than the
  // attribute's raw value: a bad value in the DOM should leave the panels
  // solid, never leave them in some half-understood material.
  var MATERIALS = ['off', 'mica', 'frosted', 'acrylic'];
  // Same shape the server accepts (HEX_COLOR_RE in routes.py): 3- or
  // 6-digit only. Alpha forms are refused on both sides, because alpha is
  // how a colour silently becomes unreadable.
  var GLASS_HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  var glassMaterial = body.getAttribute('data-glass-material');
  if (MATERIALS.indexOf(glassMaterial) === -1) glassMaterial = 'off';
  // The reader's own choice, not the colour the panels ended up painted in.
  // The two differ whenever the choice had to be faded toward the theme's
  // panel to keep the text on it readable, and only the choice is ever saved
  // back: saving the painted colour instead would quietly rewrite their red
  // into a darker red the first time they touched anything else.
  var glassTint = (body.getAttribute('data-glass-choice') || '').trim();

  function applyGlassMaterial(name) {
    body.setAttribute('data-glass-material', name);
  }

  // The panel colour and the text colours that sit on it, both from the table
  // the server embedded, for the theme that is showing now.
  //
  // Read from the page rather than from /api/themes on purpose. That fetch may
  // still be in flight when the reader picks a colour, and falling back to the
  // placeholder background mixes the tint against a panel no reader ever sees.
  function panelInfo() {
    return PANEL_INFO[themeSelect.value] || null;
  }

  // The colour the panels are actually painted in. This is the reader's choice
  // pulled toward the theme's panel colour until that theme's own text stays
  // readable on it, so it cannot cost contrast however vivid the choice was.
  // tint.js does the arithmetic and its Python twin does the same for the first
  // paint.
  function panelColour() {
    var info = panelInfo();
    if (info && info.panel) return info.panel;
    var palette = themePalette[themeSelect.value] || themePalette;
    return palette.gutter_bg || palette.bg || '';
  }

  // The three text colours the current theme puts on a panel, which is what
  // the tint is checked against. A theme missing from the embedded table falls
  // back to no check, and tint.js then hands back the panel colour itself: the
  // reader asked for something the app cannot show is readable, so it errs
  // toward the theme rather than toward a guess. That only happens if the
  // table and the theme list have drifted apart, which
  // tests/test_panel_materials.py fails on.
  function panelTexts() {
    var info = panelInfo();
    return info && info.texts ? info.texts : null;
  }

  function applyGlassTint(hex) {
    glassTint = hex || '';
    var safe = '';
    if (glassTint && panelColour()) {
      try {
        safe = AccessibleTint.safePanelTint(
          glassTint, panelColour(), panelTexts());
      } catch (error) {
        // An unusable colour is caught by the field's own error message.
        // Here it just means the panels keep the theme colour, which is
        // the safe answer and never a blank one.
        safe = '';
      }
    }
    body.setAttribute('data-glass-tint', safe);
    // The property is removed rather than set to an empty string: the CSS
    // reads it with a fallback, and an empty --glass-tint would win the
    // cascade and leave nothing to blend with.
    if (safe) body.style.setProperty('--glass-tint', safe);
    else body.style.removeProperty('--glass-tint');
  }

  applyGlassMaterial(glassMaterial);
  applyGlassTint(glassTint);

  Array.prototype.forEach.call(
    document.querySelectorAll('input[name="glass-material"]'),
    function (radio) {
      radio.checked = radio.value === glassMaterial;
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        glassMaterial = radio.value;
        applyGlassMaterial(glassMaterial);
        saveConfig({ glass_material: glassMaterial });
      });
    }
  );

  var tintPicker = document.getElementById('glass-tint-picker');
  var tintHex = document.getElementById('glass-tint-hex');
  var tintError = document.getElementById('glass-tint-error');
  var tintReset = document.getElementById('glass-tint-reset');

  function setTintError(message) {
    if (!tintError) return;
    tintError.textContent = message || '';
    tintError.hidden = !message;
    if (tintHex) tintHex.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function commitTint(hex, save) {
    applyGlassTint(hex);
    setTintError('');
    if (save) saveConfig({ glass_tint: glassTint });
  }

  if (tintPicker) {
    tintPicker.addEventListener('input', function () {
      commitTint(tintPicker.value, false);
      if (tintHex) tintHex.value = tintPicker.value;
    });
    tintPicker.addEventListener('change', function () {
      saveConfig({ glass_tint: glassTint });
    });
  }

  // Same rule as the highlight-colour field, and for the same reason: an
  // unfinished colour is not applied and not complained about until the
  // reader leaves the field. A red box appearing after the first keystroke
  // of "#223344" would be discouraging, and they cannot have made a
  // mistake they have not finished expressing.
  function onTintInput() {
    var value = (tintHex.value || '').trim();
    if (value === '') {
      commitTint('', false);
      return;
    }
    if (!GLASS_HEX_RE.test(value)) return;
    setTintError('');
    if (tintPicker) tintPicker.value = expandHex(value);
    applyGlassTint(value);
  }

  if (tintHex) {
    tintHex.addEventListener('input', onTintInput);
    tintHex.addEventListener('change', function () {
      var value = (tintHex.value || '').trim();
      if (GLASS_HEX_RE.test(value)) {
        setTintError('');
        commitTint(value, true);
      } else if (value === '') {
        // Empty means "follow the theme", which is a real answer rather
        // than an unfinished one, so it is saved as it stands.
        setTintError('');
        commitTint('', true);
      } else {
        setTintError(t('try.error_not_hex'));
      }
    });
  }

  if (tintReset) {
    tintReset.addEventListener('click', function () {
      setTintError('');
      commitTint('', true);
      if (tintHex) tintHex.value = '';
      // The picker always needs a real colour to show, so it returns to the
      // theme's own rather than to blank. Read from the DOM, so switching
      // theme while a tint is set still lands on the right colour.
      var themeColour = tintPicker && tintPicker.getAttribute('data-theme-colour');
      if (tintPicker && themeColour) tintPicker.value = themeColour;
    });
  }

  // ---------- Language ----------
  // Changing the language re-renders the whole page rather than swapping
  // text in place. Every string in the app comes from one catalogue, so the
  // server can produce a page that is entirely in the new language --
  // including the parts that live in HTML attributes, which a client-side
  // pass would leave behind in the old language. The setting is saved
  // first so a reload in the new language cannot bounce back.
  if (languageSelect) {
    languageSelect.addEventListener('change', function () {
      var chosen = languageSelect.value;
      if (!chosen || chosen === META.locale) return;
      body.setAttribute('data-locale', chosen);
      saveConfig({ locale: chosen }).then(function () {
        window.location.reload();
      });
    });
  }

  fontSelect.addEventListener('change', function () {
    applyFont(fontSelect.value);
    body.setAttribute('data-font', fontSelect.value);
    updateFontNote();
    updateFontRemoveButton();
    updatePreview();
    saveConfig({ font: fontSelect.value });
  });

  // Ticking or unticking an area re-applies the font and saves the choice.
  // applyFont reads the boxes back, so there is one place that decides what
  // each area shows rather than one place per control.
  fontAreaBoxes().forEach(function (entry) {
    if (!entry.box) return;
    entry.box.addEventListener('change', function () {
      applyFont(fontSelect.value);
      var saved = {};
      saved[entry.area.key] = entry.box.checked;
      saveConfig(saved);
    });
  });

  // A theme change moves the panel colour under the tint, so the tint has to
  // be worked out again. Saved first so a theme change made while the
  // Settings panel is closed is not silently lost.
  themeSelect.addEventListener('change', function () {
    applyGlassTint(glassTint);
    if (tintPicker) {
      var panel = panelColour();
      if (panel) {
        tintPicker.value = panel;
        tintPicker.setAttribute('data-theme-colour', panel);
      }
    }
  });

  // ---------- Try it out panel ----------
  // Fonts taken from the computer are not guaranteed to exist on every
  // machine, so the panel says which one is in use rather than leaving
  // the reader to wonder why Arial looks like Liberation Sans.
  function updateFontNote() {
    if (!fontBundledNote || !fontSelect) return;
    var option = fontSelect.options[fontSelect.selectedIndex];
    var note = option ? option.textContent : '';
    var bundled = option && option.getAttribute('data-bundled') === 'true';
    var uploaded = option && option.getAttribute('data-uploaded') === 'true';
    fontBundledNote.textContent = uploaded
      ? t('try.uploaded_font', note)
      : (bundled ? t('try.bundled', note) : t('try.system_font', note));
    fontBundledNote.hidden = false;
  }

  function updatePreview() {
    if (!fontPreview) return;
    var palette = themePalette[themeSelect.value] || themePalette;
    var shown = contrastAdjust(palette.fg);
    var option = fontSelect.options[fontSelect.selectedIndex];
    var name = option ? option.textContent : t('try.your_font');
    var sample = sampleText && sampleText.value ? sampleText.value : ' ';

    fontPreview.style.fontFamily = fontFamilyFor(fontSelect.value);
    fontPreview.style.fontSize = fontSize.value + 'px';
    // The preview uses the editor's own background and the same resolved
    // text colour, so it cannot drift from what the editor will show.
    if (palette.bg) fontPreview.style.backgroundColor = palette.bg;
    fontPreview.style.color = shown;

    if (fontPreviewText) {
      fontPreviewText.textContent = sample;
      // The sample words carry the line highlight, so the colour the reader
      // is choosing is shown behind the words rather than only named beside
      // them. It is the same resolved colour the editor paints, so what is
      // shown here and what the code gets cannot drift apart.
      fontPreviewText.style.backgroundColor = highlightColour(palette) || '';
    }

    if (previewStatus) {
      previewStatus.textContent = t('try.status_theme', name);
    }
  }

  // ---------- Uploaded fonts ----------
  // A font the reader adds joins the list as a normal option, so the same
  // change handler applies it. The file is posted as a form, not as JSON,
  // because it is a file.
  function showStatus(element, message, isError) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('is-error', !!isError);
  }

  function showFontStatus(message, isError) {
    showStatus(fontUploadStatus, message, isError);
  }

  // Both places a font can be added post the file the same way: the Settings
  // picker and the first-run screen. One function, so an upload cannot work
  // in one place and quietly fail in the other, and so the checks the server
  // makes are described in one voice.
  function uploadFontFile(inputEl, statusEl, onSuccess) {
    var file = inputEl.files && inputEl.files[0];
    if (!file) return;
    var form = new FormData();
    form.append('font', file);
    form.append('access_code', accessCode);
    form.append('locale', META.locale);
    fetch('/api/fonts/upload', { method: 'POST', body: form })
      .then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; });
      })
      .then(function (result) {
        // Reset the input either way, so choosing the same file a second
        // time still counts as a change.
        inputEl.value = '';
        if (!result.ok) {
          showStatus(
            statusEl,
            (result.data && result.data.error) || t('font.upload_failed'),
            true);
          return;
        }
        onSuccess(result.data);
      })
      .catch(function () {
        inputEl.value = '';
        showStatus(statusEl, t('font.upload_failed'), true);
      });
  }

  // The remove button is only offered while one of the reader's own fonts
  // is chosen, so it is never a control that would remove nothing.
  function updateFontRemoveButton() {
    if (!btnRemoveFont || !fontSelect) return;
    var option = fontSelect.options[fontSelect.selectedIndex];
    btnRemoveFont.hidden = !(option && option.getAttribute('data-uploaded') === 'true');
  }

  function addFontOption(key, font) {
    if (!fontSelect) return null;
    var existing = fontSelect.querySelector(
      'option[value="' + key.replace(/"/g, '') + '"]');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var option = document.createElement('option');
    option.value = key;
    option.textContent = (font && font.name) || key;
    option.setAttribute('data-family', (font && font.family) || '');
    option.setAttribute('data-bundled', 'false');
    option.setAttribute('data-uploaded', 'true');
    option.style.fontFamily = (font && font.family) || '';
    fontSelect.appendChild(option);
    return option;
  }

  function chooseFont(key) {
    fontSelect.value = key;
    applyFont(key);
    body.setAttribute('data-font', key);
    updateFontNote();
    updateFontRemoveButton();
    updatePreview();
    saveConfig({ font: key });
  }

  if (fontUpload) {
    fontUpload.addEventListener('change', function () {
      uploadFontFile(fontUpload, fontUploadStatus, function (data) {
        addFontOption(data.key, data.font);
        chooseFont(data.key);
        showFontStatus(t('font.upload_success', data.key), false);
      });
    });
  }

  if (btnRemoveFont) {
    btnRemoveFont.addEventListener('click', function () {
      var key = fontSelect.value;
      if (!key) return;
      fetch('/api/fonts/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: key,
          access_code: accessCode,
          locale: META.locale
        })
      })
        .then(function (res) {
          return res.json().then(function (data) { return { ok: res.ok, data: data }; });
        })
        .then(function (result) {
          if (!result.ok) {
            showFontStatus(
              (result.data && result.data.error) || t('font.remove_failed'), true);
            return;
          }
          var option = fontSelect.querySelector(
            'option[value="' + key.replace(/"/g, '') + '"]');
          if (option && option.parentNode) option.parentNode.removeChild(option);
          // The server moves the config back to the default when the font
          // removed was the one in use, so follow that answer rather than
          // guess at it.
          var next = (result.data.config && result.data.config.font) || fontSelect.value;
          fontSelect.value = next;
          applyFont(next);
          body.setAttribute('data-font', next);
          updateFontNote();
          updateFontRemoveButton();
          updatePreview();
          showFontStatus(t('font.remove_success', key), false);
        })
        .catch(function () {
          showFontStatus(t('font.remove_failed'), true);
        });
    });
  }

  function expandHex(value) {
    return value.length === 7
      ? value
      : '#' + value[1] + value[1] + value[2] + value[2] + value[3] + value[3];
  }

  // ---------- Highlight colour ----------
  // The highlight is a background, so the nudge fades it toward the
  // theme's background until the theme's text clears AA on it, instead
  // of moving a text colour away from the background. The reader's hue
  // is kept either way, and the status line says when the app has
  // adjusted their choice.

  function setHighlightColor(hex, persist) {
    customHighlightColor = hex || '';
    body.setAttribute('data-highlight-color', customHighlightColor);
    applyTheme(themeSelect.value);
    updateHighlightStatus();
    // The preview shows the highlight behind the sample words, so it has to
    // follow the colour as it is typed and not only on the next font change.
    updatePreview();
    if (persist) saveConfig({ highlight_color: customHighlightColor });
  }

  function showHighlightError(message) {
    if (!highlightError) return;
    highlightError.textContent = message || '';
    highlightError.hidden = !message;
    if (highlightColorHex) {
      highlightColorHex.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
  }

  function updateHighlightStatus() {
    if (!highlightStatus) return;
    if (!customHighlightColor) {
      highlightStatus.hidden = true;
      highlightStatus.textContent = '';
      return;
    }
    var palette = themePalette[themeSelect.value] || themePalette;
    var shown = ensureHighlightReadable(
      customHighlightColor, palette.bg, palette.fg);
    var nudged = shown.toLowerCase() !== customHighlightColor.toLowerCase();
    highlightStatus.textContent = nudged
      ? t('try.status_nudged', shown)
      : '';
    highlightStatus.hidden = !nudged;
  }

  function onHighlightHexInput() {
    var value = (highlightColorHex.value || '').trim();
    if (value === '') {
      showHighlightError('');
      setHighlightColor('', false);
      return;
    }
    if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) return;
    showHighlightError('');
    if (highlightColorPicker) highlightColorPicker.value = expandHex(value);
    setHighlightColor(value, false);
  }

  if (highlightColorHex) {
    highlightColorHex.addEventListener('input', onHighlightHexInput);
    highlightColorHex.addEventListener('change', function () {
      var value = (highlightColorHex.value || '').trim();
      if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) {
        showHighlightError('');
        setHighlightColor(value, true);
      } else if (value === '') {
        showHighlightError('');
        setHighlightColor('', true);
      } else {
        showHighlightError(t('try.error_not_hex'));
      }
    });
  }

  if (highlightColorPicker) {
    highlightColorPicker.addEventListener('input', function () {
      if (highlightColorHex) highlightColorHex.value = highlightColorPicker.value;
      showHighlightError('');
      setHighlightColor(highlightColorPicker.value, false);
    });
    highlightColorPicker.addEventListener('change', function () {
      if (highlightColorHex) highlightColorHex.value = highlightColorPicker.value;
      showHighlightError('');
      setHighlightColor(highlightColorPicker.value, true);
    });
  }

  if (btnResetHighlight) {
    btnResetHighlight.addEventListener('click', function () {
      if (highlightColorHex) highlightColorHex.value = '';
      showHighlightError('');
      setHighlightColor('', true);
      if (highlightColorHex) highlightColorHex.focus();
    });
  }

  if (sampleText) {
    sampleText.addEventListener('input', updatePreview);
  }

  fontSize.addEventListener('input', function () {
    applyFontSize(parseInt(fontSize.value, 10));
  });

  fontSize.addEventListener('change', function () {
    saveConfig({ font_size: parseInt(fontSize.value, 10) });
  });

  fontWeight.addEventListener('input', function () {
    applyFontWeight(parseInt(fontWeight.value, 10));
  });

  fontWeight.addEventListener('change', function () {
    saveConfig({ font_weight: parseInt(fontWeight.value, 10) });
  });

  lineHeight.addEventListener('input', function () {
    applyLineHeight(lineHeight.value);
    paintStepperLimits();
  });

  lineHeight.addEventListener('change', function () {
    saveConfig({ line_height: parseFloat(lineHeight.value) });
  });

  letterSpacing.addEventListener('input', function () {
    applyLetterSpacing(letterSpacing.value);
    paintStepperLimits();
  });

  letterSpacing.addEventListener('change', function () {
    saveConfig({ letter_spacing: parseFloat(letterSpacing.value) });
  });

  wordSpacing.addEventListener('input', function () {
    applyWordSpacing(wordSpacing.value);
    paintStepperLimits();
  });

  wordSpacing.addEventListener('change', function () {
    saveConfig({ word_spacing: parseFloat(wordSpacing.value) });
  });

  blurIntensity.addEventListener('input', function () {
    applyBlurIntensity(parseFloat(blurIntensity.value));
  });

  blurIntensity.addEventListener('change', function () {
    saveConfig({ blur_intensity: parseFloat(blurIntensity.value) });
  });

  // Set the theme select value from the server-rendered <body data-theme>.
  // There is no JS variable named `config` in this file. Reading one here
  // throws a ReferenceError and stops the rest of this script, which is why
  // the Settings, Shell and Dictionary buttons stopped working.
  var initialTheme = body.getAttribute('data-theme') || 'high-contrast';
  themeSelect.value = initialTheme;
  applyTheme(themeSelect.value);
  body.setAttribute('data-theme', themeSelect.value);
  syncThemeBuilder();

  themeSelect.addEventListener('change', function () {
    applyTheme(themeSelect.value);
    body.setAttribute('data-theme', themeSelect.value);
    syncThemeBuilder();
    saveConfig({ theme: themeSelect.value });
  });

  // ---------- Theme builder ----------
  // The reader's own theme. Ten colours are picked; the rest of the
  // palette is derived from them (customPalette above, mirrored from
  // custom_palette in routes.py). The server is the authority on what gets
  // saved; the browser copy exists so a pick previews live.
  var themeBuilder = document.getElementById('theme-builder');
  var themeBuilderFields = ['page', 'bg', 'fg', 'selection', 'keyword', 'string', 'comment', 'number', 'function', 'error'];
  var themeCustomReset = document.getElementById('theme-custom-reset');
  var themeCustomSaved = document.getElementById('theme-custom-saved');

  function syncThemeBuilder() {
    if (!themeBuilder) return;
    themeBuilder.hidden = themeSelect.value !== 'custom';
  }

  document.querySelectorAll('.theme-quick-btn[data-theme-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-theme-mode');
      if (!mode) return;
      if (themeSelect) themeSelect.value = mode;
      applyTheme(mode);
      body.setAttribute('data-theme', mode);
      syncThemeBuilder();
      saveConfig({ theme: mode });
    });
  });

  function customFieldHex(key) {
    return document.getElementById('theme-custom-' + key);
  }

  function customFieldPicker(key) {
    return document.getElementById('theme-custom-' + key + '-picker');
  }

  function customFieldStatus(key) {
    return document.getElementById('theme-custom-' + key + '-status');
  }

  function buildCustomPalette() {
    var picks = {};
    themeBuilderFields.forEach(function (key) {
      picks[key] = customFieldHex(key).value;
    });
    return customPalette(picks);
  }

  // The contrast of a raw pick against the picked background, shown under
  // the field. The server clamps a pick that fails, so this is a preview
  // of what will happen to the colour, not a rejection of it, and it names
  // the colour that replaces the pick rather than only saying it was too
  // low: a reader who cannot see the swatch has no other way to know their
  // choice was changed.
  function paintCustomStatus(key) {
    var status = customFieldStatus(key);
    if (!status) return;
    if (TEXT_ON_BACKGROUND.indexOf(key) === -1) {
      status.hidden = true;
      return;
    }
    var bg = customFieldHex('bg').value;
    var colour = customFieldHex(key).value;
    var ratio = 0;
    try {
      ratio = AccessibleTint.contrastRatio(
        AccessibleTint.parseHex(colour), AccessibleTint.parseHex(bg));
    } catch (error) {
      status.hidden = true;
      return;
    }
    status.hidden = false;
    status.textContent = ratio >= 4.5
      ? t('theme.custom_contrast_ok')
      : t('theme.custom_contrast_fail') +
        ' ' + t('theme.custom_contrast_fixed',
                correctedTextColour(key, customFieldHex, themeBuilderFields));
  }

  // The colour the editor will actually use for this pick, taken from the
  // same derivation that paints the theme so the message cannot drift from
  // what is shown. An unparseable field is mid-typing; the caller has
  // already decided the pick fails, and customPalette throws on it, so the
  // message falls back to the pick itself rather than claiming a colour.
  function correctedTextColour(key, fieldFor, keys) {
    var picks = {};
    keys.forEach(function (name) {
      var field = fieldFor(name);
      picks[name] = field ? field.value : '';
    });
    try {
      return customPalette(picks)[key] || picks[key];
    } catch (error) {
      return picks[key];
    }
  }

  function repaintCustomTheme() {
    var palette;
    try {
      palette = buildCustomPalette();
    } catch (error) {
      return; // a field is mid-typing; the save validates it
    }
    themePalette.custom = palette;
    if (themeSelect.value === 'custom') {
      applyTheme('custom');
      applyGlassTint(glassTint);
    }
    themeBuilderFields.forEach(paintCustomStatus);
  }

  function saveCustomTheme() {
    var payload = {};
    themeBuilderFields.forEach(function (key) {
      payload['theme_custom_' + key] = customFieldHex(key).value;
    });
    return saveConfig(payload).then(function () {
      if (themeCustomSaved) {
        themeCustomSaved.hidden = false;
        themeCustomSaved.textContent = t('theme.custom_saved');
      }
    });
  }

  // The defaults are the high-contrast theme's colours, the same values
  // DEFAULT_CONFIG starts with in routes.py.
  var customDefaults = {
    page: '#0b0b0b', bg: '#0b0b0b', fg: '#ffffff',
    selection: '#4d4300', keyword: '#ff9a9a',
    string: '#93e6a8', comment: '#b4b4b4', number: '#ffd93d',
    function: '#93d4ff', error: '#ff6b6b'
  };

  if (themeBuilder) {
    themeBuilderFields.forEach(function (key) {
      var hex = customFieldHex(key);
      var picker = customFieldPicker(key);
      if (hex) {
        hex.addEventListener('input', function () {
          // Mid-typing values such as "#ff0" parse as a colour and would
          // flash the whole page as #ffff00 before the reader finishes. Only
          // a complete #rrggbb previews.
          if (!/^#[0-9a-fA-F]{6}$/.test(hex.value)) return;
          if (picker) picker.value = hex.value;
          repaintCustomTheme();
        });
      }
      if (picker) {
        picker.addEventListener('input', function () {
          hex.value = picker.value;
          repaintCustomTheme();
        });
      }
    });
    var builderSwatches = themeBuilder.querySelectorAll(
      'input[name^="theme-custom-swatch-"]');
    Array.prototype.forEach.call(builderSwatches, function (radio) {
      radio.addEventListener('change', function () {
        var key = radio.getAttribute('data-custom-key');
        var hex = customFieldHex(key);
        var picker = customFieldPicker(key);
        if (hex) hex.value = radio.value;
        if (picker) picker.value = radio.value;
        repaintCustomTheme();
        saveCustomTheme();
      });
    });
    if (themeCustomReset) {
      themeCustomReset.addEventListener('click', function () {
        themeBuilderFields.forEach(function (key) {
          customFieldHex(key).value = customDefaults[key];
          customFieldPicker(key).value = customDefaults[key];
        });
        repaintCustomTheme();
        saveCustomTheme();
      });
    }
    Array.prototype.forEach.call(
      themeBuilder.querySelectorAll('.theme-reset-one'),
      function (button) {
        button.addEventListener('click', function () {
          var key = button.getAttribute('data-key');
          customFieldHex(key).value = customDefaults[key];
          customFieldPicker(key).value = customDefaults[key];
          repaintCustomTheme();
          saveCustomTheme();
        });
      });
    // The tick beside each colour commits it. Nothing is saved by leaving a
    // field, so a reader who clicks off does not overwrite the theme with a
    // half-finished pick.
    Array.prototype.forEach.call(
      themeBuilder.querySelectorAll('.theme-confirm-one'),
      function (button) {
        button.addEventListener('click', function () {
          saveCustomTheme();
        });
      });

    var themePreset = document.getElementById('theme-preset');
    var themePresetApply = document.getElementById('theme-preset-apply');
    if (themePresetApply && themePreset) {
      themePresetApply.addEventListener('click', function () {
        var base = themePalette[themePreset.value];
        if (!base || !base.keyword) return;
        themeBuilderFields.forEach(function (key) {
          var hex = customFieldHex(key);
          var picker = customFieldPicker(key);
          var value = base[key] || base.bg || base.fg;
          if (hex) hex.value = value;
          if (picker) picker.value = value;
        });
        repaintCustomTheme();
        saveCustomTheme();
      });
    }
  }

  // ---------- Interface labels ----------
  // Words on by default. One switch drives all three controls, so the
  // Settings one, the setup one and the page-level one can never disagree.
  // ON means the labels are showing, which is the default.
  var iconOnlyButton = document.getElementById('icon-only');
  var setupIconOnlyButton = document.getElementById('setup-icon-only');
  var hideIconsButton = document.getElementById('btn-hide-icons');
  var hideIconsState = document.getElementById('hide-icons-state');

  function paintIconOnly(hiding) {
    var shown = !hiding;
    function set(button, onKey, offKey) {
      if (!button) return;
      button.setAttribute('aria-checked', shown ? 'true' : 'false');
      button.classList.toggle('active', shown);
      var state = document.getElementById(button.id + '-state');
      if (state) state.textContent = shown ? t(onKey) : t(offKey);
      if (onKey) button.setAttribute('aria-label', shown ? t(onKey) : t(offKey));
    }
    set(iconOnlyButton, 'controls.labels_on', 'controls.labels_off');
    set(setupIconOnlyButton, 'controls.labels_on', 'controls.labels_off');
    if (hideIconsButton) {
      hideIconsButton.setAttribute('aria-checked', shown ? 'true' : 'false');
      hideIconsButton.classList.toggle('active', shown);
      if (hideIconsState) hideIconsState.textContent = shown ? t('controls.labels_on') : t('controls.labels_off');
      hideIconsButton.setAttribute('aria-label', shown ? t('controls.labels_on') : t('controls.labels_off'));
    }
  }

  function toggleIconOnly() {
    var hiding = body.getAttribute('data-icon-only') === 'true';
    hiding = !hiding;
    body.setAttribute('data-icon-only', hiding ? 'true' : 'false');
    paintIconOnly(hiding);
    saveConfig({ icon_only: hiding });
  }

  paintIconOnly(body.getAttribute('data-icon-only') === 'true');

  if (iconOnlyButton) {
    iconOnlyButton.addEventListener('click', toggleIconOnly);
  }
  if (setupIconOnlyButton) {
    setupIconOnlyButton.addEventListener('click', toggleIconOnly);
  }
  if (hideIconsButton) {
    hideIconsButton.addEventListener('click', toggleIconOnly);
  }

  // ---------- Shortcut label ----------
  var showShortcutButton = document.getElementById('show-shortcut-label');
  var setupShowShortcutButton = document.getElementById('setup-show-shortcut-label');

  function paintShowShortcut(showing) {
    function set(button) {
      if (!button) return;
      button.setAttribute('aria-checked', showing ? 'true' : 'false');
      button.classList.toggle('active', showing);
      var state = document.getElementById(button.id + '-state');
      if (state) state.textContent = showing ? t('switch.on') : t('switch.off');
    }
    set(showShortcutButton);
    set(setupShowShortcutButton);
  }

  function toggleShowShortcut() {
    var showing = body.getAttribute('data-show-shortcut-label') !== 'true';
    body.setAttribute('data-show-shortcut-label', showing ? 'true' : 'false');
    paintShowShortcut(showing);
    saveConfig({ show_shortcut_label: showing });
  }

  paintShowShortcut(body.getAttribute('data-show-shortcut-label') === 'true');
  if (showShortcutButton) showShortcutButton.addEventListener('click', toggleShowShortcut);
  if (setupShowShortcutButton) setupShowShortcutButton.addEventListener('click', toggleShowShortcut);

  // ---------- Reading ruler ----------
  // A band that follows the pointer over the editor, so one line stays easy
  // to track across a wide screen. Pointer only: the caret line already
  // covers the keyboard case, and the band costs no contrast because it is
  // the same surface as that line.
  var readingRulerButton = document.getElementById('reading-ruler');
  var rulerLine = null;

  function setRulerLine(line) {
    if (line === rulerLine) return;
    if (rulerLine !== null) {
      editor.removeLineClass(rulerLine, 'background', 'cm-reading-ruler');
    }
    rulerLine = line;
    if (rulerLine !== null) {
      editor.addLineClass(rulerLine, 'background', 'cm-reading-ruler');
    }
  }

  function applyReadingRuler(on) {
    body.setAttribute('data-reading-ruler', on ? 'true' : 'false');
    if (readingRulerButton) {
      readingRulerButton.setAttribute('aria-checked', on ? 'true' : 'false');
      readingRulerButton.classList.toggle('active', on);
      var rulerState = document.getElementById('reading-ruler-state');
      if (rulerState) rulerState.textContent = on ? t('switch.on') : t('switch.off');
    }
    if (!on) setRulerLine(null);
  }

  applyReadingRuler(body.getAttribute('data-reading-ruler') === 'true');

  if (readingRulerButton) {
    readingRulerButton.addEventListener('click', function () {
      var next = body.getAttribute('data-reading-ruler') !== 'true';
      applyReadingRuler(next);
      saveConfig({ reading_ruler: next });
    });
  }

  (function trackReadingRuler() {
    // The harness stubs CodeMirror without its DOM methods; a real editor
    // always has them.
    if (typeof editor.getWrapperElement !== 'function') return;
    var wrapper = editor.getWrapperElement();
    var queued = false;
    var pointer = null;
    wrapper.addEventListener('mousemove', function (event) {
      if (body.getAttribute('data-reading-ruler') !== 'true') return;
      pointer = event;
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        if (!pointer) return;
        var pos = editor.coordsChar(
          { left: pointer.clientX, top: pointer.clientY }, 'window');
        setRulerLine(pos.line);
      });
    });
    wrapper.addEventListener('mouseleave', function () {
      setRulerLine(null);
    });
  })();

  // ---------- Background gradient ----------
  // A very subtle pull of the background toward the foreground colour, so
  // the page is not a flat slab. It is off by default for readers who find
  // any movement of tone distracting, and it never touches text.
  var themeGradient = document.getElementById('theme-gradient');
  var themeGradientState = document.getElementById('theme-gradient-state');

  function applyThemeGradient(on) {
    body.classList.add('no-transition');
    body.setAttribute('data-gradient', on ? 'on' : 'off');
    if (themeGradientState) themeGradientState.textContent = on
      ? t('switch.on') : t('switch.off');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { body.classList.remove('no-transition'); });
    });
  }

  if (themeGradient) {
    themeGradient.addEventListener('click', function () {
      var on = themeGradient.getAttribute('aria-checked') !== 'true';
      themeGradient.setAttribute('aria-checked', on ? 'true' : 'false');
      themeGradient.classList.toggle('active', on);
      applyThemeGradient(on);
      saveConfig({ theme_gradient: on });
    });
  }

  contrastSelect.addEventListener('change', function () {
    applyContrast(contrastSelect.value);
    saveConfig({ contrast: contrastSelect.value });
  });

  focusMode.addEventListener('change', function () {
    applyFocusMode(focusMode.value);
    syncBlurField();
    saveConfig({ focus_mode: focusMode.value });
  });

  // The editor strip's own copy of the same controls. Same handlers, same
  // saved values, so either way of turning the fades on or off lands.
  if (paneFadeMode) {
    paneFadeMode.addEventListener('change', function () {
      applyFocusMode(paneFadeMode.value);
      syncBlurField();
      saveConfig({ focus_mode: paneFadeMode.value });
    });
  }

  [blurType, paneBlurType].forEach(function (select) {
    if (!select) return;
    select.addEventListener('change', function () {
      applyBlurType(select.value, select);
      saveConfig({ blur_type: select.value });
    });
  });

  // The fade controls sit in a left drawer when fade-all is on. It opens by
  // default; the X closes it and the edge tab brings it back, so the editor
  // never has controls sitting on top of its centre.
  var focusDrawerTab = document.getElementById('focus-drawer-tab');
  var focusDrawerClose = document.getElementById('focus-drawer-close');
  var btnExitFocus = document.getElementById('btn-exit-focus');
  function syncFocusChrome() {
    var mode = body.getAttribute('data-focus-mode') || 'off';
    if (btnExitFocus) btnExitFocus.hidden = mode === 'off';
  }
  function setFocusDrawer(open, moveFocus) {
    document.body.setAttribute('data-focus-drawer', open ? 'open' : 'closed');
    if (focusDrawerTab) focusDrawerTab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (moveFocus && open && focusDrawerClose) focusDrawerClose.focus();
    if (moveFocus && !open && focusDrawerTab) focusDrawerTab.focus();
  }
  // The drawer starts closed; the tab on the left is the way in at any time.
  setFocusDrawer(false, false);
  syncFocusChrome();
  if (focusDrawerClose) {
    focusDrawerClose.addEventListener('click', function () { setFocusDrawer(false, true); });
  }
  if (focusDrawerTab) {
    focusDrawerTab.addEventListener('click', function (e) {
      e.stopPropagation();
      setFocusDrawer(true, true);
    });
  }
  // A click outside the drawer closes it, the way a popover does. The tab and
  // the drawer stop the event so their own controls do not close it.
  document.addEventListener('click', function (e) {
    if (body.getAttribute('data-focus-drawer') !== 'open') return;
    if (e.target.closest && e.target.closest('#pane-fade, #focus-drawer-tab')) return;
    setFocusDrawer(false, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.getAttribute('data-focus-drawer') === 'open') {
      setFocusDrawer(false, true);
    }
  });
  if (btnExitFocus) btnExitFocus.addEventListener('click', function () {
    applyFocusMode('off');
    saveConfig({ focus_mode: 'off' });
    syncFocusChrome();
    setFocusDrawer(false, false);
    if (btnSettings) btnSettings.focus();
  });
  if (paneEditorBlur) {
    paneEditorBlur.addEventListener('input', function () {
      applyBlurIntensity(parseFloat(paneEditorBlur.value), paneEditorBlur);
    });
    paneEditorBlur.addEventListener('change', function () {
      applyBlurIntensity(parseFloat(paneEditorBlur.value), paneEditorBlur);
      saveConfig({ blur_intensity: parseFloat(paneEditorBlur.value) });
    });
  }
  [['output'], ['shell'], ['settings']].forEach(function (pair) {
    var key = pair[0];
    var element = document.getElementById('fade-' + key);
    if (!element) return;
    element.addEventListener('input', function () {
      applyPaneFade(key, parseFloat(element.value), element);
    });
    element.addEventListener('change', function () {
      applyPaneFade(key, parseFloat(element.value), element);
      var patch = {};
      patch['fade_' + key] = parseFloat(element.value);
      saveConfig(patch);
    });
  });

  // Unticking hides the numbers, and ticking them again puts them back at
  // whichever mode hid them. Both go through applyFocusMode, so the Settings
  // dropdown and the strip above the code are never describing two different
  // editors.
  if (lineNumbersToggle) {
    lineNumbersToggle.addEventListener('change', function () {
      var next = lineNumbersToggle.checked ? lastVisibleFocusMode : 'gutter';
      applyFocusMode(next);
      saveConfig({ focus_mode: next });
    });
  }

  ttsVoice.addEventListener('change', function () {
    speechVoiceName = ttsVoice.value;
    saveConfig({ tts_voice: speechVoiceName });
  });

  ttsRate.addEventListener('input', function () {
    speechRate = parseFloat(ttsRate.value);
    ttsRateLabel.textContent = speechRate.toFixed(1) + 'x';
  });
  ttsRate.addEventListener('change', function () {
    saveConfig({ tts_rate: speechRate });
  });

  // ---------- Hover and click settings ----------
  // The delay is shown in whichever unit the reader can picture: 600 means
  // nothing, 1500 means something. Asking someone to translate 1200 into
  // "is that a long pause" is the kind of small arithmetic that gets in
  // the way of the thing being read.
  function paintHoverDelay(ms) {
    if (!ttsHoverDelayLabel) return;
    if (ms >= 1000) {
      ttsHoverDelayLabel.textContent = (ms / 1000).toFixed(1) + 's';
    } else {
      ttsHoverDelayLabel.textContent = ms + 'ms';
    }
  }

  function paintClickSwitch() {
    if (!ttsClickEl) return;
    ttsClickEl.setAttribute('aria-checked', ttsClickToSpeak ? 'true' : 'false');
    ttsClickEl.classList.toggle('active', ttsClickToSpeak);
    if (ttsClickState) {
      ttsClickState.textContent = ttsClickToSpeak ? t('speak.on') : t('speak.off');
    }
  }

  if (ttsHoverScopeEl) {
    ttsHoverScopeEl.addEventListener('change', function () {
      ttsHoverScopeValue = ttsHoverScopeEl.value;
      // Anything already waiting would now be speaking the wrong amount of
      // the page, so it is dropped rather than left to arrive late.
      clearHover();
      saveConfig({ tts_hover_scope: ttsHoverScopeValue });
    });
  }

  // Each pane tick saves on its own, and drops whatever was waiting for the
  // same reason the scope change does: a phrase queued under the old
  // setting is no longer what the reader asked to hear.
  [
    [ttsHoverCodeEl, 'code'],
    [ttsHoverOutputEl, 'output'],
    [ttsHoverShellEl, 'shell'],
  ].forEach(function (pair) {
    var el = pair[0];
    var name = pair[1];
    if (!el) return;
    el.addEventListener('change', function () {
      var on = !!el.checked;
      if (name === 'code') ttsHoverCode = on;
      else if (name === 'output') ttsHoverOutput = on;
      else ttsHoverShell = on;
      clearHover();
      saveConfig({ tts_hover_code: ttsHoverCode,
                   tts_hover_output: ttsHoverOutput,
                   tts_hover_shell: ttsHoverShell });
    });
  });

  if (ttsHoverDelay) {
    ttsHoverDelay.addEventListener('input', function () {
      ttsHoverDelayMs = parseFloat(ttsHoverDelay.value);
      paintHoverDelay(ttsHoverDelayMs);
    });
    ttsHoverDelay.addEventListener('change', function () {
      saveConfig({ tts_hover_delay: ttsHoverDelayMs });
    });
  }

  if (ttsVoiceGenderEl) {
    ttsVoiceGenderEl.addEventListener('change', function () {
      ttsVoiceGenderValue = ttsVoiceGenderEl.value;
      // The list is in the order the app would choose from, so it has to be
      // rebuilt here too. Otherwise the picker still shows the old
      // preference's order, and the voice actually being used is nowhere
      // near the top of it.
      loadVoices();
      saveConfig({ tts_voice_gender: ttsVoiceGenderValue });
    });
  }

  if (ttsClickEl) {
    ttsClickEl.addEventListener('click', function () {
      ttsClickToSpeak = !ttsClickToSpeak;
      paintClickSwitch();
      saveConfig({ tts_click_to_speak: ttsClickToSpeak });
    });
  }


  // ---------- Updates ----------
  // Two things live here and they are deliberately not the same thing: the
  // switch turns the once-a-day background check off, and the button asks
  // right now. A reader who has switched the check off can still ask, and a
  // reader who asks always gets an answer.
  var autoUpdateOn = false;
  var updateApplicable = false;
  var updateBusy = false;

  function say(text, isError) {
    if (!updateStatus) return;
    updateStatus.textContent = text || '';
    updateStatus.classList.toggle('is-error', !!isError);
  }

  // The download row is only offered when there is something to download.
  // Showing an empty button that quietly does nothing is worse than showing
  // nothing at all.
  function showInstallRow(show) {
    if (updateInstallRow) updateInstallRow.hidden = !show;
  }

  // The "Install and restart" row, shown only once a build is on disk and
  // checked. Pressing it is what closes the app, so it never appears
  // speculatively and it is hidden again when a new check starts.
  function showRestartRow(show) {
    if (updateRestartRow) updateRestartRow.hidden = !show;
  }

  // The main-window line. It says the same thing the settings status says,
  // for a reader who has not opened Settings: there is a newer version,
  // and pressing this opens the screen where the download is.
  function showUpdateNotice(show) {
    if (updateNotice) updateNotice.hidden = !show;
  }

  function setUpdateControlsDisabled(disabled) {
    if (btnCheckUpdate) btnCheckUpdate.disabled = disabled;
    if (btnInstallUpdate) btnInstallUpdate.disabled = disabled;
    if (btnRestartUpdate) btnRestartUpdate.disabled = disabled;
  }

  function paintAutoUpdateSwitch() {
    if (!autoUpdateEl) return;
    autoUpdateEl.setAttribute('aria-checked', autoUpdateOn ? 'true' : 'false');
    autoUpdateEl.classList.toggle('active', autoUpdateOn);
    if (autoUpdateState) {
      autoUpdateState.textContent = autoUpdateOn ? t('speak.on') : t('speak.off');
    }
  }

  // A check the reader did not ask for is quiet unless it found something.
  // The one exception is the website, which cannot update itself at all, and
  // that is said once so the switch is not a control that does nothing.
  function reportCheck(result) {
    if (!result || result.success === false) return;
    // A new answer retires both rows: whatever was on disk before, this
    // check is the current word on it. The download row comes back below
    // if there is still something to download.
    showRestartRow(false);
    if (!result.applicable) {
      showInstallRow(false);
      showUpdateNotice(false);
      say(t('update.status_not_applicable'));
      return;
    }
    if (result.update_available) {
      showInstallRow(true);
      showUpdateNotice(true);
      say(t('update.status_available', result.latest || ''), false);
      return;
    }
    showInstallRow(false);
    showUpdateNotice(false);
    if (result.error === 'checked_recently') return;
    if (result.error) {
      // The server sends a sentence already in the reader's language.
      say(result.error_text || t('update.error_unknown'), true);
      return;
    }
    say(result.manual === false && !autoUpdateOn
      ? t('update.status_off')
      : t('update.status_current', result.current || ''));
  }

  function checkForUpdates(manual) {
    if (updateBusy) return Promise.resolve(null);
    updateBusy = true;
    if (btnCheckUpdate) btnCheckUpdate.disabled = true;
    if (manual) say(t('update.status_checking'));
    return fetch('/api/update/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ force: !!manual, access_code: accessCode, locale: META.locale })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          data.manual = !!manual;
          return data;
        });
      })
      .then(function (data) {
        reportCheck(data);
        return data;
      })
      .catch(function () {
        say(t('update.error_network'), true);
        return null;
      })
      .then(function (data) {
        updateBusy = false;
        setUpdateControlsDisabled(false);
        return data;
      });
  }

  // Downloads the new build and checks it. Nothing is replaced here, and
  // nothing is closed: the download is checked, the app carries on, and the
  // swap happens the next time the reader closes the app themselves.
  //
  // The request is not sent until they ask, so nothing changes on their disk
  // without them choosing to. The one thing that does change without asking
  // is the check, which is the part the switch in Settings controls.
  function installUpdate() {
    if (updateBusy) return Promise.resolve(null);
    updateBusy = true;
    setUpdateControlsDisabled(true);
    say(t('update.status_downloading'));
    return fetch('/api/update/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_code: accessCode, locale: META.locale })
    })
      .then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; });
      })
      .then(function (answer) {
        if (!answer.ok || answer.data.success === false) {
          // The server sends a sentence already in the reader's language.
          // The access-code refusal arrives under a different name, because
          // it is not an updater error at all.
          say(answer.data.error_text || answer.data.error || t('update.error_unknown'), true);
          return null;
        }
        // The row has done its job. Leaving it up would ask again for a
        // build that is already downloaded and waiting. The restart row
        // takes its place: the build is on disk now, and installing it is
        // a separate, explicit press.
        showInstallRow(false);
        showRestartRow(true);
        say(t('update.status_ready', answer.data.version || ''));
        return answer.data;
      })
      .catch(function () {
        say(t('update.error_network'), true);
        return null;
      })
      .then(function (data) {
        updateBusy = false;
        setUpdateControlsDisabled(false);
        return data;
      });
  }

  // The button that closes the app for the reader. The server starts the
  // installer, answers, and then leaves on its own - so nothing here
  // closes the window. A refusal (Windows' permission question being
  // declined, say) comes back with the app still running and is said out
  // loud, because the reader pressed a button and deserves to know it did
  // not happen.
  function applyUpdate() {
    if (updateBusy) return Promise.resolve(null);
    updateBusy = true;
    setUpdateControlsDisabled(true);
    say(t('update.status_applying'));
    return fetch('/api/update/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_code: accessCode, locale: META.locale })
    })
      .then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, data: data }; });
      })
      .then(function (answer) {
        if (!answer.ok || answer.data.success === false) {
          // The server sends a sentence already in the reader's language.
          say(answer.data.error_text || answer.data.error || t('update.error_unknown'), true);
          return null;
        }
        // On success the server is already on its way out; the sentence
        // above it stays on screen until it goes.
        return answer.data;
      })
      .catch(function () {
        say(t('update.error_network'), true);
        return null;
      })
      .then(function (data) {
        updateBusy = false;
        setUpdateControlsDisabled(false);
        return data;
      });
  }

  function startUpdateSection() {
    if (!autoUpdateEl) return;
    autoUpdateOn = autoUpdateEl.getAttribute('aria-checked') === 'true';
    paintAutoUpdateSwitch();
    showInstallRow(false);
    showRestartRow(false);

    fetch('/api/version')
      .then(function (res) { return res.json(); })
      .then(function (info) {
        updateApplicable = !!info.applicable;
        if (updateVersion) {
          updateVersion.textContent = t('update.version_line', info.version || '');
        }
        if (!updateApplicable) {
          // Nothing here can change a file on the reader's computer, so the
          // switch and buttons would be controls that do nothing. Say so
          // instead of leaving them looking live.
          if (autoUpdateEl) autoUpdateEl.disabled = true;
          if (btnCheckUpdate) btnCheckUpdate.disabled = true;
          showInstallRow(false);
          say(t('update.status_not_applicable'));
          return;
        }
        if (autoUpdateOn) checkForUpdates(false);
      })
      .catch(function () {
        if (updateVersion) updateVersion.textContent = '';
      });
  }

  if (autoUpdateEl) {
    autoUpdateEl.addEventListener('click', function () {
      autoUpdateOn = !autoUpdateOn;
      paintAutoUpdateSwitch();
      say('');
      saveConfig({ auto_update: autoUpdateOn });
      // Turning it on is a request to start looking, not just to remember a
      // preference for tomorrow. Turning it off stops asking, and says so.
      if (autoUpdateOn) {
        checkForUpdates(false);
      } else {
        say(t('update.status_off'));
      }
    });
  }

  if (updateChannelEl) {
    updateChannelEl.addEventListener('change', function () {
      // The server reads the channel out of the saved config, so the check
      // has to wait for the save or it asks about the channel the reader
      // just left. Forcing it also matters: without force, the once-a-day
      // guard answers "checked recently" and the change looks like it did
      // nothing.
      saveConfig({ update_channel: updateChannelEl.value }).then(function (result) {
        // If the save did not land, the server is still on the old channel.
        // Asking anyway would replace the answer on screen with one about a
        // channel the reader has just left, which is the one mistake here
        // that gives no sign of being wrong. saveConfig has already said the
        // setting was not kept, so leave the old answer standing.
        if (!result || !result.ok) return;
        if (autoUpdateOn) {
          checkForUpdates(true);
        } else {
          // No automatic checking, so no request to make. The status is
          // cleared because whatever it says is about the old channel.
          say('');
        }
      });
    });
  }

  // ---------- Updates ----------
  if (btnCheckUpdate) {
    btnCheckUpdate.addEventListener('click', function () {
      checkForUpdates(true);
    });
  }

  if (btnInstallUpdate) {
    btnInstallUpdate.addEventListener('click', function () {
      // Asked before the download starts, not after it finishes: the
      // install that follows will close the app, and "save your work" is
      // news that has to arrive while Cancel is still an option. The
      // download itself changes nothing, which is what the confirm button
      // says by carrying the download label.
      if (saveWarnDialog && typeof saveWarnDialog.showModal === 'function') {
        saveWarnDialog.showModal();
        // The way back takes focus first, as the quit question does.
        if (btnSaveWarnCancel) btnSaveWarnCancel.focus();
        return;
      }
      installUpdate();
    });
  }

  if (btnSaveWarnCancel) {
    btnSaveWarnCancel.addEventListener('click', function (event) {
      if (event && event.preventDefault) event.preventDefault();
      if (saveWarnDialog) saveWarnDialog.close();
    });
  }

  if (btnSaveWarnConfirm) {
    btnSaveWarnConfirm.addEventListener('click', function (event) {
      if (event && event.preventDefault) event.preventDefault();
      if (saveWarnDialog) saveWarnDialog.close();
      installUpdate();
    });
  }

  if (btnRestartUpdate) {
    btnRestartUpdate.addEventListener('click', function () {
      applyUpdate();
    });
  }

  // The line in the main window. Pressing it opens Settings at the updates
  // group, so the press lands on the controls the line is about rather
  // than at the top of the dialog for the reader to hunt from there.
  if (updateNotice) {
    updateNotice.addEventListener('click', function () {
      openSettings();
      if (autoUpdateEl) autoUpdateEl.focus();
    });
  }

  startUpdateSection();



  btnTestVoice.addEventListener('click', function () {
    speak(t('speak.demo'));
  });

  btnSettings.addEventListener('click', openSettings);

  if (btnCredits) {
    btnCredits.addEventListener('click', openCredits);
  }

  if (btnCreditsClose) {
    btnCreditsClose.addEventListener('click', function () {
      closeCredits();
    });
  }

  if (creditsDialog) {
    creditsDialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeCredits();
    });
  }

  settingsDialog.addEventListener('cancel', function (event) {
    // Escape was pressed. Let the dialog close itself, then put focus
    // back on the button that opened it.
    event.preventDefault();
    closeSettings();
  });

  if (btnSettingsClose) {
    btnSettingsClose.addEventListener('click', function (event) {
      event.preventDefault();
      closeSettings();
    });
  }

  // ---------- The Python dictionary ----------
  if (btnGlossary) {
    btnGlossary.addEventListener('click', openGlossary);
  }

  if (btnGlossaryClose) {
    btnGlossaryClose.addEventListener('click', function (event) {
      event.preventDefault();
      closeGlossary();
    });
  }

  if (glossaryDialog) {
    glossaryDialog.addEventListener('cancel', function (event) {
      // Escape was pressed. Let the dialog close itself, then put focus back
      // on the button that opened it, as the settings dialog does.
      event.preventDefault();
      closeGlossary();
    });
  }

  if (glossarySearch) {
    glossarySearch.addEventListener('input', filterGlossary);
  }

  // ---------- Resizable panes ----------
  // The workspace is a split view: the editor on the left, the output on
  // the right, and the shell below the output when it is open. The dividers
  // are separators, so a reader who cannot use a mouse can still resize
  // with the arrow keys, and a screen reader hears the current size as a
  // percentage.
  //
  // The sizes live in CSS variables on the two containers, and a drag only
  // rewrites the numbers. The layout itself stays in the stylesheet, where
  // a narrow screen can fall back to stacked panes without this script
  // having to know about it.
  var workspaceEl = document.getElementById('workspace');
  var rightColumn = document.getElementById('right-column');
  var dividerMain = document.getElementById('divider-main');
  var dividerShell = document.getElementById('divider-shell');
  var LAYOUT_KEY = 'jojo_code_layout';
  var MIN_PCT = 20;
  var MAX_PCT = 80;
  var editorWidthPct = 50;
  var editorHeightPct = 50;
  // The shell opens at half the right column: output on top, shell below,
  // the two sharing the height evenly until the reader drags the divider.
  var shellHeightPct = 50;

  function isStacked() {
    return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  }

  function clampPct(value) {
    return Math.min(MAX_PCT, Math.max(MIN_PCT, value));
  }

  function applyLayout() {
    if (workspaceEl) workspaceEl.style.setProperty('--editor-width', editorWidthPct + '%');
    if (workspaceEl) workspaceEl.style.setProperty('--editor-height', editorHeightPct + '%');
    if (rightColumn) rightColumn.style.setProperty('--shell-height', shellHeightPct + '%');
    if (dividerMain) dividerMain.setAttribute('aria-valuenow', String(isStacked() ? editorHeightPct : editorWidthPct));
    if (dividerShell) dividerShell.setAttribute('aria-valuenow', String(shellHeightPct));
  }

  // The layout is the reader's own: where they put a divider is where it
  // stays, on this browser. A corrupt value is ignored and the defaults
  // stand, the same way a hand-edited config file is.
  try {
    var savedLayout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}');
    if (typeof savedLayout.editorWidth === 'number') editorWidthPct = clampPct(savedLayout.editorWidth);
    if (typeof savedLayout.shellHeight === 'number') shellHeightPct = clampPct(savedLayout.shellHeight);
  } catch (e) { /* defaults stand */ }
  applyLayout();

  function saveLayout() {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify({
        editorWidth: editorWidthPct,
        shellHeight: shellHeightPct
      }));
    } catch (e) { /* a full or blocked store is not worth a dialog */ }
  }

  function startPaneDrag(e, axis) {
    // Only the primary button drags. A right-click must not start a resize.
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    var divider = axis === 'vertical' ? dividerMain : dividerShell;
    if (!divider) return;
    if (divider.setPointerCapture) {
      try { divider.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
    }
    var startX = e.clientX;
    var startY = e.clientY;
    var startWidth = editorWidthPct;
    var startHeight = shellHeightPct;
    var moved = false;

    function onMove(ev) {
      if (axis === 'vertical') {
        if (isStacked()) {
          var height = workspaceEl && workspaceEl.getBoundingClientRect ?
            workspaceEl.getBoundingClientRect().height : 0;
          if (height > 0) {
            editorHeightPct = clampPct(startHeight + ((ev.clientY - startY) / height) * 100);
            moved = true;
          }
        } else {
          var width = workspaceEl && workspaceEl.getBoundingClientRect ?
            workspaceEl.getBoundingClientRect().width : 0;
          if (width > 0) {
            editorWidthPct = clampPct(startWidth + ((ev.clientX - startX) / width) * 100);
            moved = true;
          }
        }
      } else {
        var height = rightColumn && rightColumn.getBoundingClientRect ?
          rightColumn.getBoundingClientRect().height : 0;
        if (height > 0) {
          // The divider is the shell's top edge, so dragging it down makes
          // the shell shorter. The delta is subtracted for that reason.
          shellHeightPct = clampPct(startHeight - ((ev.clientY - startY) / height) * 100);
          moved = true;
        }
      }
      applyLayout();
    }

    function onUp() {
      divider.removeEventListener('pointermove', onMove);
      divider.removeEventListener('pointerup', onUp);
      divider.removeEventListener('pointercancel', onUp);
      if (moved) {
        saveLayout();
        // CodeMirror lays out to the size it was given. After a drag it has
        // to be told the editor pane changed, or the text keeps the old
        // width until the next window resize.
        if (typeof editor.refresh === 'function') editor.refresh();
      }
    }

    divider.addEventListener('pointermove', onMove);
    divider.addEventListener('pointerup', onUp);
    divider.addEventListener('pointercancel', onUp);
  }

  function nudgePane(axis, delta) {
    if (axis === 'vertical') {
      editorWidthPct = clampPct(editorWidthPct + delta);
    } else {
      shellHeightPct = clampPct(shellHeightPct + delta);
    }
    applyLayout();
    saveLayout();
    if (typeof editor.refresh === 'function') editor.refresh();
  }

  if (dividerMain) {
    dividerMain.addEventListener('pointerdown', function (e) { startPaneDrag(e, 'vertical'); });
    dividerMain.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 5;
      if (e.key === 'ArrowLeft') { e.preventDefault(); nudgePane('vertical', -step); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nudgePane('vertical', step); }
      else if (e.key === 'Home') { e.preventDefault(); nudgePane('vertical', -100); }
      else if (e.key === 'End') { e.preventDefault(); nudgePane('vertical', 100); }
    });
  }
  if (dividerShell) {
    dividerShell.addEventListener('pointerdown', function (e) { startPaneDrag(e, 'horizontal'); });
    dividerShell.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 5;
      // The divider is the shell's top edge: ArrowUp moves it up and makes
      // the shell taller, ArrowDown moves it down and makes it shorter.
      if (e.key === 'ArrowUp') { e.preventDefault(); nudgePane('horizontal', step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); nudgePane('horizontal', -step); }
      else if (e.key === 'Home') { e.preventDefault(); nudgePane('horizontal', -100); }
      else if (e.key === 'End') { e.preventDefault(); nudgePane('horizontal', 100); }
    });
  }

  // The Python shell.
  //
  // Deliberately not the runner above. The runner is for handing in a file
  // and getting its output; this is for trying things and keeping what you
  // tried. Everything you define here is still here in your next command,
  // which is the whole difference.
  //
  // The session id comes back from the server and rides along with every
  // command. That is not ceremony: on the hosted copy it is the only thing
  // keeping one reader's variables out of another reader's shell.
  var shellPane = document.getElementById('shell-pane');
  var btnShell = document.getElementById('btn-shell');
  var shellForm = document.getElementById('shell-form');
  var shellInput = document.getElementById('shell-input');
  var shellOutput = document.getElementById('shell-output');
  var shellStatus = document.getElementById('shell-status');
  var btnShellClear = document.getElementById('shell-clear');
  var btnShellClose = document.getElementById('shell-close');
  var shellSession = null;
  var shellBusy = false;

  // Hidden admin entry: three taps on the dot between the footer links.
  (function () {
    var trigger = document.getElementById('admin-dot');
    if (!trigger) return;
    var taps = 0, timer = null;
    trigger.addEventListener('click', function () {
      taps += 1;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { taps = 0; }, 1200);
      if (taps >= 3) {
        taps = 0;
        window.location.href = '/admin';
      }
    });
  })();
  // The prompt in front of every line, in the box and in the transcript.
  // It is not translated: a prompt is punctuation, and a reader who knows
  // Python already knows it. The stylesheet draws the same three marks in
  // front of the line the reader is typing on.
  var SHELL_PROMPT = '>>>';

  function shellPost(url, code) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session: shellSession,
        access_code: accessCode,
        locale: META.locale,
        code: code || ''
      })
    }).then(function (res) { return res.json(); });
  }

  // Appended, never replaced. The point of a shell is being able to look
  // back at what you did three lines ago.
  // The ay easter egg: one command starts a chant that keeps printing and
  // playing until the reader types "stop ay" or stops the shell. It is a
  // joke, so it never touches the saved code or the file store.
  var ayTimer = null;
  var ayAudio = null;
  function stopAy() {
    if (ayTimer) { clearInterval(ayTimer); ayTimer = null; }
    if (ayAudio) { ayAudio.pause(); ayAudio.currentTime = 0; ayAudio = null; }
  }
  function startAy() {
    stopAy();
    shellSay('# ay ay ay ay #');
    ayTimer = setInterval(function () { shellSay('# ay ay ay ay #'); }, 450);
    try {
      var src = (META.sfx || '/static/sfx/') + 'ay.wav';
      ayAudio = new Audio(src);
      ayAudio.loop = true;
      ayAudio.play().catch(function () {});
    } catch (e) { /* a blocked sound never blocks the words */ }
  }

  // Shell-only clips live in sfx/, beside ay.wav. Separate from playSound:
  // that one loads audio/ and "success" is already the normal run sound.
  function playShellSfx(file) {
    if (!soundEnabled) return;
    try {
      var clip = new Audio((META.sfx || '/static/sfx/') + file);
      clip.play().catch(function () {});
    } catch (e) { /* a blocked sound never blocks the shell */ }
  }

  function shellSay(text, isError) {
    if (text) {
      shellOutput.textContent += text + '\n';
      shellOutput.scrollTop = shellOutput.scrollHeight;
      if (ttsEnabled) speak(text, isError);
    }
  }

  function shellFail(data) {
    if (data.code_required) {
      // The same gate as the runner, so a hosted reader is asked once and
      // then answers the same way for both.
      promptForAccessCode();
      return true;
    }
    return false;
  }

  function shellOpen() {
    if (!shellPane || !shellPane.hidden) return;
    shellPane.hidden = false;
    // The divider between the output and the shell comes with it. A line
    // with nothing on the other side of it would just be a line.
    if (dividerShell) dividerShell.hidden = false;
    if (btnShell) btnShell.setAttribute('aria-expanded', 'true');
    if (shellInput) shellInput.focus();
    if (shellSession) return;
    shellPost('/api/shell/start')
      .then(function (data) {
        if (shellFail(data)) return;
        if (data.error || !data.session) {
          if (shellStatus) shellStatus.textContent = data.error || '';
          return;
        }
        shellSession = data.session;
        if (shellStatus) shellStatus.textContent = t('shell.status_waiting');
      })
      .catch(function () {
        if (shellStatus) shellStatus.textContent = t('shell.closed');
      });
  }

  function shellClose() {
    if (!shellPane || shellPane.hidden) return;
    shellPane.hidden = true;
    if (dividerShell) dividerShell.hidden = true;
    if (btnShell) btnShell.setAttribute('aria-expanded', 'false');
    // Closing hands the process back rather than leaving it running for
    // nobody. The id is forgotten, so reopening starts a clean shell. The
    // stop has to go out before the id is forgotten: shellPost reads the
    // variable, so clearing it first sent "session: null" and the server
    // kept the process for nobody.
    if (shellSession) {
      shellPost('/api/shell/stop', '').catch(function () {});
      shellSession = null;
    }
    if (btnShell) btnShell.focus();
  }

  function shellRun() {
    if (shellBusy || !shellInput) return;
    if (!shellSession) {
      shellPost('/api/shell/start')
        .then(function (data) {
          if (data.code_required) {
            if (promptForAccessCode()) {
              shellRun();
            } else {
              shellSay(data.error || t('shell.no_session'), true);
            }
            return;
          }
          if (shellFail(data)) return;
          if (!data.session) {
            shellSay(data.error || t('shell.no_session'), true);
            return;
          }
          shellSession = data.session;
          if (shellStatus) shellStatus.textContent = t('shell.status_waiting');
          shellRun();
        })
        .catch(function () {
          shellSay(t('shell.closed'), true);
        });
      return;
    }
    var code = shellInput.value;
    if (!code.trim()) return;
    // The line is echoed with its prompt the way a terminal echoes it, so
    // the transcript is a record of the session and not only of its output.
    // The box is emptied straight away: what was typed now belongs to the
    // transcript, and the reader is already on a fresh line.
    shellSay(SHELL_PROMPT + ' ' + code);
    shellInput.value = '';
    shellBusy = true;
    shellPost('/api/shell/exec', code)
      .then(function (data) {
        if (shellFail(data)) return;
        if (data.browser_egg) {
          openEggWindow(t('browser.title'), 'browser', data.egg_arg || '');
          return;
        }
        if (data.youtube_egg) {
          openEggWindow(t('media.youtube'), 'youtube', data.egg_arg || '');
          return;
        }
        if (data.tiktok_egg) {
          openEggWindow(t('media.tiktok'), 'tiktok', data.egg_arg || '');
          return;
        }
        if (data.ay) {
          startAy();
        } else if (data.ay_stop) {
          stopAy();
          shellSay(t('ay.stopped'));
        } else {
          shellSay(data.output);
        }
        if (data.mission_passed) playShellSfx('gta-san-andreas-abertura-oficial.mp3');
        if (data.victory_royale) playShellSfx('victory-royale.mp3');
        awardAchievement('first_shell');
        if (data.doom) awardAchievement('doom');
        if (data.doom) {
          var overlay = document.createElement('div');
          overlay.style.position = 'fixed';
          overlay.style.inset = '0';
          overlay.style.zIndex = '9999';
          var win = document.createElement('div');
          win.style.position = 'absolute';
          win.style.left = '80px';
          win.style.top = '60px';
          win.style.width = '800px';
          win.style.height = '600px';
          win.style.background = '#111';
          win.style.border = '1px solid #444';
          win.style.borderRadius = '8px';
          win.style.display = 'flex';
          win.style.flexDirection = 'column';
          win.style.overflow = 'hidden';
          win.style.boxShadow = '0 10px 40px rgba(0,0,0,0.6)';
          var bar = document.createElement('div');
          bar.style.background = '#222';
          bar.style.color = '#fff';
          bar.style.padding = '6px 10px';
          bar.style.display = 'flex';
          bar.style.justifyContent = 'space-between';
          bar.style.alignItems = 'center';
          bar.style.cursor = 'move';
          bar.style.userSelect = 'none';
          var title = document.createElement('span');
          title.textContent = t('doom.title');
          var controls = document.createElement('div');
          var full = document.createElement('button');
          full.textContent = ' ( ) ';
          full.setAttribute('aria-label', t('doom.fullscreen'));
          full.style.marginRight = '6px';
          full.addEventListener('click', function () {
            try {
              if (frame.requestFullscreen) { frame.requestFullscreen(); return; }
              if (frame.webkitRequestFullscreen) { frame.webkitRequestFullscreen(); return; }
            } catch (e) {}
            if (!win.dataset.full) {
              win.dataset.prev = JSON.stringify({l:win.style.left,t:win.style.top,w:win.style.width,h:win.style.height});
              win.style.left = '0';
              win.style.top = '0';
              win.style.width = '100vw';
              win.style.height = '100vh';
              win.dataset.full = '1';
            } else {
              var p = JSON.parse(win.dataset.prev || '{}');
              win.style.left = p.l || '80px';
              win.style.top = p.t || '60px';
              win.style.width = p.w || '800px';
              win.style.height = p.h || '600px';
              delete win.dataset.full;
            }
          });
          var x = document.createElement('button');
          x.textContent = '×';
          x.setAttribute('aria-label', t('doom.close'));
          x.style.fontSize = '18px';
          x.style.lineHeight = '1';
          x.addEventListener('click', function () { overlay.remove(); });
          controls.appendChild(full);
          controls.appendChild(x);
          bar.appendChild(title);
          bar.appendChild(controls);
          var help = document.createElement('div');
          help.textContent = t('doom.help');
          help.style.background = '#1a1a1a';
          help.style.color = '#ccc';
          help.style.fontSize = '12px';
          help.style.padding = '4px 8px';
          var frame = document.createElement('iframe');
          frame.src = 'https://js-dos.com/games/doom.exe.html';
          frame.style.flex = '1';
          frame.style.width = '100%';
          frame.style.border = '0';
          frame.setAttribute('title', t('doom.title'));
          frame.setAttribute('allowfullscreen', 'true');
          var grip = document.createElement('div');
          grip.style.position = 'absolute';
          grip.style.right = '0';
          grip.style.bottom = '0';
          grip.style.width = '16px';
          grip.style.height = '16px';
          grip.style.cursor = 'nwse-resize';
          grip.style.background = 'rgba(255,255,255,0.25)';
          win.appendChild(bar);
          win.appendChild(help);
          win.appendChild(frame);
          win.appendChild(grip);
          overlay.appendChild(win);
          document.body.appendChild(overlay);
          // Drag
          var dragging = false, dx = 0, dy = 0, dragPointerId = null;
          function onDragMove(e) {
            if (!dragging || e.pointerId !== dragPointerId) return;
            win.style.left = (e.clientX - dx) + 'px';
            win.style.top = (e.clientY - dy) + 'px';
          }
          function endDrag(e) {
            if (e.pointerId !== dragPointerId) return;
            dragging = false;
            dragPointerId = null;
            document.removeEventListener('pointermove', onDragMove);
            document.removeEventListener('pointerup', endDrag);
            document.removeEventListener('pointercancel', endDrag);
          }
          bar.addEventListener('pointerdown', function (e) {
            if (win.dataset.full) return;
            dragging = true;
            dragPointerId = e.pointerId;
            dx = e.clientX - win.offsetLeft;
            dy = e.clientY - win.offsetTop;
            document.addEventListener('pointermove', onDragMove);
            document.addEventListener('pointerup', endDrag);
            document.addEventListener('pointercancel', endDrag);
            e.preventDefault();
          });
          // Resize
          var resizing = false, sx = 0, sy = 0, sw = 0, sh = 0, resizePointerId = null;
          function onResizeMove(e) {
            if (!resizing || e.pointerId !== resizePointerId) return;
            win.style.width = Math.max(320, sw + (e.clientX - sx)) + 'px';
            win.style.height = Math.max(240, sh + (e.clientY - sy)) + 'px';
          }
          function endResize(e) {
            if (e.pointerId !== resizePointerId) return;
            resizing = false;
            resizePointerId = null;
            document.removeEventListener('pointermove', onResizeMove);
            document.removeEventListener('pointerup', endResize);
            document.removeEventListener('pointercancel', endResize);
          }
          grip.addEventListener('pointerdown', function (e) {
            if (win.dataset.full) return;
            resizing = true;
            resizePointerId = e.pointerId;
            sx = e.clientX;
            sy = e.clientY;
            sw = win.offsetWidth;
            sh = win.offsetHeight;
            document.addEventListener('pointermove', onResizeMove);
            document.addEventListener('pointerup', endResize);
            document.addEventListener('pointercancel', endResize);
            if (grip.setPointerCapture && e.pointerId !== undefined) grip.setPointerCapture(e.pointerId);
            e.preventDefault();
            e.stopPropagation();
          });
        }
        if (data.admin) {
          window.location.href = '/admin';
        }
        if (data.error) {
          shellSay(data.error, true);
        }
      })
      .catch(function () {
        shellSay(t('shell.closed'), true);
      })
      .then(function () {
        shellBusy = false;
        if (shellInput) shellInput.focus();
      });
  }

  // ---------- Cheeky windows ----------
  // A browser, a YouTube player and a TikTok player, all on the floating
  // window the Doom egg already uses: drag the bar, grab the corner to
  // resize, go fullscreen, close it and it is gone. Nothing is kept --
  // no history, no config key, no storage of ours. The frame is sandboxed
  // without allow-same-origin for the browser, so a page inside it runs
  // with an opaque origin and cannot read this app.
  function openEggWindow(title, kind, initial) {
    var overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '9999';

    var win = document.createElement('div');
    win.style.position = 'absolute';
    win.style.left = '80px';
    win.style.top = '60px';
    win.style.width = '800px';
    win.style.height = '600px';
    win.style.maxWidth = '100vw';
    win.style.maxHeight = '100vh';
    // The browser's own corner handle. The hand-rolled pointer-capture
    // version that was here needed a 16px target and never felt like it
    // worked; this is the platform feature, and it comes with the cursor
    // and the keyboard behaviour a reader already knows.
    win.style.resize = 'both';
    win.style.display = 'flex';
    win.style.flexDirection = 'column';
    win.style.overflow = 'hidden';
    win.style.background = 'var(--panel-bg)';
    win.style.border = '1px solid var(--panel-border)';
    win.style.borderRadius = 'var(--radius-md)';
    win.style.boxShadow = 'var(--shadow-3)';

    var bar = document.createElement('div');
    bar.style.display = 'flex';
    bar.style.gap = '8px';
    bar.style.alignItems = 'center';
    bar.style.padding = '6px 10px';
    bar.style.background = 'var(--bg)';
    bar.style.borderBottom = '1px solid var(--panel-border)';
    bar.style.cursor = 'move';
    bar.style.userSelect = 'none';

    var name = document.createElement('strong');
    name.textContent = title;

    var address = document.createElement('input');
    address.type = 'text';
    address.autocomplete = 'off';
    address.spellcheck = false;
    address.placeholder = kind === 'browser' ? t('browser.address') : t('media.video_link');
    address.setAttribute('aria-label', address.placeholder);
    address.style.flex = '1';
    address.style.minWidth = '0';

    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'btn btn-small';
    go.textContent = t('nav.open');

    var full = document.createElement('button');
    full.type = 'button';
    full.className = 'btn btn-small';
    full.textContent = '( )';
    // Doom's own labels say "Make Doom full screen" and "Close Doom".
    // This window is not Doom, so it takes the generic ones - a screen
    // reader announcing Doom in a browser window is simply wrong.
    full.setAttribute('aria-label', t('media.fullscreen'));

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-small';
    close.textContent = '\u00d7';
    close.setAttribute('aria-label', t('settings.close'));

    var note = document.createElement('p');
    note.textContent = t('browser.private');
    note.style.margin = '4px 10px';
    note.style.color = 'var(--muted)';
    note.style.fontSize = '0.9rem';

    // Shown only when a site refuses to be framed. An empty box and a
    // sentence is a dead end; the same address in a real tab is one click,
    // and it is the only way to reach a site that will not be embedded -
    // YouTube's home page, for one.
    var openTab = document.createElement('button');
    openTab.type = 'button';
    openTab.className = 'btn btn-small';
    openTab.textContent = t('media.open_tab');
    openTab.hidden = true;
    openTab.style.margin = '0 10px';

    var frame = document.createElement('iframe');
    frame.title = title;
    frame.style.flex = '1';
    frame.style.width = '100%';
    frame.style.minHeight = '0';
    frame.style.border = '0';
    frame.style.background = 'var(--bg)';
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    if (kind === 'browser') {
      // No allow-same-origin: the page gets an opaque origin and keeps
      // no memory of this app, which is the whole point of the egg.
      frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
    } else {
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-presentation');
      frame.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      frame.setAttribute('allowfullscreen', 'true');
    }

    bar.appendChild(name);
    bar.appendChild(address);
    bar.appendChild(go);
    bar.appendChild(full);
    bar.appendChild(close);
    win.appendChild(bar);
    win.appendChild(note);
    win.appendChild(openTab);
    win.appendChild(frame);
    overlay.appendChild(win);
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', title);
    document.body.appendChild(overlay);

    // What each kind accepts. A bare phrase for the browser searches, and
    // a link or an id for the players; anything else is refused in words
    // rather than left as a blank frame.
    function youtubeSrc(value) {
      var yt = value.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtube-nocookie\.com\/embed\/)([\w-]{6,})/i);
      if (yt) return 'https://www.youtube.com/embed/' + yt[1];
      if (/^[\w-]{6,}$/.test(value)) return 'https://www.youtube.com/embed/' + value;
      return null;
    }

    function tiktokSrc(value) {
      var tt = value.match(/tiktok\.com\/@[^/?#]+\/video\/(\d+)/i);
      if (tt) return 'https://www.tiktok.com/embed/v2/' + tt[1];
      if (/^\d{6,}$/.test(value)) return 'https://www.tiktok.com/embed/v2/' + value;
      return null;
    }

    function resolve(raw) {
      var value = (raw || '').trim();
      if (!value) return null;
      if (kind === 'youtube') return youtubeSrc(value);
      if (kind === 'tiktok') return tiktokSrc(value);

      // Browser mode. A video link opened as an ordinary page lands on the
      // site itself, and YouTube and TikTok both answer X-Frame-Options:
      // sameorigin, so the frame stays blank with nothing on screen to say
      // why. Their embed endpoints are the ones that allow framing, so a
      // video link goes there. A video site with no video in it - a
      // homepage, a search - has no embed to offer, so it is refused in
      // words instead of showing an empty box.
      if (/youtube\.com|youtu\.be|tiktok\.com/i.test(value)) {
        return youtubeSrc(value) || tiktokSrc(value);
      }
      if (!/^[a-z][a-z0-9+.-]*:/i.test(value) && value.indexOf('.') !== -1) {
        value = 'https://' + value;
      }
      var target;
      try {
        target = new URL(value);
      } catch (e) {
        target = null;
      }
      if (!target || (target.protocol !== 'http:' && target.protocol !== 'https:')) {
        // Bing, of the engines checked against their own headers, is one
        // that still allows being framed. DuckDuckGo, Ecosia, Startpage,
        // Qwant and Mojeek all answer X-Frame-Options or frame-ancestors
        // and render nothing at all.
        return 'https://www.bing.com/search?q=' + encodeURIComponent(value);
      }
      if (target.origin === window.location.origin) return null;
      return target.href;
    }

    // The address as a real page, when there is one. A phrase with no dot
    // in it is a search, and that already has somewhere to go.
    function asPage(raw) {
      var value = (raw || '').trim();
      if (!value || value.indexOf('.') === -1) return null;
      if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = 'https://' + value;
      try {
        var target = new URL(value);
        if (target.protocol === 'http:' || target.protocol === 'https:') return target.href;
      } catch (e) { /* not a URL: it is a search */ }
      return null;
    }

    function navigate() {
      var src = resolve(address.value);
      if (!src) {
        note.textContent = t('media.blocked');
        var elsewhere = asPage(address.value);
        openTab.hidden = !elsewhere;
        if (elsewhere) {
          openTab.onclick = function () {
            window.open(elsewhere, '_blank', 'noopener');
          };
        }
        return;
      }
      openTab.hidden = true;
      note.textContent = t('browser.private');
      // A player needs its own origin for cookies and storage; a page
      // loaded in browser mode must not get one. Which applies follows
      // from where the frame is going, not from which window opened it:
      // browser mode sends a video link to an embed as well.
      var player = kind !== 'browser' || /\/embed\//.test(src);
      frame.setAttribute('sandbox', player
        ? 'allow-scripts allow-same-origin allow-popups allow-presentation'
        : 'allow-scripts allow-forms allow-modals');
      // Error 153: a player that cannot say where it is being embedded
      // from is refused, so a player is given its origin. A page in
      // browser mode gets the default policy rather than no-referrer:
      // Bing serves its results only to requests that carry a referrer
      // and renders just the header to the rest - checked against the
      // live site with the sandbox held fixed. The default sends the
      // origin alone, never the address or the search, and the window
      // still keeps no history and no storage.
      frame.setAttribute('referrerpolicy', player ? 'origin' : 'strict-origin-when-cross-origin');
      if (player) {
        frame.setAttribute('allow',
          'autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      }
      frame.src = src;
      address.value = src;
    }

    // Dragging, resizing and fullscreen are the Doom window's own moves,
    // kept here so all four windows feel the same.
    var dragging = false, dragId = null, dx = 0, dy = 0;
    function onDragMove(e) {
      if (!dragging || e.pointerId !== dragId) return;
      win.style.left = (e.clientX - dx) + 'px';
      win.style.top = (e.clientY - dy) + 'px';
    }
    function endDrag(e) {
      if (e.pointerId !== dragId) return;
      dragging = false;
      dragId = null;
      document.removeEventListener('pointermove', onDragMove);
      document.removeEventListener('pointerup', endDrag);
      document.removeEventListener('pointercancel', endDrag);
    }
    bar.addEventListener('pointerdown', function (e) {
      if (document.fullscreenElement || e.target === address) return;
      dragging = true;
      dragId = e.pointerId;
      dx = e.clientX - win.offsetLeft;
      dy = e.clientY - win.offsetTop;
      document.addEventListener('pointermove', onDragMove);
      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);
      e.preventDefault();
    });

    function shut() {
      // The whole session goes: the frame, the window and any address
      // that was typed into it.
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      frame.removeAttribute('src');
      overlay.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) {
      if (e.key === 'Escape') shut();
    }

    go.addEventListener('click', navigate);
    close.addEventListener('click', shut);
    address.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        navigate();
      }
    });
    full.addEventListener('click', function () {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen();
        return;
      }
      if (win.requestFullscreen) win.requestFullscreen();
      else if (win.webkitRequestFullscreen) win.webkitRequestFullscreen();
    });
    document.addEventListener('keydown', onKey);

    if (initial) {
      address.value = initial;
      navigate();
    } else if (kind === 'browser') {
      // Bing's home page answers X-Frame-Options: sameorigin, so
      // bing.com itself renders as a blank box - that is what "broke"
      // each time it was tried. Its search pages send no such header,
      // and the box on them searches in place, so an empty browser
      // opens on a Bing search instead: the engine, ready to type into.
      address.value = 'https://www.bing.com/search?q=jojo+code';
      navigate();
    }
    address.focus();
  }

  function shellClear() {
    if (!shellSession) return;
    shellPost('/api/shell/reset', '')
      .then(function (data) {
        if (shellFail(data)) return;
        // The transcript is cleared with the namespace. A reader who wipes
        // their definitions expects the screen to match.
        shellOutput.textContent = '';
        if (shellStatus) shellStatus.textContent = t('shell.status_waiting');
      })
      .catch(function () {});
  }

  if (btnShell) btnShell.addEventListener('click', function () {
    if (shellPane && shellPane.hidden) shellOpen(); else shellClose();
  });
  if (btnShellClose) btnShellClose.addEventListener('click', shellClose);
  if (btnShellClear) btnShellClear.addEventListener('click', shellClear);
  if (shellForm) {
    // The line is the whole interface. What a terminal does with the line
    // you have typed is run it, and the form gives that gesture to Enter
    // without a button to look for.
    shellForm.addEventListener('submit', function (e) {
      e.preventDefault();
      shellRun();
    });
  }

  // The shortcut for running used to be registered here, in the editor's own
  // key map. It is the document listener in the event wiring section now,
  // because the press is a setting the reader can change and because a press
  // that is handled in two places is a press that can run the program twice.

  // ---------- Quit (desktop app only) ----------
  // The Quit button only appears when running on the local desktop app,
  // where it stops the background server cleanly.
  function quitApp() {
    fetch('/api/shutdown', { method: 'POST' })
      .then(function () {
        window.close();
      })
      .catch(function () {
        window.close();
      });
  }

  if (btnQuit && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
    btnQuit.hidden = false;
    btnQuit.addEventListener('click', function () {
      // Asked in the app's own language, which is the whole reason this is a
      // dialog and not window.confirm. The buttons on window.confirm are
      // drawn by the browser in whatever language the operating system is
      // set to, so a reader who chose Ukrainian here would be asked in
      // something else, at the moment they are deciding whether to leave.
      if (quitDialog && typeof quitDialog.showModal === 'function') {
        // Only warn about work that would actually be lost. The note sits
        // quietly inside the same dialog, so nothing extra pops up when the
        // editor is already clean.
        var unsavedNote = document.getElementById('quit-unsaved-note');
        if (unsavedNote) unsavedNote.hidden = !hasUnsavedChanges();
        quitDialog.showModal();
        // The way back takes focus first. Leaving is the last button, and it
        // has to be meant.
        if (btnQuitKeep) btnQuitKeep.focus();
        return;
      }
      if (window.confirm(t('quit.body'))) quitApp();
    });
  }

  if (btnQuitKeep) {
    btnQuitKeep.addEventListener('click', function (event) {
      event.preventDefault();
      if (quitDialog) quitDialog.close();
    });
  }

  if (btnQuitConfirm) {
    btnQuitConfirm.addEventListener('click', function () {
      // One press is one shutdown. Without this, a second press while the
      // request is still in flight would post the same thing again.
      btnQuitConfirm.disabled = true;
      quitApp();
    });
  }

  if (quitDialog) {
    quitDialog.addEventListener('close', function () {
      // The panel can be opened again, so the button has to be live for it.
      if (btnQuitConfirm) btnQuitConfirm.disabled = false;
    });
  }

  // ---------- The pane text toolbars ----------
  // Each pane carries a small toolbar at its top, and the three are
  // independent: changing the editor's text never moves the output's. A pane
  // nobody has adjusted keeps no styles of its own, so it goes on following
  // the reading settings. The first touch of one of its sliders makes that one
  // value the pane's own and it stops following. The fallback is therefore the
  // absence of a style rather than a copy of the global number: a copy would
  // freeze the pane at whatever size it happened to have that day, and the
  // reader would watch Settings stop working on it.
  //
  // Each pane is given its value by whichever means its own stylesheet listens
  // to. The editor takes the three reading tokens, and CodeMirror pins them
  // with !important, so the editor is given tokens. The output and the shell
  // size their text relative to the page rather than from the tokens, so the
  // properties are what reach them, and an inline property beats any token
  // their stylesheet also reads. Using the wrong means for a pane would look
  // right in the code and do nothing on the screen.
  var PANE_TEXT = {
    editor: {
      token: true,
      elements: function () { return [editorEl]; },
    },
    output: {
      token: false,
      elements: function () { return [outputEl]; },
    },
    shell: {
      token: false,
      elements: function () {
        // The transcript and the prompt line the reader types on both belong
        // to the pane, so both move together.
        return [
          document.getElementById('shell-form'),
          document.getElementById('shell-output'),
        ].filter(function (element) { return !!element; });
      },
    },
  };

  // The three settings a pane carries. The property, the token and the unit
  // are all here because the readout and the two application paths must agree
  // on what a value looks like: "1.6" gets no unit and "0.5px" gets one.
  var PANE_SETTINGS = [
    { key: 'font_size', prop: 'fontSize', css: '--font-size', unit: 'px', whole: true },
    { key: 'line_height', prop: 'lineHeight', css: '--line-height', unit: '', whole: false },
    { key: 'letter_spacing', prop: 'letterSpacing', css: '--letter-spacing', unit: 'px', whole: false },
  ];

  var PANE_NAMES = ['editor', 'output', 'shell'];

  // Where the reading settings themselves live, so a pane that is still
  // following can show the number a Settings change would actually give it
  // rather than the one it had when the page was drawn.
  // ponytail: word spacing stays global; a per-pane copy would need three new
  // config keys and sliders, and the requirement is one spacing for the page.
  var READING_CONTROLS = {
    font_size: function () { return fontSize; },
    line_height: function () { return lineHeight; },
    letter_spacing: function () { return letterSpacing; },
  };

  // True once a pane's slider has been moved, and never unset within a visit.
  // A pane in here is on its own; a pane outside it is following.
  var paneOwned = {};

  function paneControl(pane, setting) {
    // The id is the config key with its underscores taken out, prefixed by the
    // pane, which is how the template draws it: those ids are walked by a
    // contract test that matches every CONFIG_RANGES entry to a slider with
    // matching bounds, so naming these anything else would leave the nine new
    // ranges untested from the page's side.
    return document.getElementById(pane + '-' + setting.key.replace('_', '-'));
  }

  function readingValue(key) {
    var control = READING_CONTROLS[key] && READING_CONTROLS[key]();
    return control ? control.value : '';
  }

  function paintPaneReadout(pane, setting) {
    var control = paneControl(pane, setting);
    if (!control) return;
    var readout = document.getElementById(control.id + '-value');
    if (readout) readout.textContent = control.value + setting.unit;
  }

  // Writes the values a pane owns onto it, and takes back the ones it does not
  // own. Doing both in the same pass is what lets a pane come back to following
  // the reading settings without a reload.
  function applyPaneText(pane) {
    var shape = PANE_TEXT[pane];
    if (!shape) return;
    var elements = shape.elements();
    PANE_SETTINGS.forEach(function (setting) {
      var control = paneControl(pane, setting);
      var owned = !!(control && paneOwned[control.id]);
      var value = owned ? control.value + setting.unit : '';
      elements.forEach(function (element) {
        if (shape.token) {
          if (owned) element.style.setProperty(setting.css, value);
          else element.style.removeProperty(setting.css);
        } else if (owned) {
          element.style[setting.prop] = value;
        } else {
          element.style.removeProperty(setting.prop);
        }
      });
      paintPaneReadout(pane, setting);
    });
    // The editor's layout depends on the font it now has, so its gutters are
    // measured again rather than left at the width of the old one.
    if (pane === 'editor') editor.refresh();
  }

  // A pane that is following is moved to the new reading value when that
  // setting changes, so the number beside its slider stays true. A pane that
  // owns its value is left where the reader put it, which is the whole point of
  // it being its own.
  function syncFollowingPanes() {
    PANE_SETTINGS.forEach(function (setting) {
      var value = readingValue(setting.key);
      PANE_NAMES.forEach(function (pane) {
        var control = paneControl(pane, setting);
        if (!control || paneOwned[control.id]) return;
        if (control.value !== value) control.value = value;
        paintPaneReadout(pane, setting);
      });
    });
  }

  function togglePaneToolbar(pane) {
    var button = document.getElementById('mini-' + pane + '-toggle');
    var panel = document.getElementById('mini-' + pane + '-panel');
    if (!button || !panel) return;
    var wasOpen = button.getAttribute('aria-expanded') === 'true';
    // The arrow's direction and the panel are one answer told twice, so a
    // reader who can see the arrow and a reader who cannot are told the same
    // thing rather than two things that can drift apart.
    button.setAttribute('aria-expanded', wasOpen ? 'false' : 'true');
    panel.hidden = wasOpen;
  }

  function initPaneToolbars() {
    PANE_NAMES.forEach(function (pane) {
      var button = document.getElementById('mini-' + pane + '-toggle');
      if (button) {
        button.addEventListener('click', function () { togglePaneToolbar(pane); });
      }
      PANE_SETTINGS.forEach(function (setting) {
        var control = paneControl(pane, setting);
        if (!control) return;
        var saved = body.getAttribute('data-' + pane + '-' + setting.key.replace('_', '-'));
        if (saved) {
          // Saved with a value of its own, so it is the pane's from the first
          // frame rather than springing into place on the next drag.
          paneOwned[control.id] = true;
          control.value = saved;
        } else {
          // Never adjusted, so it starts on the reading value it is following
          // and the slider shows what the pane is really drawing with.
          var inherited = readingValue(setting.key);
          if (inherited !== '') control.value = inherited;
        }
        control.addEventListener('input', function () {
          paneOwned[control.id] = true;
          applyPaneText(pane);
        });
        control.addEventListener('change', function () {
          var partial = {};
          partial[pane + '_' + setting.key] = setting.whole
            ? parseInt(control.value, 10)
            : parseFloat(control.value);
          saveConfig(partial);
        });
      });
      applyPaneText(pane);
    });
  }

  // ---------- Init ----------
  contrastMode = contrastSelect.value || 'normal';
  applyContrast(contrastMode);
  // A saved colour has to be in place before the theme is built, or the
  // editor would paint in the old colour for a frame.
  customHighlightColor = body.getAttribute('data-highlight-color') || '';
  applyTheme(body.getAttribute('data-theme') || 'high-contrast');
  applyFont(body.getAttribute('data-font') || 'OpenDyslexic');
  updateFontRemoveButton();
  applyFontSize(parseInt(body.getAttribute('data-font-size') || '16', 10));
  applyFontWeight(parseInt(body.getAttribute('data-font-weight') || '400', 10));
  applyLineHeight(body.getAttribute('data-line-height') || '1.5');
  applyLetterSpacing(body.getAttribute('data-letter-spacing') || '0.5');
  applyWordSpacing(body.getAttribute('data-word-spacing') || '0.5');
  paintStepperLimits();
  applyBlurIntensity(parseFloat(body.getAttribute('data-blur-intensity') || '0.5'));
  applyBlurType(body.getAttribute('data-blur-type') || 'fade');
  applyFocusMode(body.getAttribute('data-focus-mode') || 'off');
  syncBlurField();
  // Each surface of fade-all starts from its own saved value.
  ['output', 'shell', 'settings'].forEach(function (key) {
    applyPaneFade(key, parseFloat(body.getAttribute('data-fade-' + key) || '0.5'));
  });
  updateFontNote();
  updatePreview();
  // After the reading settings, so a pane that is still following starts from
  // the values those settings just settled on.
  initPaneToolbars();

  speechRate = parseFloat(body.getAttribute('data-tts-rate') || ttsRate.value || '0.9');
  speechVoiceName = body.getAttribute('data-tts-voice') || '';
  ttsRateLabel.textContent = speechRate.toFixed(1) + 'x';

  // The hover and click settings are read from the body rather than from
  // the controls, so the saved answer is what governs from the first
  // pointer movement - a reader should not have to open Settings for
  // hovering to start working.
  ttsHoverScopeValue = body.getAttribute('data-tts-hover-scope') || 'controls';
  ttsHoverDelayMs = parseFloat(body.getAttribute('data-tts-hover-delay') || '600');
  if (isNaN(ttsHoverDelayMs)) ttsHoverDelayMs = 600;
  ttsHoverCode = body.getAttribute('data-tts-hover-code') === 'true';
  ttsHoverOutput = body.getAttribute('data-tts-hover-output') === 'true';
  ttsHoverShell = body.getAttribute('data-tts-hover-shell') === 'true';
  ttsVoiceGenderValue = body.getAttribute('data-tts-voice-gender') || 'male';
  ttsClickToSpeak = true;
  if (ttsClickEl) {
    ttsClickToSpeak = ttsClickEl.getAttribute('aria-checked') === 'true';
  }
  if (ttsHoverScopeEl) ttsHoverScopeEl.value = ttsHoverScopeValue;
  if (ttsHoverDelay) ttsHoverDelay.value = String(ttsHoverDelayMs);
  if (ttsVoiceGenderEl) ttsVoiceGenderEl.value = ttsVoiceGenderValue;
  paintHoverDelay(ttsHoverDelayMs);
  paintClickSwitch();

  // Theme names and the voice list both come from the server, so the
  // first paint uses the saved values and these fill in behind them.
  fetchThemes();

  if ('speechSynthesis' in window) {
    loadVoices();
    // Chrome and Edge populate the voice list asynchronously.
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  // Custom fonts load asynchronously. Once they are ready, recalculate
  // the editor layout so the gutter width matches the real font metrics.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      editor.refresh();
    });
  }

  // A note after a reset, saying the settings went back and the setup
  // screen is worth running again. Reset keeps setup_complete on purpose
  // (routes.config_reset_api), so the wizard does not reopen on its own
  // and this note is the only thing that says what happened.
  //
  // It has to live inside this IIFE. The tab-title animation below is a
  // second top-level IIFE that cannot see anything declared here - it
  // re-reads the catalogue for that reason - and the first version sat in
  // it, where t() was undefined, the throw ran before appendChild, and the
  // note never reached the page at all.
  (function () {
    if (!localStorage.getItem('reset-setup-message')) return;
    localStorage.removeItem('reset-setup-message');

    var banner = document.createElement('div');
    banner.setAttribute('role', 'status');
    banner.style.position = 'fixed';
    banner.style.bottom = '12px';
    // Both insets at zero with a margin of auto is how a fixed box centres
    // itself: it takes the width it is given and centres on the viewport.
    banner.style.left = '0';
    banner.style.right = '0';
    banner.style.margin = '0 auto';
    banner.style.width = 'min(460px, calc(100% - 24px))';
    banner.style.background = 'var(--panel-bg)';
    banner.style.border = '1px solid var(--panel-border)';
    banner.style.borderRadius = 'var(--radius-md)';
    banner.style.padding = '6px 10px';
    banner.style.color = 'var(--on-panel-bg)';
    banner.style.zIndex = '100';
    banner.style.fontSize = '0.9rem';
    banner.style.boxShadow = 'var(--shadow-sm)';
    // One row. The words take the space that is left and centre themselves
    // inside it, and the close keeps the pill's right edge - so the line
    // reads as centred rather than centred around the button.
    banner.style.display = 'flex';
    banner.style.alignItems = 'center';
    banner.style.gap = '0.5rem';

    var title = document.createElement('strong');
    title.textContent = t('settings.reset_applied');

    var hint = document.createElement('span');
    hint.textContent = ' ' + t('settings.setup_again');
    hint.style.opacity = '0.8';

    // One centred line of words, with the close keeping the pill's right
    // edge. Without this wrapper the two sentences and the button share a
    // row, and centring that row would centre it around the button.
    var words = document.createElement('span');
    words.style.flex = '1';
    words.style.textAlign = 'center';
    words.appendChild(title);
    words.appendChild(hint);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-small';
    close.textContent = '\u00d7';
    close.setAttribute('aria-label', t('settings.close'));

    banner.appendChild(words);
    banner.appendChild(close);
    document.body.appendChild(banner);

    function shut() {
      // Guarded: closing by hand and then hitting the timer would otherwise
      // walk into a node that is already gone.
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    }
    close.addEventListener('click', shut);
    setTimeout(shut, 8000);
  })();

  // Last, so the app has already painted itself in the saved font and
  // size. The setup screen draws over all of it, and a wizard appearing
  // on top of a half-styled page looks like the app failed to load.
  openSetup();

})();


// Browser-tab typing animation. Cycles through the app title in every
// supported language, mixes in easter eggs from /static/status.md, and
// shows a louder message while the tab is in the background.
//
// status.md is easter-egg data on purpose: short joke lines, not UI
// copy, so they stay out of the 13 catalogues the way a fixture
// file would.
(function () {
  // This IIFE runs after the main one but cannot see its scope, so it
  // reads the same server-embedded catalogue. tab.title_0..12 holds the
  // same 13 phrases in every language, ordered so the cycle opens with
  // the reader's own title; a parse failure shows the key, matching t().
  var CATALOGUE = {};
  try {
    CATALOGUE = JSON.parse(document.getElementById("i18n-data").textContent) || {};
  } catch (err) {}
  var titles = [];
  for (var i = 0; i < 13; i++) {
    titles.push(CATALOGUE["tab.title_" + i] || "tab.title_" + i);
  }
  var eggs = [];
  fetch("/static/status.md").then(function (r) { return r.text(); }).then(function (text) {
    eggs = text.split(/\r?\n/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s && s.charAt(0) !== "#"; });
  }).catch(function () {});

  var pool = titles.slice();
  var index = 0;
  var pos = 0;
  var deleting = false;
  var pause = 0;
  var absentMsg = CATALOGUE["tab.absent"] || "tab.absent";
  var timer = null;

  function pickNext() {
    if (eggs.length && Math.random() < 0.35) {
      return eggs[Math.floor(Math.random() * eggs.length)];
    }
    var value = pool[index % pool.length];
    index += 1;
    return value;
  }

  var current = pickNext();
  var chars = Array.from(current);
  var rtl = isRtl(current);

  // Right-to-left text cannot be typed one character at a time the way
  // left-to-right text can. A partial Arabic string is re-ordered by the
  // browser every time a character is added, so the words jump around and
  // the cursor lands on the wrong side. The whole line is shown at once
  // instead, which is how a title in Arabic should read anyway.
  function isRtl(text) {
    return /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(text);
  }

  function setCurrent(next) {
    current = next;
    chars = Array.from(current);
    rtl = isRtl(current);
    if (rtl) {
      // Shown whole, and left up for a while rather than blinked away.
      pos = chars.length;
      deleting = false;
      pause = 60;
    } else {
      pos = 0;
      deleting = false;
    }
  }

  function tick() {
    if (document.hidden) {
      document.title = absentMsg;
      timer = setTimeout(tick, 1200);
      return;
    }
    if (rtl) {
      document.title = current;
      if (pause > 0) {
        pause -= 1;
      } else {
        setCurrent(pickNext());
      }
      timer = setTimeout(tick, 120);
      return;
    }
    if (!deleting) {
      pos += 1;
      document.title = chars.slice(0, pos).join("") + (pos < chars.length ? "\u258C" : "");
      if (pos >= chars.length) {
        deleting = true;
        pause = 45;
      }
    } else {
      if (pause > 0) {
        pause -= 1;
      } else {
        pos -= 1;
        if (pos > 0) document.title = chars.slice(0, pos).join("") + "\u258C";
        if (pos <= 0) {
          deleting = false;
          setCurrent(pickNext());
        }
      }
    }
    var delay = (deleting && pause > 0) ? 120 : 70;
    timer = setTimeout(tick, delay);
  }

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      setCurrent(pickNext());
    }
  });

  var jojoCredit = document.getElementById("jojo-credit");
  if (jojoCredit) {
    jojoCredit.addEventListener("mouseover", function () {
      var rect = jojoCredit.getBoundingClientRect();
      for (var i = 0; i < 24; i++) {
        var piece = document.createElement("span");
        piece.className = "confetti";
        piece.style.left = (rect.left + rect.width / 2) + "px";
        piece.style.top = (rect.top + rect.height / 2) + "px";
        piece.style.background = ["#ff0040", "#ff8a00", "#ffe600", "#00ff6f", "#00cfff", "#7a00ff"][i % 6];
        piece.style.setProperty("--dx", (Math.random() * 220 - 110) + "px");
        piece.style.setProperty("--dy", (Math.random() * 220 - 110) + "px");
        document.body.appendChild(piece);
        setTimeout(function () { piece.remove(); }, 1000);
      }
    });
  }

  /* The hex field used to sit in the row at all times, seven characters
     wide at the panel's own text size, and the reader could not see what
     they typed. It now hides behind a # button: pressing the button drops
     a box under it with the field inside, the shape the annotation box
     has. The input keeps its id and its label, so every reader of
     theme-custom-*, setup-theme-custom-*, glass-tint-hex and
     highlight-color-hex still finds it, open or not, and with JavaScript
     off nothing changes: the field is only moved once this runs. */
  (function () {
    var hexInputs = document.querySelectorAll(".hex-input");
    Array.prototype.forEach.call(hexInputs, function (input) {
      if (input.closest(".hex-pop")) return;
      var label = input.id
        ? document.querySelector('label[for="' + input.id + '"]')
        : null;
      var name = input.getAttribute("aria-label") ||
        (label ? label.textContent.trim() : "") ||
        "hex";
      var anchor = document.createElement("span");
      anchor.className = "hex-anchor";
      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "btn btn-small hex-toggle";
      toggle.textContent = "#";
      // The visible text is "#", so it has to sit inside the accessible
      // name too (Label in Name); the field's own label after it keeps the
      // ten buttons from all reading as a bare "hash button".
      toggle.setAttribute("aria-label", name + " #");
      toggle.setAttribute("aria-expanded", "false");
      if (input.id) toggle.setAttribute("aria-controls", input.id);
      var pop = document.createElement("div");
      pop.className = "hex-pop";
      pop.hidden = true;
      input.parentNode.insertBefore(anchor, input);
      anchor.appendChild(toggle);
      anchor.appendChild(pop);
      pop.appendChild(input);

      function open() {
        pop.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
      }
      function close(refocus) {
        pop.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        if (refocus) toggle.focus();
      }

      toggle.addEventListener("click", function () {
        if (pop.hidden) {
          open();
          input.focus();
        } else {
          close(false);
        }
      });
      // The label above the row still points at the field, and a label
      // click on a hidden field goes nowhere: it opens the box instead.
      if (label) {
        label.addEventListener("click", function (event) {
          event.preventDefault();
          open();
          input.focus();
        });
      }
      input.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          event.stopPropagation();
          close(true);
        }
      });
      document.addEventListener("focusin", function (event) {
        if (!pop.hidden && !pop.contains(event.target) && event.target !== toggle) {
          close(false);
        }
      });
      document.addEventListener("mousedown", function (event) {
        if (!pop.hidden && !pop.contains(event.target) && event.target !== toggle) {
          close(false);
        }
      });
      /* Code that sends the reader to the field (the highlight picker
         does) must open the box first: a focus inside a hidden box goes
         nowhere. */
      input.focus = function () {
        open();
        HTMLElement.prototype.focus.call(input);
      };
    });
  })();

  tick();
})();
