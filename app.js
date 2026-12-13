(() => {
  const STORAGE_KEY = 'passport_form_editor_v1';

  const DEFAULTS = {
    d2_office: 'আঞ্চলিক পাসপোর্ট অফিস, ভোলা।',
    d2_memo: '৫৮.০১.০০০.২০২.০৫.০০৮.১৯.২৮০',
    d2_date: '১৯ ডিসেম্বর ২০২৪ খ্রি:।'
  };

  const DOC_TITLES = {
    doc1: 'অঙ্গীকারনামা - পাসপোর্টের তথ্য সংশোধন',
    doc2: 'পিতা-মাতার অনুমতিপত্র - অপ্রাপ্ত বয়স্ক পাসপোর্ট'
  };

  let activeDoc = 'doc1';
  let fontScale = 100;
  let state = loadState();

  const tabBtns = document.querySelectorAll('.tab-btn');
  const formPanels = {
    doc1: document.getElementById('form-doc1'),
    doc2: document.getElementById('form-doc2')
  };
  const pages = {
    doc1: document.getElementById('page-doc1'),
    doc2: document.getElementById('page-doc2')
  };

  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
  const clearBtn = document.getElementById('clearBtn');
  const printBtn = document.getElementById('printBtn');
  const todayBnBtn = document.getElementById('todayBnBtn');
  const fontDecBtn = document.getElementById('fontDecBtn');
  const fontIncBtn = document.getElementById('fontIncBtn');
  const fontSizeLabel = document.getElementById('fontSizeLabel');

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULTS, ...JSON.parse(raw) };
      }
    } catch (_) {
      // Ignore storage errors
    }
    return { ...DEFAULTS };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function syncKeyToDOM(key, value, sourceEl = null) {
    const val = value ?? '';
    document.querySelectorAll(`[data-bind="${key}"]`).forEach((el) => {
      if (el === sourceEl) return;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.value = val;
      } else {
        el.textContent = val;
      }
    });
  }

  function initBindings() {
    // Populate initial values from state
    const boundElements = document.querySelectorAll('[data-bind]');
    const keys = new Set();
    boundElements.forEach((el) => keys.add(el.dataset.bind));

    keys.forEach((key) => {
      if (state[key] !== undefined) {
        syncKeyToDOM(key, state[key]);
      }
    });

    // Attach listeners
    boundElements.forEach((el) => {
      const key = el.dataset.bind;

      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.addEventListener('input', () => {
          state[key] = el.value;
          syncKeyToDOM(key, el.value, el);
          saveState();
        });
      } else if (el.isContentEditable) {
        // Keep inline editable fields single-line & plain text
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            el.blur();
          }
        });

        el.addEventListener('paste', (e) => {
          e.preventDefault();
          const text = (e.clipboardData || window.clipboardData)
            .getData('text/plain')
            .replace(/\r?\n/g, ' ');
          document.execCommand('insertText', false, text);
        });

        el.addEventListener('input', () => {
          const val = el.textContent;
          state[key] = val;
          syncKeyToDOM(key, val, el);
          saveState();
        });
      }
    });
  }

  function switchDoc(docId) {
    activeDoc = docId;

    tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.doc === docId;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    Object.entries(formPanels).forEach(([id, panel]) => {
      panel.classList.toggle('hidden', id !== docId);
    });

    Object.entries(pages).forEach(([id, page]) => {
      page.classList.toggle('active-doc', id === docId);
    });

    document.title = DOC_TITLES[docId] || 'পাসপোর্ট ফর্ম এডিটর';
  }

  function toBengaliDigits(num) {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(num).replace(/\d/g, (d) => bnDigits[Number(d)]);
  }

  function getTodayBengaliDate() {
    const bnMonths = [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ];
    const now = new Date();
    const day = toBengaliDigits(now.getDate());
    const month = bnMonths[now.getMonth()];
    const year = toBengaliDigits(now.getFullYear());
    return `${day} ${month} ${year} খ্রি:।`;
  }

  function applyFontScale() {
    document.documentElement.style.setProperty('--doc-scale', (fontScale / 100).toFixed(2));
    fontSizeLabel.textContent = `${fontScale}%`;
  }

  // Event listeners
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchDoc(btn.dataset.doc));
  });

  toggleSidebarBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
  });

  fontDecBtn.addEventListener('click', () => {
    fontScale = Math.max(85, fontScale - 5);
    applyFontScale();
  });

  fontIncBtn.addEventListener('click', () => {
    fontScale = Math.min(115, fontScale + 5);
    applyFontScale();
  });

  todayBnBtn.addEventListener('click', () => {
    const todayStr = getTodayBengaliDate();
    state.d2_date = todayStr;
    syncKeyToDOM('d2_date', todayStr);
    saveState();
  });

  clearBtn.addEventListener('click', () => {
    const prefix = activeDoc === 'doc1' ? 'd1_' : 'd2_';
    const label = activeDoc === 'doc1' ? 'অঙ্গীকারনামার' : 'অনুমতিপত্রের';

    if (!confirm(`আপনি কি ${label} সব লেখা মুছে ফেলতে চান?`)) {
      return;
    }

    const keys = new Set();
    document.querySelectorAll(`[data-bind^="${prefix}"]`).forEach((el) => {
      keys.add(el.dataset.bind);
    });

    keys.forEach((key) => {
      const resetVal = DEFAULTS[key] !== undefined ? DEFAULTS[key] : '';
      state[key] = resetVal;
      syncKeyToDOM(key, resetVal);
    });

    saveState();
  });

  printBtn.addEventListener('click', () => {
    window.print();
  });

  // Keyboard shortcut Ctrl+P works natively, ensure title is synced
  initBindings();
  switchDoc('doc1');
  applyFontScale();
})();
