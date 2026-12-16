'use strict';

(() => {
  // ======================================================================
  //  Константы и утилиты
  // ======================================================================

  const BUCKET_COLORS = [
    '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
    '#14b8a6', '#ef4444', '#0ea5e9', '#a855f7', '#84cc16', '#f97316', '#64748b',
  ];
  const MAX_THRESHOLDS = 12;
  const SUPPORTED_LANGS = ['en', 'ru', 'zh'];
  const LOCALES = { en: 'en-US', ru: 'ru-RU', zh: 'zh-CN' };
  const DICTS = window.DS_I18N || { en: {} };
  const FALLBACK_PRESETS = [
    { id: 'standard', name: 'Standard', thresholds: [1, 10, 50, 100, 500] },
    { id: 'simple', name: 'Simple', thresholds: [10, 100, 1000] },
    { id: 'detailed', name: 'Detailed', thresholds: [1, 5, 10, 25, 50, 100, 250, 500, 1000] },
  ];

  const $ = (selector, root = document) => root.querySelector(selector);

  const svg = (inner, size = 18, strokeWidth = 2) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

  const ICON_CHECK_CIRCLE = svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>', 20, 2.2);
  const ICON_ALERT = svg('<path d="M12 9v4m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', 19, 2);
  const ICON_ALERT_BIG = svg('<path d="M12 9v4m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', 38, 1.7);
  const ICON_INFO_CIRCLE = svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>', 19, 2);
  const ICON_FOLDER = svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>', 19, 2);
  const ICON_FOLDER_SM = svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>', 17, 2);
  const ICON_FOLDER_BIG = svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>', 42, 1.5);
  const ICON_EMPTY_BIG = svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="m9 13 2.2 2.2L15.5 11"/>', 40, 1.8);
  const ICON_SEARCH = svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>', 15, 2);
  const ICON_SEARCH_BIG = svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>', 36, 1.7);
  const ICON_CHEVRON = svg('<path d="m9 6 6 6-6 6"/>', 16, 2.2);
  const ICON_CHEVRON_RIGHT = svg('<path d="m9 6 6 6-6 6"/>', 15, 2);
  const ICON_UNDO = svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 14, 2.2);
  const ICON_CLOCK = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 17, 2);
  const ICON_INFO = svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>', 15, 2);
  const ICON_SHIELD = svg('<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>', 15, 2);
  const ICON_FILES = svg('<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M16 21H6a2 2 0 0 1-2-2V7"/>', 19, 2);
  const ICON_SIZE = svg('<path d="M4 19V5m5.3 14v-8m5.4 8V8m5.3 11V4"/>', 19, 2.2);
  const ICON_FOLDERS = svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>', 19, 2);
  const ICON_SORT = svg('<path d="M4 7h10M4 12h7M4 17h4M15 11l3 3 3-3M18 14V4"/>', 17, 2.2);
  const ICON_DRIVE = svg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 15h.01M11 15h.01M6 10h12"/>', 16, 2);
  const ICON_CHECK_BIG = svg('<path d="M20 6 9 17l-5-5"/>', 21, 2.6);
  const ICON_X = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  const EXT_MAP = {
    img: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'heic', 'avif', 'ico', 'tif', 'tiff', 'psd', 'raw'],
    vid: ['mp4', 'mkv', 'avi', 'mov', 'webm', 'wmv', 'flv', 'm4v', 'mpg', 'mpeg', '3gp', 'ts'],
    aud: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'wma', 'opus', 'mid', 'midi'],
    arc: ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'zst', 'cab'],
    doc: ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'odp', 'ods', 'md', 'epub', 'fb2', 'djvu'],
    exe: ['exe', 'msi', 'bat', 'cmd', 'com', 'ps1', 'apk', 'dmg', 'deb', 'rpm', 'appimage', 'scr'],
    iso: ['iso', 'img', 'vhd', 'vhdx', 'vmdk', 'bin', 'cue', 'nrg', 'mdf'],
    code: ['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'go', 'rs', 'rb', 'php', 'html', 'css', 'scss', 'json', 'xml', 'yml', 'yaml', 'sql', 'sh', 'lua', 'swift', 'kt'],
  };
  const EXT_LABELS = { img: 'IMG', vid: 'VID', aud: 'AUD', arc: 'ZIP', doc: 'DOC', exe: 'EXE', iso: 'ISO', code: 'CODE', other: 'FILE' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  // ----------------------------------------------------------------------
  //  Локализация
  // ----------------------------------------------------------------------

  function t(key, vars) {
    const current = DICTS[state.lang] || {};
    const fallback = DICTS.en || {};
    let text = current[key];
    if (text == null) text = fallback[key];
    if (text == null) return key;
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, (match, name) => (
        vars[name] != null ? String(vars[name]) : match
      ));
    }
    return text;
  }

  function locale() {
    return LOCALES[state.lang] || LOCALES.en;
  }

  function fmtNum(value) {
    return Number(value).toLocaleString(locale());
  }

  function ruPluralIndex(n) {
    const abs = Math.abs(Number(n)) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return 'many';
    if (last > 1 && last < 5) return 'few';
    if (last === 1) return 'one';
    return 'many';
  }

  function pluralUnit(n, base) {
    const form = state.lang === 'ru' ? ruPluralIndex(n) : (Number(n) === 1 ? 'one' : 'other');
    return t(`${base}.${form}`);
  }

  function fmtFiles(n) {
    return `${fmtNum(n)} ${pluralUnit(n, 'file')}`;
  }

  function fmtFolders(n) {
    return `${fmtNum(n)} ${pluralUnit(n, 'folder')}`;
  }

  function fmtUnitCount(n, base) {
    return `${fmtNum(n)} ${pluralUnit(n, base)}`;
  }

  function fmtDecimal(value, digits) {
    return Number(value).toLocaleString(locale(), { minimumFractionDigits: 0, maximumFractionDigits: digits });
  }

  function formatSize(bytes) {
    const n = Math.max(0, Number(bytes) || 0);
    if (n < 1024) return `${Math.round(n)} ${t('size.b')}`;
    const kb = n / 1024;
    if (kb < 1024) return `${fmtDecimal(kb, kb < 10 ? 1 : 0)} ${t('size.kb')}`;
    const mb = kb / 1024;
    if (mb < 1024) return `${fmtDecimal(mb, mb < 10 ? 2 : 1)} ${t('size.mb')}`;
    const gb = mb / 1024;
    return `${fmtDecimal(gb, gb < 10 ? 2 : 1)} ${t('size.gb')}`;
  }

  // Имена папок-корзин не зависят от языка: 0-1 MB, 0.5-2 MB, 500+ MB.
  function niceMb(value) {
    const v = Math.round(Number(value) * 1000) / 1000;
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  }

  function niceMbLocalized(value) {
    const v = Math.round(Number(value) * 1000) / 1000;
    return v.toLocaleString(locale(), { maximumFractionDigits: 3 });
  }

  function normalizePath(path) {
    let s = String(path || '').trim().replace(/\//g, '\\').replace(/\\+$/, '');
    if (/^[a-zA-Z]:$/.test(s)) s += '\\';
    return s.toLowerCase();
  }

  function samePath(a, b) {
    return normalizePath(a) === normalizePath(b);
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || '');
    const now = new Date();
    const time = d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
    const dayStart = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    const diffDays = Math.round((dayStart(now) - dayStart(d)) / 86400000);
    if (diffDays === 0) return t('date.today', { time });
    if (diffDays === 1) return t('date.yesterday', { time });
    const sameYear = d.getFullYear() === now.getFullYear();
    const datePart = d.toLocaleDateString(locale(), sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' });
    return t('date.format', { date: datePart, time });
  }

  function bucketColor(index) {
    return BUCKET_COLORS[Math.abs(Number(index) || 0) % BUCKET_COLORS.length];
  }

  function extInfo(name) {
    const dot = name.lastIndexOf('.');
    const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
    for (const [cls, list] of Object.entries(EXT_MAP)) {
      if (list.includes(ext)) return { cls, label: EXT_LABELS[cls] };
    }
    return { cls: 'other', label: EXT_LABELS.other };
  }

  function normalizeThresholdsClient(values) {
    if (!Array.isArray(values)) throw new Error(t('toast.oneBound'));
    const result = [];
    for (const raw of values) {
      const text = String(raw).trim().replace(',', '.');
      const value = Number(text);
      if (!text || !Number.isFinite(value) || value <= 0) {
        throw new Error(t('toast.boundPositiveShort'));
      }
      if (value > 1000000) throw new Error(t('toast.boundTooBig'));
      const rounded = Math.round(value * 10000) / 10000;
      if (!result.some((v) => Math.abs(v - rounded) < 1e-9)) result.push(rounded);
    }
    result.sort((a, b) => a - b);
    return result;
  }

  function thresholdsEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const x = [...a].map(Number).sort((m, n) => m - n);
    const y = [...b].map(Number).sort((m, n) => m - n);
    return x.every((v, i) => Math.abs(v - y[i]) < 1e-9);
  }

  function buildBuckets(thresholds) {
    const values = [...thresholds].map(Number).sort((a, b) => a - b);
    const result = [];
    let prev = 0;
    for (const upper of values) {
      result.push({ index: result.length, min: prev, max: upper, name: `${niceMb(prev)}-${niceMb(upper)} MB` });
      prev = upper;
    }
    result.push({ index: result.length, min: prev, max: null, name: `${niceMb(prev)}+ MB` });
    return result;
  }

  function presetName(preset) {
    const key = `preset.${preset.id}`;
    const current = DICTS[state.lang] || {};
    return current[key] || (DICTS.en && DICTS.en[key]) || preset.name || preset.id;
  }

  function quickName(item) {
    if (!item || !item.id) return (item && item.title) || '';
    const key = `quick.${item.id}`;
    const current = DICTS[state.lang] || {};
    return current[key] || (DICTS.en && DICTS.en[key]) || item.title || item.id;
  }

  // Сообщения ядра приходят на русском; переводим известные случаи.
  const BACKEND_EXACT = {
    en: {
      'Укажите папку для сортировки.': 'Choose a folder to sort.',
      'Граница размера — некорректное число.': 'The size bound is not a valid number.',
      'Граница размера должна быть больше нуля.': 'The size bound must be greater than zero.',
      'Слишком большая граница размера.': 'The size bound is too large.',
      'Нужна хотя бы одна граница размера.': 'At least one size bound is required.',
      'На месте папки назначения находится файл': 'A file already exists where the destination folder should be.',
      'Файл исчез во время сортировки': 'The file disappeared during sorting.',
      'Нет доступа (файл занят другой программой?)': 'Access denied (the file may be in use by another program).',
      'Файл не найден': 'File not found.',
      'Некорректный идентификатор сортировки.': 'Invalid sort ID.',
      'Запись о сортировке не найдена.': 'Sort record not found.',
      'Не удалось прочитать историю сортировки.': 'Could not read the sort history.',
      'Эта сортировка уже отменена.': 'This sort has already been undone.',
      'Файл не найден на новом месте': 'The file was not found in its new location.',
      'Путь не указан.': 'No path specified.',
    },
    zh: {
      'Укажите папку для сортировки.': '请选择要整理的文件夹。',
      'Граница размера — некорректное число.': '大小边界不是有效数字。',
      'Граница размера должна быть больше нуля.': '大小边界必须大于零。',
      'Слишком большая граница размера.': '大小边界过大。',
      'Нужна хотя бы одна граница размера.': '至少需要一个大小边界。',
      'На месте папки назначения находится файл': '目标文件夹的位置已存在一个文件。',
      'Файл исчез во время сортировки': '整理过程中文件消失了。',
      'Нет доступа (файл занят другой программой?)': '没有访问权限（文件可能正被其他程序使用）。',
      'Файл не найден': '找不到文件。',
      'Некорректный идентификатор сортировки.': '无效的整理记录 ID。',
      'Запись о сортировке не найдена.': '找不到整理记录。',
      'Не удалось прочитать историю сортировки.': '无法读取整理历史。',
      'Эта сортировка уже отменена.': '这次整理已经撤销。',
      'Файл не найден на новом месте': '在新位置找不到该文件。',
      'Путь не указан.': '未指定路径。',
    },
  };

  const BACKEND_PATTERNS = [
    {
      re: /^Папка не найдена: ([\s\S]+)$/,
      en: (m) => `Folder not found: ${m[1]}`,
      zh: (m) => `找不到文件夹：${m[1]}`,
    },
    {
      re: /^Некорректный путь: ([\s\S]+)$/,
      en: (m) => `Invalid path: ${m[1]}`,
      zh: (m) => `无效路径：${m[1]}`,
    },
    {
      re: /^Это не папка: ([\s\S]+)$/,
      en: (m) => `This is not a folder: ${m[1]}`,
      zh: (m) => `这不是文件夹：${m[1]}`,
    },
    {
      re: /^Нет доступа к папке: ([\s\S]+)$/,
      en: (m) => `Access denied: ${m[1]}`,
      zh: (m) => `无法访问文件夹：${m[1]}`,
    },
    {
      re: /^Не удалось открыть папку: ([\s\S]+)$/,
      en: (m) => `Could not open the folder: ${m[1]}`,
      zh: (m) => `无法打开文件夹：${m[1]}`,
    },
    {
      re: /^Не удалось создать папку данных: ([\s\S]+)$/,
      en: (m) => `Could not create the data folder: ${m[1]}`,
      zh: (m) => `无法创建数据文件夹：${m[1]}`,
    },
    {
      re: /^Не удалось создать папку истории: ([\s\S]+)$/,
      en: (m) => `Could not create the history folder: ${m[1]}`,
      zh: (m) => `无法创建历史记录文件夹：${m[1]}`,
    },
    {
      re: /^Не удалось создать папку: ([\s\S]+)$/,
      en: (m) => `Could not create the folder: ${m[1]}`,
      zh: (m) => `无法创建文件夹：${m[1]}`,
    },
    {
      re: /^Не удалось сохранить файл: ([\s\S]+)$/,
      en: (m) => `Could not save the file: ${m[1]}`,
      zh: (m) => `无法保存文件：${m[1]}`,
    },
    {
      re: /^Не удалось записать файл: ([\s\S]+)$/,
      en: (m) => `Could not write the file: ${m[1]}`,
      zh: (m) => `无法写入文件：${m[1]}`,
    },
    {
      re: /^Не удалось открыть Проводник: ([\s\S]+)$/,
      en: (m) => `Could not open Explorer: ${m[1]}`,
      zh: (m) => `无法打开资源管理器：${m[1]}`,
    },
    {
      re: /^Не удалось открыть Finder: ([\s\S]+)$/,
      en: (m) => `Could not open Finder: ${m[1]}`,
      zh: (m) => `无法打开访达：${m[1]}`,
    },
    {
      re: /^Не удалось открыть файловый менеджер: ([\s\S]+)$/,
      en: (m) => `Could not open the file manager: ${m[1]}`,
      zh: (m) => `无法打开文件管理器：${m[1]}`,
    },
    {
      re: /^Слишком много границ — максимум (\d+)\.$/,
      en: (m) => `Too many bounds — maximum ${m[1]}.`,
      zh: (m) => `边界太多，最多 ${m[1]} 个。`,
    },
  ];

  function localizeBackendError(message) {
    const text = String(message == null ? '' : message);
    if (!text || state.lang === 'ru') return text;
    const exact = BACKEND_EXACT[state.lang];
    if (exact && exact[text]) return exact[text];
    for (const pattern of BACKEND_PATTERNS) {
      const match = text.match(pattern.re);
      if (match && pattern[state.lang]) return pattern[state.lang](match);
    }
    return text;
  }

  // ======================================================================
  //  Состояние и элементы
  // ======================================================================

  const state = {
    lang: 'en',
    folder: '',
    thresholds: [1, 10, 50, 100, 500],
    options: { skip_unfinished: true, skip_hidden: true },
    presets: FALLBACK_PRESETS,
    quick: [],
    drives: [],
    scan: null,
    scanning: false,
    scanError: '',
    scanToken: 0,
    expanded: new Set(),
    filter: '',
    history: [],
    lastResult: null,
    sorting: false,
    undoing: false,
  };

  const pickerState = {
    path: '',
    parent: null,
    dirs: [],
    loading: false,
    error: '',
    errorPath: '',
    loaded: false,
  };

  const el = {};

  function cacheElements() {
    el.folderInput = $('#folderInput');
    el.folderApply = $('#folderApply');
    el.quickRow = $('#quickRow');
    el.pickBtn = $('#pickBtn');
    el.openBtn = $('#openBtn');
    el.presetRow = $('#presetRow');
    el.customBadge = $('#customBadge');
    el.thresholdChips = $('#thresholdChips');
    el.addThresholdForm = $('#addThresholdForm');
    el.addThresholdInput = $('#addThresholdInput');
    el.bucketPreview = $('#bucketPreview');
    el.optUnfinished = $('#optUnfinished');
    el.optHidden = $('#optHidden');
    el.themeBtn = $('#themeBtn');
    el.langBtn = $('#langBtn');
    el.langCode = $('#langCode');
    el.langMenu = $('#langMenu');
    el.lastResult = $('#lastResult');
    el.resultsTitle = $('#resultsTitle');
    el.resultsSub = $('#resultsSub');
    el.rescanBtn = $('#rescanBtn');
    el.sortBtn = $('#sortBtn');
    el.sortBtnIcon = $('#sortBtnIcon');
    el.sortBtnText = $('#sortBtnText');
    el.resultsBody = $('#resultsBody');
    el.scanOverlay = $('#scanOverlay');
    el.historyList = $('#historyList');
    el.historyHint = $('#historyHint');
    el.confirmModal = $('#confirmModal');
    el.confirmBody = $('#confirmBody');
    el.confirmOk = $('#confirmOk');
    el.pickerModal = $('#pickerModal');
    el.pickerUp = $('#pickerUp');
    el.pickerPath = $('#pickerPath');
    el.pickerGo = $('#pickerGo');
    el.pickerQuick = $('#pickerQuick');
    el.pickerList = $('#pickerList');
    el.pickerSelected = $('#pickerSelected');
    el.pickerChoose = $('#pickerChoose');
    el.toasts = $('#toasts');
  }

  // ======================================================================
  //  Язык интерфейса
  // ======================================================================

  function currentLang() {
    return storedLang() || 'en';
  }

  function storedLang() {
    try {
      const saved = localStorage.getItem('ds-lang');
      if (SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (error) { /* ignore */ }
    return null;
  }

  function applyStaticTranslations() {
    for (const node of document.querySelectorAll('[data-i18n]')) {
      node.textContent = t(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
      node.placeholder = t(node.dataset.i18nPlaceholder);
    }
    for (const node of document.querySelectorAll('[data-i18n-title]')) {
      node.title = t(node.dataset.i18nTitle);
    }
    for (const node of document.querySelectorAll('[data-i18n-aria]')) {
      node.setAttribute('aria-label', t(node.dataset.i18nAria));
    }
  }

  function updateLangButton() {
    if (!el.langBtn) return;
    el.langCode.textContent = state.lang.toUpperCase();
    const label = t('lang.title');
    el.langBtn.title = label;
    el.langBtn.setAttribute('aria-label', label);
    for (const option of el.langMenu.querySelectorAll('[data-lang]')) {
      const active = option.dataset.lang === state.lang;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-checked', String(active));
    }
  }

  function closeLangMenu() {
    if (!el.langMenu) return;
    el.langMenu.hidden = true;
    el.langBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleLangMenu() {
    const willOpen = el.langMenu.hidden;
    el.langMenu.hidden = !willOpen;
    el.langBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      const active = el.langMenu.querySelector('.lang-option.is-active');
      if (active) active.focus();
    }
  }

  function applyLanguage(lang, { persist = true } = {}) {
    const next = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
    state.lang = next;
    if (persist) {
      try { localStorage.setItem('ds-lang', next); } catch (error) { /* ignore */ }
      // Сохраняем только язык, чтобы не перезаписать остальные настройки.
      api.saveSettings({ lang: next }).catch(() => {});
    }
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : next;
    document.title = t('app.title');
    // Заголовок нативного окна тоже переводим.
    try {
      const tauri = window.__TAURI__;
      if (tauri && tauri.window && typeof tauri.window.getCurrentWindow === 'function') {
        const result = tauri.window.getCurrentWindow().setTitle(t('app.title'));
        if (result && typeof result.catch === 'function') result.catch(() => {});
      }
    } catch (error) { /* не критично */ }
    applyStaticTranslations();
    applyTheme(document.documentElement.dataset.theme || currentTheme());
    updateLangButton();

    if (!el.presetRow) return;
    renderQuick();
    renderPresets();
    renderThresholds();
    renderBucketPreview();
    renderHistory();
    renderResults();
    if (el.pickerModal && !el.pickerModal.hidden) renderPicker();
  }

  // ======================================================================
  //  Связь с ядром приложения (Tauri IPC — без сервера и браузера)
  // ======================================================================

  async function call(command, args = {}) {
    const tauri = window.__TAURI__;
    if (!tauri || !tauri.core || typeof tauri.core.invoke !== 'function') {
      throw new Error(t('error.bridge'));
    }
    try {
      return await tauri.core.invoke(command, args);
    } catch (error) {
      if (typeof error === 'string' && error) throw new Error(error);
      if (error && typeof error === 'object' && typeof error.message === 'string') throw new Error(error.message);
      throw new Error(t('error.action'));
    }
  }

  const api = {
    getSettings: () => call('get_settings'),
    saveSettings: (data) => call('save_settings', data),
    getLocations: () => call('get_locations'),
    getHistory: () => call('get_history'),
    scan: (data) => call('scan_folder', data),
    sort: (data) => call('sort_folder', data),
    undo: (id) => call('undo_session', { id }),
    browse: (path) => call('browse_folder', { path: path || null }),
    openFolder: (path) => call('open_in_explorer', { path }),
  };

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      api.saveSettings({
        folder: state.folder,
        thresholds: state.thresholds,
        options: state.options,
        lang: state.lang,
      }).catch(() => {});
    }, 350);
  }

  // ======================================================================
  //  Тосты
  // ======================================================================

  function toast(message, type = 'info', duration = 4500) {
    const icon = type === 'success' ? ICON_CHECK_CIRCLE : ICON_INFO_CIRCLE;
    const node = document.createElement('div');
    node.className = `toast toast-${type}`;
    node.setAttribute('role', type === 'error' ? 'alert' : 'status');
    node.innerHTML = `<span class="toast-ico">${icon}</span><span class="toast-msg">${esc(message)}</span><button type="button" class="toast-close" aria-label="${esc(t('toast.closeAria'))}">×</button>`;
    let timer = null;
    const remove = () => {
      if (!node.isConnected) return;
      clearTimeout(timer);
      node.classList.add('hide');
      setTimeout(() => node.remove(), 210);
    };
    node.querySelector('.toast-close').addEventListener('click', remove);
    el.toasts.appendChild(node);
    timer = setTimeout(remove, duration);
    while (el.toasts.children.length > 4) el.toasts.firstElementChild.remove();
  }

  // ======================================================================
  //  Тема
  // ======================================================================

  function currentTheme() {
    const saved = localStorage.getItem('ds-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('ds-theme', theme); } catch (error) { /* ignore */ }
    const title = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');
    el.themeBtn.title = title;
    el.themeBtn.setAttribute('aria-label', title);
    // Синхронизируем тему нативной рамки окна с темой интерфейса.
    try {
      const tauri = window.__TAURI__;
      if (tauri && tauri.window && typeof tauri.window.getCurrentWindow === 'function') {
        const result = tauri.window.getCurrentWindow().setTheme(theme);
        if (result && typeof result.catch === 'function') result.catch(() => {});
      }
    } catch (error) { /* не критично */ }
  }

  // ======================================================================
  //  Отрисовка сайдбара
  // ======================================================================

  function renderQuick() {
    const items = state.quick.filter((q) => q.exists);
    if (!items.length) {
      el.quickRow.innerHTML = '';
      return;
    }
    el.quickRow.innerHTML = items.map((q) => (
      `<button type="button" class="quick-chip${samePath(q.path, state.folder) ? ' is-active' : ''}" data-path="${esc(q.path)}" title="${esc(q.path)}">${esc(quickName(q))}</button>`
    )).join('');
  }

  function renderPresets() {
    const active = state.presets.find((p) => thresholdsEqual(p.thresholds, state.thresholds));
    el.presetRow.innerHTML = state.presets.map((p) => (
      `<button type="button" class="preset-btn${active && active.id === p.id ? ' is-active' : ''}" data-preset="${esc(p.id)}">${esc(presetName(p))}</button>`
    )).join('');
    el.customBadge.hidden = !!active;
  }

  function renderThresholds() {
    el.thresholdChips.innerHTML = state.thresholds.map((value, index) => {
      const text = niceMbLocalized(value);
      const width = Math.max(26, text.length * 8 + 4);
      const aria = t('threshold.aria', { index: index + 1, value: text });
      const removeAria = t('threshold.removeAria', { value: text });
      return `<span class="threshold-chip">
        <input type="text" inputmode="decimal" value="${esc(text)}" data-thr-input="${index}" aria-label="${esc(aria)}" autocomplete="off" spellcheck="false" style="width:${width}px">
        <span class="unit">${esc(t('threshold.unit'))}</span>
        <button type="button" class="thr-remove" data-thr-remove="${index}" aria-label="${esc(removeAria)}" title="${esc(t('threshold.removeTitle'))}">${ICON_X}</button>
      </span>`;
    }).join('');
  }

  function renderBucketPreview() {
    el.bucketPreview.innerHTML = buildBuckets(state.thresholds).map((b) => (
      `<span class="preview-pill"><span class="preview-dot" style="background:${bucketColor(b.index)}"></span>${esc(b.name)}</span>`
    )).join('');
  }

  // ======================================================================
  //  История
  // ======================================================================

  function renderHistory() {
    if (!state.history.length) {
      el.historyHint.textContent = '';
      el.historyList.innerHTML = `<div class="history-empty">${esc(t('history.empty'))}</div>`;
      return;
    }
    el.historyHint.textContent = t('history.total', { n: fmtNum(state.history.length) });
    el.historyList.innerHTML = `<div class="history-list">${state.history.map((item) => {
      const undone = !!item.undone_at;
      let action = '';
      if (item.can_undo) {
        action = `<button type="button" class="btn btn-soft btn-sm" data-undo="${esc(item.id)}" title="${esc(t('history.undoTitle'))}">${ICON_UNDO}<span>${esc(t('history.undo'))}</span></button>`;
      } else if (undone) {
        action = `<span class="badge badge-muted">${esc(t('history.undone'))}</span>`;
      }
      const statusBadge = undone ? '' : `<span class="badge badge-success">${esc(t('history.done'))}</span>`;
      const restoredNote = undone && item.restored
        ? esc(t('history.restored', { files: fmtFiles(item.restored) }))
        : '';
      return `<div class="history-item${undone ? ' is-undone' : ''}">
        <div class="hist-icon">${ICON_CLOCK}</div>
        <div class="hist-main">
          <div class="hist-title">${fmtFiles(item.moved_count)} · ${formatSize(item.moved_size)} ${statusBadge}</div>
          <div class="hist-sub" title="${esc(item.folder)}"><span class="mono">${esc(item.folder)}</span> · ${esc(formatDate(item.timestamp))}${restoredNote}</div>
        </div>
        <div class="hist-action">${action}</div>
      </div>`;
    }).join('')}</div>`;
  }

  async function refreshHistory() {
    try {
      const items = await api.getHistory();
      state.history = items || [];
    } catch (error) { /* оставляем прежнюю историю */ }
    renderHistory();
  }

  // ======================================================================
  //  Предпросмотр и баннер результата
  // ======================================================================

  function skeletonHTML() {
    return `<div class="skeleton">
      <div class="sk-row"><span class="sk sk-tile"></span><span class="sk sk-tile"></span><span class="sk sk-tile"></span></div>
      <span class="sk sk-bar"></span><span class="sk sk-bar"></span><span class="sk sk-bar"></span><span class="sk sk-bar short"></span>
    </div>`;
  }

  function fileRowHTML(file) {
    const ext = extInfo(file.name);
    const renamed = file.renamed
      ? `<span class="file-arrow">→</span><span class="file-target" title="${esc(t('file.renamedTitle'))}">${esc(file.target_name)}</span>`
      : '';
    return `<div class="file-row">
      <span class="ext-badge ext-${ext.cls}">${ext.label}</span>
      <span class="file-title" title="${esc(file.name)}"><span class="file-orig">${esc(file.name)}</span>${renamed}</span>
      <span class="file-size">${formatSize(file.size)}</span>
    </div>`;
  }

  function renderBucketsHTML(scan) {
    const query = state.filter.trim().toLowerCase();
    const parts = [];
    for (const bucket of scan.buckets) {
      if (bucket.count === 0) continue;
      const files = query
        ? bucket.files.filter((f) => f.name.toLowerCase().includes(query) || f.target_name.toLowerCase().includes(query))
        : bucket.files;
      if (query && files.length === 0) continue;
      const color = bucketColor(bucket.index);
      const share = scan.total_size > 0 ? (bucket.total_size / scan.total_size) * 100 : 0;
      const pctLabel = share > 0 && share < 1 ? '&lt;1%' : `${Math.round(share)}%`;
      const open = state.expanded.has(bucket.name) || !!query;
      parts.push(`<div class="bucket${open ? ' is-open' : ''}">
        <button type="button" class="bucket-head" data-bucket-toggle="${esc(bucket.name)}" aria-expanded="${open}">
          <span class="bucket-icon" style="--c:${color}">${ICON_FOLDER}</span>
          <span class="bucket-main">
            <span class="bucket-name">${esc(bucket.name)}</span>
            <span class="bucket-meta">${fmtFiles(bucket.count)} · ${formatSize(bucket.total_size)}</span>
          </span>
          <span class="bucket-bar-wrap"><span class="bucket-bar" style="width:${Math.max(share, 2).toFixed(1)}%;background:${color}"></span></span>
          <span class="bucket-pct">${pctLabel}</span>
          ${ICON_CHEVRON}
        </button>
        <div class="bucket-files"${open ? '' : ' hidden'}>
          ${files.map(fileRowHTML).join('')}
          ${query && files.length < bucket.files.length ? `<div class="files-note">${esc(t('results.shown', { shown: fmtNum(files.length), total: fmtNum(bucket.files.length) }))}</div>` : ''}
        </div>
      </div>`);
    }
    if (!parts.length) {
      return `<div class="empty" style="padding:30px 16px 22px">
        <div class="empty-art">${ICON_SEARCH_BIG}</div>
        <h3>${esc(t('results.noMatchesTitle'))}</h3>
        <p>${esc(t('results.noMatchesText', { query: state.filter.trim() }))}</p>
      </div>`;
    }
    return parts.join('');
  }

  function renderSkipped(skipped) {
    const counts = {};
    for (const item of skipped) counts[item.reason] = (counts[item.reason] || 0) + 1;
    const parts = [];
    if (counts.unfinished) parts.push(fmtUnitCount(counts.unfinished, 'skipUnfinished'));
    if (counts.hidden) parts.push(fmtUnitCount(counts.hidden, 'skipHidden'));
    if (counts.unreadable) parts.push(`${fmtNum(counts.unreadable)} ${t('skipNoAccess')}`);
    return `<details class="skipped">
      <summary>${esc(t('results.skipped', { files: fmtFiles(skipped.length) }))}${parts.length ? ` <span class="muted">— ${esc(parts.join(', '))}</span>` : ''}</summary>
      <div class="skipped-list">${skipped.map((s) => (
        `<div class="skipped-item"><span class="name" title="${esc(s.name)}">${esc(s.name)}</span><span class="reason">${esc(t('skip.reason.' + s.reason))}</span></div>`
      )).join('')}</div>
    </details>`;
  }

  function renderLastResult() {
    const r = state.lastResult;
    if (!r) {
      el.lastResult.innerHTML = '';
      return;
    }
    let title;
    if (r.moved_count > 0) title = t('banner.done', { files: fmtFiles(r.moved_count), size: formatSize(r.moved_size) });
    else if (r.failed_count > 0) title = t('banner.failedTitle');
    else title = t('banner.nothing');

    const failedHtml = r.failed_count
      ? `<details class="result-failed"${r.moved_count === 0 ? ' open' : ''}>
          <summary>${esc(t('banner.failedSummary', { files: fmtFiles(r.failed_count) }))}</summary>
          <ul>${r.failed.map((f) => `<li><b>${esc(f.name)}</b> — ${esc(localizeBackendError(f.error))}</li>`).join('')}</ul>
        </details>`
      : '';
    const warn = r.failed_count > 0;
    el.lastResult.innerHTML = `<div class="banner${warn ? ' banner-warn' : ''}">
      <div class="banner-icon">${warn ? ICON_ALERT : ICON_CHECK_BIG}</div>
      <div class="banner-main">
        <div class="banner-title">${esc(title)}</div>
        <div class="banner-sub">${esc(t('banner.folderPrefix'))}<span class="mono">${esc(r.folder)}</span>${r.moved_count > 0 ? esc(t('banner.folderSuffix')) : ''}</div>
        ${failedHtml}
      </div>
      <div class="banner-actions">
        ${r.undo_available ? `<button type="button" class="btn btn-soft btn-sm" data-undo="${esc(r.id)}">${ICON_UNDO}<span>${esc(t('banner.undo'))}</span></button>` : ''}
        <button type="button" class="btn btn-dismiss icon-btn" data-dismiss-banner aria-label="${esc(t('banner.dismissAria'))}" title="${esc(t('banner.dismissTitle'))}">×</button>
      </div>
    </div>`;
  }

  function updateHeaderControls() {
    const scan = state.scan;
    el.sortBtn.disabled = !(scan && scan.total_files > 0 && !state.scanning && !state.sorting && !state.scanError);
    el.sortBtn.classList.toggle('is-busy', state.sorting);
    if (state.sorting) {
      el.sortBtnIcon.innerHTML = '<span class="btn-spinner"></span>';
      el.sortBtnText.textContent = t('results.sorting');
    } else {
      el.sortBtnIcon.innerHTML = ICON_SORT;
      el.sortBtnText.textContent = scan && scan.total_files > 0
        ? t('results.sortN', { files: fmtFiles(scan.total_files) })
        : t('results.sort');
    }
    el.rescanBtn.disabled = state.scanning;
    el.rescanBtn.classList.toggle('is-busy', state.scanning);
    if (document.activeElement !== el.folderInput) el.folderInput.value = state.folder;
    for (const chip of el.quickRow.querySelectorAll('.quick-chip')) {
      chip.classList.toggle('is-active', samePath(chip.dataset.path, state.folder));
    }
  }

  function renderResults() {
    renderLastResult();
    const scan = state.scan;
    const errorText = state.scanError === 'no-folder'
      ? t('toast.noFolderSelected')
      : localizeBackendError(state.scanError);

    if (state.scanError) {
      el.resultsSub.innerHTML = `<span>${esc(t('results.unavailable'))}</span>`;
    } else if (!scan) {
      el.resultsSub.innerHTML = `<span>${esc(t('results.loading'))}</span>`;
    } else {
      el.resultsSub.innerHTML = `<span class="path-text">${esc(scan.folder)}</span>${state.scanning ? `<span class="scan-status"><span class="dot-spinner"></span>${esc(t('results.updating'))}</span>` : ''}`;
    }

    el.scanOverlay.hidden = !(state.scanning && scan && !state.scanError);

    if (state.scanError) {
      el.resultsBody.innerHTML = `<div class="empty error-state">
        <div class="empty-art error-art">${ICON_ALERT_BIG}</div>
        <h3>${esc(t('results.errorTitle'))}</h3>
        <p>${esc(errorText)}</p>
        <button type="button" class="btn btn-soft" data-action="pick">${esc(t('results.chooseOther'))}</button>
      </div>`;
    } else if (!scan) {
      el.resultsBody.innerHTML = skeletonHTML();
    } else if (scan.total_files === 0) {
      let html = `<div class="empty">
        <div class="empty-art">${ICON_EMPTY_BIG}</div>
        <h3>${esc(scan.skipped.length ? t('results.emptyFilteredTitle') : t('results.emptyTitle'))}</h3>
        <p>${esc(scan.skipped.length ? t('results.emptyFilteredText') : t('results.emptyText'))}</p>
      </div>`;
      if (scan.skipped.length) html += renderSkipped(scan.skipped);
      el.resultsBody.innerHTML = html;
    } else {
      const nonEmpty = scan.buckets.filter((b) => b.count > 0);
      let renamedCount = 0;
      for (const bucket of scan.buckets) {
        for (const file of bucket.files) if (file.renamed) renamedCount += 1;
      }
      const toolbarInfo = renamedCount > 0
        ? `${t('results.renamedPrefix')}${fmtFiles(renamedCount)} ${pluralUnit(renamedCount, 'get')} ${t('results.renamedSuffix')}`
        : t('results.clickFolder');
      el.resultsBody.innerHTML = `
        <div class="stats">
          <div class="stat"><span class="stat-ico ico-files">${ICON_FILES}</span><div><div class="stat-label">${esc(t('results.statsFiles'))}</div><div class="stat-value">${fmtNum(scan.total_files)}</div></div></div>
          <div class="stat"><span class="stat-ico ico-size">${ICON_SIZE}</span><div><div class="stat-label">${esc(t('results.statsSize'))}</div><div class="stat-value">${formatSize(scan.total_size)}</div></div></div>
          <div class="stat"><span class="stat-ico ico-folders">${ICON_FOLDERS}</span><div><div class="stat-label">${esc(t('results.statsFolders'))}</div><div class="stat-value">${fmtNum(nonEmpty.length)}</div></div></div>
        </div>
        <div class="files-toolbar">
          <div class="toolbar-info">${esc(toolbarInfo)}</div>
          <label class="search-box">${ICON_SEARCH}<input id="fileSearch" type="text" placeholder="${esc(t('results.searchPlaceholder'))}" value="${esc(state.filter)}" aria-label="${esc(t('results.searchAria'))}" autocomplete="off" spellcheck="false"></label>
        </div>
        <div class="bucket-list" id="bucketList">${renderBucketsHTML(scan)}</div>
        ${scan.skipped.length ? renderSkipped(scan.skipped) : ''}`;
    }
    updateHeaderControls();
  }

  // ======================================================================
  //  Сканирование и смена папки
  // ======================================================================

  async function scan() {
    if (!state.folder) {
      state.scan = null;
      state.scanError = 'no-folder';
      renderResults();
      return;
    }
    const token = ++state.scanToken;
    state.scanning = true;
    state.scanError = '';
    renderResults();
    try {
      const result = await api.scan({
        folder: state.folder,
        thresholds: state.thresholds,
        options: state.options,
      });
      if (token !== state.scanToken) return;
      state.scan = result;
      state.expanded = new Set(result.total_files <= 16 ? result.buckets.filter((b) => b.count > 0).map((b) => b.name) : []);
    } catch (error) {
      if (token !== state.scanToken) return;
      state.scan = null;
      state.scanError = error.message;
    } finally {
      if (token === state.scanToken) {
        state.scanning = false;
        renderResults();
      }
    }
  }

  function setFolder(path) {
    const value = String(path || '').trim();
    if (!value) {
      toast(t('toast.folderRequired'), 'error');
      return;
    }
    if (normalizePath(value) === normalizePath(state.folder)) {
      el.folderInput.value = state.folder;
      renderQuick();
      return;
    }
    state.folder = value;
    el.folderInput.value = value;
    state.filter = '';
    state.scan = null;
    state.scanError = '';
    state.expanded = new Set();
    renderQuick();
    updateHeaderControls();
    scheduleSave();
    scan();
  }

  function applyFolderInput({ force = false } = {}) {
    const value = el.folderInput.value.trim();
    if (!value) {
      toast(t('toast.folderRequired'), 'error');
      el.folderInput.value = state.folder;
      return;
    }
    if (normalizePath(value) === normalizePath(state.folder)) {
      el.folderInput.value = state.folder;
      if (force) scan();
      return;
    }
    setFolder(value);
  }

  async function openCurrentFolder() {
    if (!state.folder) return;
    try {
      await api.openFolder(state.folder);
    } catch (error) {
      toast(localizeBackendError(error.message), 'error');
    }
  }

  // ======================================================================
  //  Пороги
  // ======================================================================

  function setThresholds(values) {
    let list;
    try {
      list = normalizeThresholdsClient(values);
    } catch (error) {
      toast(error.message, 'error');
      renderThresholds();
      return;
    }
    if (list.length < 1) {
      toast(t('toast.oneBound'), 'error');
      renderThresholds();
      return;
    }
    if (list.length > MAX_THRESHOLDS) {
      toast(t('toast.maxBounds', { max: MAX_THRESHOLDS }), 'error');
      renderThresholds();
      return;
    }
    if (thresholdsEqual(list, state.thresholds)) {
      renderThresholds();
      return;
    }
    state.thresholds = list;
    renderPresets();
    renderThresholds();
    renderBucketPreview();
    scheduleSave();
    scan();
  }

  function addThreshold() {
    const raw = el.addThresholdInput.value.trim();
    if (!raw) {
      el.addThresholdInput.classList.remove('shake');
      void el.addThresholdInput.offsetWidth;
      el.addThresholdInput.classList.add('shake');
      el.addThresholdInput.focus();
      return;
    }
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      toast(t('toast.boundPositive'), 'error');
      el.addThresholdInput.select();
      return;
    }
    if (value > 1000000) {
      toast(t('toast.boundTooBig'), 'error');
      return;
    }
    const rounded = Math.round(value * 10000) / 10000;
    if (state.thresholds.some((v) => Math.abs(v - rounded) < 1e-9)) {
      toast(t('toast.boundExists', { value: niceMbLocalized(rounded) }), 'info');
      el.addThresholdInput.select();
      return;
    }
    if (state.thresholds.length >= MAX_THRESHOLDS) {
      toast(t('toast.maxBoundsShort', { max: MAX_THRESHOLDS }), 'error');
      return;
    }
    const next = [...state.thresholds, rounded];
    el.addThresholdInput.value = '';
    setThresholds(next);
  }

  function updateThreshold(index, raw) {
    const text = String(raw).trim().replace(',', '.');
    const value = Number(text);
    if (!text || !Number.isFinite(value) || value <= 0) {
      toast(t('toast.boundPositiveShort'), 'error');
      renderThresholds();
      return;
    }
    const next = [...state.thresholds];
    next[index] = value;
    if (thresholdsEqual(next, state.thresholds)) {
      renderThresholds();
      return;
    }
    setThresholds(next);
  }

  function removeThreshold(index) {
    if (state.thresholds.length <= 1) {
      toast(t('toast.oneBound'), 'error');
      const chip = el.thresholdChips.querySelector('.threshold-chip');
      if (chip) {
        chip.classList.remove('shake');
        void chip.offsetWidth;
        chip.classList.add('shake');
      }
      return;
    }
    const next = state.thresholds.filter((_, i) => i !== index);
    setThresholds(next);
  }

  // ======================================================================
  //  Модальные окна
  // ======================================================================

  function openModal(modal) {
    modal.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeModal(modal) {
    modal.hidden = true;
    const anyOpen = Array.from(document.querySelectorAll('.modal-backdrop')).some((m) => !m.hidden);
    if (!anyOpen) document.body.classList.remove('modal-open');
  }

  function closeAllModals() {
    closeModal(el.confirmModal);
    closeModal(el.pickerModal);
  }

  function openConfirm() {
    const scan = state.scan;
    if (!scan || scan.total_files === 0 || state.scanning || state.sorting) return;
    const nonEmpty = scan.buckets.filter((b) => b.count > 0);
    let renamed = 0;
    for (const bucket of scan.buckets) for (const file of bucket.files) if (file.renamed) renamed += 1;
    const files = fmtFiles(scan.total_files);
    el.confirmBody.innerHTML = `
      <p class="confirm-summary">${t('confirm.summary', { files, size: formatSize(scan.total_size), folders: fmtFolders(nonEmpty.length) })}</p>
      <div class="confirm-path">${ICON_FOLDER_SM}<span class="mono">${esc(scan.folder)}</span></div>
      <div class="confirm-buckets">
        ${nonEmpty.map((b) => `<div class="confirm-bucket"><span class="dot" style="background:${bucketColor(b.index)}"></span><span class="name">${esc(b.name)}</span><span class="meta">${fmtFiles(b.count)} · ${formatSize(b.total_size)}</span></div>`).join('')}
      </div>
      ${renamed ? `<div class="confirm-note">${ICON_INFO}<span>${esc(t('confirm.renamed', { files: fmtFiles(renamed), verb: pluralUnit(renamed, 'get') }))}</span></div>` : ''}
      <div class="confirm-note">${ICON_SHIELD}<span>${esc(t('confirm.safety'))}</span></div>`;
    el.confirmOk.disabled = false;
    el.confirmOk.textContent = t('confirm.move', { files });
    openModal(el.confirmModal);
    setTimeout(() => el.confirmOk.focus(), 60);
  }

  // ======================================================================
  //  Сортировка и отмена
  // ======================================================================

  async function doSort() {
    if (state.sorting || !state.scan) return;
    state.sorting = true;
    el.confirmOk.disabled = true;
    el.confirmOk.textContent = t('confirm.moving');
    updateHeaderControls();
    try {
      const result = await api.sort({
        folder: state.folder,
        thresholds: state.thresholds,
        options: state.options,
      });
      closeModal(el.confirmModal);
      state.lastResult = result;
      if (result.moved_count > 0) {
        toast(t('toast.done', { files: fmtFiles(result.moved_count), size: formatSize(result.moved_size) }), 'success');
        if (result.failed_count > 0) {
          toast(t('toast.failedSome', { files: fmtFiles(result.failed_count) }), 'error');
        }
      } else if (result.failed_count > 0) {
        toast(t('toast.failedAll'), 'error');
      } else {
        toast(t('toast.nothing'), 'info');
      }
      await Promise.all([scan(), refreshHistory()]);
    } catch (error) {
      toast(localizeBackendError(error.message), 'error');
    } finally {
      state.sorting = false;
      el.confirmOk.disabled = false;
      if (state.scan) el.confirmOk.textContent = t('confirm.move', { files: fmtFiles(state.scan.total_files) });
      updateHeaderControls();
    }
  }

  async function undoSort(id) {
    if (state.undoing || !id) return;
    state.undoing = true;
    try {
      const r = await api.undo(id);
      if (r.failed_count > 0) {
        if (r.restored > 0) {
          toast(t('toast.undoPartial', {
            restored: fmtFiles(r.restored),
            failed: fmtFiles(r.failed_count),
            error: localizeBackendError(r.failed[0].error),
          }), 'error', 7000);
        } else {
          toast(t('toast.undoFailed', { error: localizeBackendError(r.failed[0].error) }), 'error', 7000);
        }
      } else if (r.restored > 0) {
        toast(t('toast.undone', {
          files: fmtFiles(r.restored),
          size: formatSize(r.summary.moved_size || 0),
        }), 'success');
      } else {
        toast(t('toast.noneToRestore'), 'info');
      }
      if (state.lastResult && state.lastResult.id === id) state.lastResult = null;
      await Promise.all([scan(), refreshHistory()]);
    } catch (error) {
      toast(localizeBackendError(error.message), 'error');
    } finally {
      state.undoing = false;
    }
  }

  // ======================================================================
  //  Выбор папки
  // ======================================================================

  async function openPicker() {
    pickerState.path = '';
    pickerState.parent = null;
    pickerState.dirs = [];
    pickerState.loaded = false;
    pickerState.loading = true;
    pickerState.error = '';
    pickerState.errorPath = '';
    renderPickerSide();
    openModal(el.pickerModal);
    renderPicker();
    await pickerBrowse(state.folder || null, { fallback: true });
    setTimeout(() => { try { el.pickerPath.focus(); el.pickerPath.select(); } catch (error) { /* ignore */ } }, 80);
  }

  async function pickerBrowse(path, { fallback = false } = {}) {
    pickerState.loading = true;
    pickerState.error = '';
    renderPicker();
    try {
      const res = await api.browse(path || null);
      pickerState.path = res.path;
      pickerState.parent = res.parent;
      pickerState.dirs = res.dirs || [];
      pickerState.loaded = true;
      pickerState.errorPath = '';
    } catch (error) {
      if (fallback && !pickerState.loaded) {
        pickerState.loading = false;
        return pickerBrowse(null, { fallback: false });
      }
      pickerState.error = error.message;
      pickerState.errorPath = path || '';
    }
    pickerState.loading = false;
    renderPicker();
    return undefined;
  }

  function renderPickerSide() {
    const items = [];
    if (state.quick.some((q) => q.exists)) {
      items.push(`<div class="picker-side-title">${esc(t('picker.quick'))}</div>`);
      for (const q of state.quick) {
        if (!q.exists) continue;
        const active = pickerState.loaded && samePath(q.path, pickerState.path);
        items.push(`<button type="button" class="picker-quick${active ? ' is-active' : ''}" data-picker-jump="${esc(q.path)}" title="${esc(q.path)}">${ICON_FOLDER_SM}<span>${esc(quickName(q))}</span></button>`);
      }
    }
    if (state.drives && state.drives.length) {
      items.push(`<div class="picker-side-title">${esc(t('picker.drives'))}</div>`);
      for (const drive of state.drives) {
        const active = pickerState.loaded && samePath(drive, pickerState.path);
        const label = drive.replace(/\\+$/, '');
        items.push(`<button type="button" class="picker-quick${active ? ' is-active' : ''}" data-picker-jump="${esc(drive)}">${ICON_DRIVE}<span>${esc(label)}</span></button>`);
      }
    }
    el.pickerQuick.innerHTML = items.join('');
  }

  function renderPicker() {
    el.pickerPath.value = pickerState.error && pickerState.errorPath ? pickerState.errorPath : (pickerState.path || '');
    el.pickerUp.disabled = pickerState.loading || !pickerState.parent;
    el.pickerChoose.disabled = pickerState.loading || !pickerState.loaded || !!pickerState.error;
    const selected = pickerState.loaded && !pickerState.error ? pickerState.path : '';
    el.pickerSelected.textContent = selected || t('picker.notChosen');
    el.pickerSelected.title = selected;
    renderPickerSide();

    if (pickerState.loading) {
      el.pickerList.innerHTML = `<div class="picker-msg"><span class="spinner"></span><span>${esc(t('picker.loading'))}</span></div>`;
      return;
    }
    if (pickerState.error) {
      el.pickerList.innerHTML = `<div class="picker-msg error">${ICON_ALERT}<span>${esc(localizeBackendError(pickerState.error))}</span>${pickerState.loaded ? `<button type="button" class="btn btn-soft btn-sm" data-picker-retry>${esc(t('picker.retry'))}</button>` : ''}</div>`;
      return;
    }
    if (!pickerState.dirs.length) {
      el.pickerList.innerHTML = `<div class="picker-msg">${ICON_FOLDER_BIG}<span>${t('picker.empty')}</span></div>`;
      return;
    }
    el.pickerList.innerHTML = pickerState.dirs.map((dir) => (
      `<button type="button" class="picker-item" data-picker-go="${esc(dir.path)}" title="${esc(dir.path)}">${ICON_FOLDER_SM}<span class="pick-name">${esc(dir.name)}</span>${ICON_CHEVRON_RIGHT}</button>`
    )).join('');
  }

  function pickerGoToInput() {
    const value = el.pickerPath.value.trim();
    if (!value) return;
    pickerBrowse(value, { fallback: false });
  }

  function choosePickedFolder() {
    if (!pickerState.loaded || pickerState.error) return;
    const chosen = pickerState.path;
    closeModal(el.pickerModal);
    setFolder(chosen);
  }

  // ======================================================================
  //  События
  // ======================================================================

  function bindEvents() {
    el.themeBtn.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    el.langBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleLangMenu();
    });
    el.langMenu.addEventListener('click', (event) => {
      const option = event.target.closest('[data-lang]');
      if (!option) return;
      closeLangMenu();
      if (option.dataset.lang !== state.lang) applyLanguage(option.dataset.lang);
      else el.langBtn.focus();
    });

    el.folderInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        applyFolderInput({ force: true });
        el.folderInput.blur();
      } else if (event.key === 'Escape') {
        el.folderInput.value = state.folder;
        el.folderInput.blur();
      }
    });
    el.folderInput.addEventListener('blur', () => {
      const value = el.folderInput.value.trim();
      if (value !== state.folder) applyFolderInput();
      else el.folderInput.value = state.folder;
    });
    el.folderApply.addEventListener('click', () => applyFolderInput({ force: true }));

    el.quickRow.addEventListener('click', (event) => {
      const chip = event.target.closest('.quick-chip');
      if (chip) setFolder(chip.dataset.path);
    });

    el.pickBtn.addEventListener('click', openPicker);
    el.openBtn.addEventListener('click', openCurrentFolder);

    // Пресеты
    el.presetRow.addEventListener('click', (event) => {
      const btn = event.target.closest('.preset-btn');
      if (!btn) return;
      const preset = state.presets.find((p) => String(p.id) === btn.dataset.preset);
      if (!preset) return;
      if (thresholdsEqual(preset.thresholds, state.thresholds)) return;
      setThresholds([...preset.thresholds]);
    });

    // Чипы порогов
    el.thresholdChips.addEventListener('click', (event) => {
      const removeBtn = event.target.closest('[data-thr-remove]');
      if (removeBtn) {
        removeThreshold(Number(removeBtn.dataset.thrRemove));
      }
    });
    el.thresholdChips.addEventListener('change', (event) => {
      const input = event.target.closest('[data-thr-input]');
      if (input) updateThreshold(Number(input.dataset.thrInput), input.value);
    });
    el.thresholdChips.addEventListener('keydown', (event) => {
      const input = event.target.closest('[data-thr-input]');
      if (!input) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      } else if (event.key === 'Escape') {
        input.value = niceMbLocalized(state.thresholds[Number(input.dataset.thrInput)]);
        input.blur();
      }
    });

    el.addThresholdForm.addEventListener('submit', (event) => {
      event.preventDefault();
      addThreshold();
    });

    // Параметры
    el.optUnfinished.addEventListener('change', () => {
      state.options.skip_unfinished = el.optUnfinished.checked;
      scheduleSave();
      scan();
    });
    el.optHidden.addEventListener('change', () => {
      state.options.skip_hidden = el.optHidden.checked;
      scheduleSave();
      scan();
    });

    // Кнопки в шапке результатов
    el.rescanBtn.addEventListener('click', () => scan());
    el.sortBtn.addEventListener('click', openConfirm);

    // Делегирование в теле результатов
    el.resultsBody.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-bucket-toggle]');
      if (toggle) {
        const name = toggle.dataset.bucketToggle;
        const bucket = toggle.closest('.bucket');
        const files = bucket ? bucket.querySelector('.bucket-files') : null;
        if (!bucket || !files) return;
        const willOpen = files.hidden;
        files.hidden = !willOpen;
        bucket.classList.toggle('is-open', willOpen);
        toggle.setAttribute('aria-expanded', String(willOpen));
        if (!state.filter.trim()) {
          if (willOpen) state.expanded.add(name);
          else state.expanded.delete(name);
        }
        return;
      }
      const action = event.target.closest('[data-action]');
      if (action && action.dataset.action === 'pick') openPicker();
    });

    el.resultsBody.addEventListener('input', (event) => {
      if (event.target && event.target.id === 'fileSearch') {
        state.filter = event.target.value;
        const list = document.getElementById('bucketList');
        if (list && state.scan) list.innerHTML = renderBucketsHTML(state.scan);
      }
    });

    // Глобальные действия: отмена, скрытие баннера, закрытие модалок
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.lang-wrap')) closeLangMenu();
      const undoBtn = event.target.closest('[data-undo]');
      if (undoBtn) {
        if (undoBtn.disabled || state.undoing) return;
        undoSort(undoBtn.dataset.undo);
        return;
      }
      const dismiss = event.target.closest('[data-dismiss-banner]');
      if (dismiss) {
        state.lastResult = null;
        renderLastResult();
        return;
      }
      const closeBtn = event.target.closest('[data-close]');
      if (closeBtn) {
        const modal = closeBtn.closest('.modal-backdrop');
        if (modal) closeModal(modal);
      }
    });

    // Подтверждение сортировки
    el.confirmOk.addEventListener('click', doSort);
    el.confirmModal.addEventListener('mousedown', (event) => {
      if (event.target === el.confirmModal) closeModal(el.confirmModal);
    });

    // Выбор папки
    el.pickerModal.addEventListener('mousedown', (event) => {
      if (event.target === el.pickerModal) closeModal(el.pickerModal);
    });
    el.pickerQuick.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-picker-jump]');
      if (btn) pickerBrowse(btn.dataset.pickerJump, { fallback: false });
    });
    el.pickerList.addEventListener('click', (event) => {
      const go = event.target.closest('[data-picker-go]');
      if (go) {
        pickerBrowse(go.dataset.pickerGo, { fallback: false });
        return;
      }
      const retry = event.target.closest('[data-picker-retry]');
      if (retry) pickerBrowse(pickerState.errorPath || pickerState.path || null, { fallback: !pickerState.loaded });
    });
    el.pickerUp.addEventListener('click', () => {
      if (pickerState.parent) pickerBrowse(pickerState.parent, { fallback: false });
    });
    el.pickerGo.addEventListener('click', pickerGoToInput);
    el.pickerPath.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        pickerGoToInput();
      }
    });
    el.pickerChoose.addEventListener('click', choosePickedFolder);

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (el.langMenu && !el.langMenu.hidden) closeLangMenu();
        else if (!el.confirmModal.hidden) closeModal(el.confirmModal);
        else if (!el.pickerModal.hidden) closeModal(el.pickerModal);
      }
      // Настольное приложение: без перезагрузки страницы по F5 / Ctrl+R.
      if (event.key === 'F5' || ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'r')) {
        event.preventDefault();
      }
    });

    // В полях ввода оставляем контекстное меню (вставить/копировать), в остальном месте — нет.
    document.addEventListener('contextmenu', (event) => {
      if (!event.target.closest('input, textarea')) event.preventDefault();
    });
  }

  // ======================================================================
  //  Инициализация
  // ======================================================================

  async function init() {
    cacheElements();
    state.lang = currentLang();
    applyTheme(currentTheme());
    applyLanguage(state.lang, { persist: false });
    bindEvents();

    let loaded = false;
    try {
      const [settingsRes, locationsRes, historyItems] = await Promise.all([
        api.getSettings(),
        api.getLocations(),
        api.getHistory(),
      ]);
      loaded = true;
      const settings = settingsRes.settings || {};
      state.folder = settings.folder || '';
      try {
        const normalized = normalizeThresholdsClient(settings.thresholds);
        if (normalized.length) state.thresholds = normalized;
      } catch (error) { /* оставляем стандартные границы */ }
      state.options = { ...state.options, ...(settings.options || {}) };
      state.presets = Array.isArray(settingsRes.presets) && settingsRes.presets.length ? settingsRes.presets : FALLBACK_PRESETS;
      state.quick = locationsRes.quick || [];
      state.drives = locationsRes.drives || [];
      state.history = historyItems || [];
      // Язык из настроек используем, только если пользователь ещё не выбирал его в этом окне.
      if (!storedLang() && SUPPORTED_LANGS.includes(settings.lang) && settings.lang !== state.lang) {
        applyLanguage(settings.lang, { persist: false });
      }
    } catch (error) {
      state.scan = null;
      state.scanError = error.message;
      toast(localizeBackendError(error.message), 'error', 7000);
    }

    el.folderInput.value = state.folder;
    el.optUnfinished.checked = !!state.options.skip_unfinished;
    el.optHidden.checked = !!state.options.skip_hidden;

    renderQuick();
    renderPresets();
    renderThresholds();
    renderBucketPreview();
    renderHistory();

    if (loaded) {
      await scan();
    } else {
      renderResults();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
