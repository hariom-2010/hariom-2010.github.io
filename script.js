// Hariom Multi-Function Calculator Logic
(function () {
  const display = document.getElementById('display');
  const expressionLine = document.getElementById('expressionLine');
  const memoryBadge = document.getElementById('memoryBadge');
  const angleToggle = document.getElementById('angleToggle');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const calcPanel = document.getElementById('calcPanel');
  const sciKeys = document.getElementById('sciKeys');
  const converterPanel = document.getElementById('converterPanel');
  const historyPanel = document.getElementById('historyPanel');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  // Unit converter elements
  const convCategory = document.getElementById('convCategory');
  const convValue = document.getElementById('convValue');
  const convFrom = document.getElementById('convFrom');
  const convTo = document.getElementById('convTo');
  const convResult = document.getElementById('convResult');
  const convSwap = document.getElementById('convSwap');
  const useConvResult = document.getElementById('useConvResult');

  const HISTORY_KEY = 'hariom_calc_history_v1';
  let angleMode = 'DEG';
  let memory = 0;
  let lastAnswer = 0;
  let justEvaluated = false;
  let history = loadHistory();

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
    } catch {
      // ignore storage quota errors
    }
  }

  function setDisplay(val) {
    display.value = String(val);
  }

  function setExpression(text) {
    expressionLine.textContent = text || '';
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) throw new Error('Math error');
    const rounded = Math.round((num + Number.EPSILON) * 1e12) / 1e12;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  function updateMemoryBadge() {
    if (memory !== 0) {
      memoryBadge.hidden = false;
      memoryBadge.title = 'Memory: ' + memory;
    } else {
      memoryBadge.hidden = true;
    }
  }

  function appendValue(val) {
    const operators = ['+', '−', '-', '×', '*', '÷', '/', '^', 'mod'];
    if (display.value === 'Error' || display.value === 'NaN') {
      setDisplay('0');
      justEvaluated = false;
    }
    if (justEvaluated && !operators.includes(val) && val !== ')') {
      setDisplay(val === '.' ? '0.' : val);
      setExpression('');
      justEvaluated = false;
      return;
    }
    justEvaluated = false;
    if (display.value === '0' && val !== '.' && !operators.includes(val)) {
      setDisplay(val);
    } else {
      setDisplay(display.value + val);
    }
  }

  function appendFunc(fnToken) {
    if (display.value === '0' || display.value === 'Error' || justEvaluated) {
      setDisplay(fnToken);
      setExpression('');
      justEvaluated = false;
    } else {
      setDisplay(display.value + fnToken);
    }
  }

  function clearDisplay() {
    setDisplay('0');
    setExpression('');
    justEvaluated = false;
  }

  function deleteLast() {
    if (display.value === 'Error' || justEvaluated) {
      clearDisplay();
      return;
    }
    if (display.value.endsWith('mod')) {
      const next = display.value.slice(0, -3);
      setDisplay(next || '0');
      return;
    }
    if (display.value.length <= 1) {
      setDisplay('0');
      return;
    }
    setDisplay(display.value.slice(0, -1));
  }

  function togglePlusMinus() {
    const expr = display.value;
    if (expr === '0' || expr === 'Error') return;
    const match = expr.match(/(-?\d+(\.\d+)?)$/);
    if (!match) return;
    const num = match[0];
    const start = match.index;
    const flipped = String(Number(num) * -1);
    setDisplay(expr.slice(0, start) + flipped);
    justEvaluated = false;
  }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) throw new Error('Invalid factorial');
    if (n > 170) throw new Error('Overflow');
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  function toRadians(x) {
    return angleMode === 'DEG' ? (x * Math.PI) / 180 : x;
  }

  function fromRadians(x) {
    return angleMode === 'DEG' ? (x * 180) / Math.PI : x;
  }

  const mathEnv = {
    sin: (x) => Math.sin(toRadians(x)),
    cos: (x) => Math.cos(toRadians(x)),
    tan: (x) => {
      const r = toRadians(x);
      if (Math.abs(Math.cos(r)) < 1e-12) throw new Error('Undefined');
      return Math.tan(r);
    },
    asin: (x) => fromRadians(Math.asin(x)),
    acos: (x) => fromRadians(Math.acos(x)),
    atan: (x) => fromRadians(Math.atan(x)),
    log: (x) => Math.log10(x),
    ln: (x) => Math.log(x),
    sqrt: (x) => Math.sqrt(x),
    cbrt: (x) => Math.cbrt(x),
    abs: (x) => Math.abs(x),
    exp: (x) => Math.exp(x),
    pow: (a, b) => Math.pow(a, b),
    fact: (x) => factorial(x)
  };

  function evaluateExpression(expr) {
    if (!expr || !expr.trim()) return 0;

    let sanitized = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, '(' + Math.PI + ')')
      .replace(/\bAns\b/g, '(' + lastAnswer + ')')
      .replace(/\bmod\b/g, '%')
      .replace(/\^/g, '**');

    // Replace standalone Euler's constant 'e' (avoiding 'exp' or scientific notation)
    sanitized = sanitized.replace(/(?<![a-zA-Z0-9_])e(?![a-zA-Z0-9_])/g, '(' + Math.E + ')');

    // Replace factorial notation like 5! or (2+3)!
    sanitized = sanitized.replace(/(\d+(\.\d+)?)!/g, 'fact($1)');

    // Smart percentage: convert e.g. 50% to (50/100)
    sanitized = sanitized.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

    // Auto-close unmatched parentheses
    const openCount = (sanitized.match(/\(/g) || []).length;
    const closeCount = (sanitized.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      sanitized += ')'.repeat(openCount - closeCount);
    }

    // Validate only safe characters & known function names
    const stripped = sanitized.replace(/\b(sin|cos|tan|asin|acos|atan|log|ln|sqrt|cbrt|abs|exp|pow|fact)\b/g, '');
    if (!/^[0-9+\-*/().,\s%]+$/.test(stripped)) {
      throw new Error('Invalid characters');
    }

    const keys = Object.keys(mathEnv);
    const vals = Object.values(mathEnv);
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, 'return (' + sanitized + ');');
    const result = fn(...vals);
    if (typeof result !== 'number' || !Number.isFinite(result)) {
      throw new Error('Math error');
    }
    return Math.round((result + Number.EPSILON) * 1e12) / 1e12;
  }

  function applyUnary(opName, transformFn, labelFn) {
    try {
      const current = evaluateExpression(display.value);
      const result = transformFn(current);
      const formatted = formatNumber(result);
      const label = labelFn ? labelFn(display.value) : opName + '(' + display.value + ')';
      setExpression(label + ' =');
      setDisplay(formatted);
      addHistory(label, formatted);
      lastAnswer = Number(formatted);
      justEvaluated = true;
    } catch {
      setDisplay('Error');
      justEvaluated = true;
    }
  }

  function handleEquals() {
    try {
      const original = display.value;
      const val = evaluateExpression(original);
      const formatted = formatNumber(val);
      setExpression(original + ' =');
      setDisplay(formatted);
      addHistory(original, formatted);
      lastAnswer = Number(formatted);
      justEvaluated = true;
    } catch {
      setDisplay('Error');
      justEvaluated = true;
    }
  }

  function handleMemory(action) {
    try {
      if (action === 'MC') {
        memory = 0;
        updateMemoryBadge();
        return;
      }
      if (action === 'MR') {
        setDisplay(formatNumber(memory));
        justEvaluated = false;
        return;
      }
      const val = evaluateExpression(display.value);
      if (action === 'MS') {
        memory = val;
      } else if (action === 'M+') {
        memory = Math.round((memory + val + Number.EPSILON) * 1e12) / 1e12;
      } else if (action === 'M-') {
        memory = Math.round((memory - val + Number.EPSILON) * 1e12) / 1e12;
      }
      updateMemoryBadge();
    } catch {
      setDisplay('Error');
    }
  }

  function addHistory(expr, result) {
    history.unshift({ expr, result, ts: Date.now() });
    if (history.length > 50) history.pop();
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = '';
    if (!history.length) {
      const li = document.createElement('li');
      li.className = 'history-empty';
      li.textContent = 'No calculations yet.';
      historyList.appendChild(li);
      return;
    }
    history.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      const exprDiv = document.createElement('div');
      exprDiv.className = 'history-expr';
      exprDiv.textContent = item.expr + ' =';
      const resDiv = document.createElement('div');
      resDiv.className = 'history-res';
      resDiv.textContent = item.result;
      li.appendChild(exprDiv);
      li.appendChild(resDiv);
      li.addEventListener('click', () => {
        setDisplay(item.result);
        setExpression(item.expr + ' =');
        lastAnswer = Number(item.result);
        justEvaluated = false;
        switchTab('standard');
      });
      historyList.appendChild(li);
    });
  }

  function switchTab(tabName) {
    tabButtons.forEach((btn) => {
      const active = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (tabName === 'standard') {
      calcPanel.hidden = false;
      sciKeys.hidden = true;
      converterPanel.hidden = true;
      historyPanel.hidden = true;
    } else if (tabName === 'scientific') {
      calcPanel.hidden = false;
      sciKeys.hidden = false;
      converterPanel.hidden = true;
      historyPanel.hidden = true;
    } else if (tabName === 'converter') {
      calcPanel.hidden = true;
      converterPanel.hidden = false;
      historyPanel.hidden = true;
      updateConversion();
    } else if (tabName === 'history') {
      calcPanel.hidden = true;
      converterPanel.hidden = true;
      historyPanel.hidden = false;
      renderHistory();
    }
  }

  // Event listeners for tabs
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  // Angle toggle (DEG/RAD)
  angleToggle.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleToggle.textContent = angleMode;
  });

  // Memory buttons
  document.querySelectorAll('.mem-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleMemory(btn.getAttribute('data-mem')));
  });

  // Calculator buttons
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-value');
      const fn = btn.getAttribute('data-func');
      const action = btn.getAttribute('data-action');

      if (v) {
        appendValue(v);
      } else if (fn) {
        appendFunc(fn);
      } else if (action) {
        switch (action) {
          case 'clear':
            clearDisplay();
            break;
          case 'delete':
            deleteLast();
            break;
          case 'plus-minus':
            togglePlusMinus();
            break;
          case 'percent':
            applyUnary('%', (x) => x / 100, (s) => '(' + s + ')%');
            break;
          case 'equals':
            handleEquals();
            break;
          case 'square':
            applyUnary('sq', (x) => x * x, (s) => '(' + s + ')²');
            break;
          case 'cube':
            applyUnary('cb', (x) => x * x * x, (s) => '(' + s + ')³');
            break;
          case 'pow10':
            applyUnary('10^', (x) => Math.pow(10, x), (s) => '10^(' + s + ')');
            break;
          case 'exp':
            applyUnary('exp', (x) => Math.exp(x), (s) => 'e^(' + s + ')');
            break;
          case 'reciprocal':
            applyUnary('1/', (x) => {
              if (x === 0) throw new Error('Div0');
              return 1 / x;
            }, (s) => '1/(' + s + ')');
            break;
          case 'factorial':
            applyUnary('fact', (x) => factorial(x), (s) => '(' + s + ')!');
            break;
          case 'abs':
            applyUnary('abs', (x) => Math.abs(x), (s) => '|' + s + '|');
            break;
          case 'ans':
            appendValue(String(lastAnswer));
            break;
          case 'rand':
            setDisplay(formatNumber(Math.random()));
            justEvaluated = false;
            break;
          default:
            break;
        }
      }
    });
  });

  // Clear history
  clearHistoryBtn.addEventListener('click', () => {
    history = [];
    saveHistory();
    renderHistory();
  });

  // Unit Converter Definitions
  const unitData = {
    length: {
      units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
      labels: { m: 'Meter (m)', km: 'Kilometer (km)', cm: 'Centimeter (cm)', mm: 'Millimeter (mm)', mi: 'Mile (mi)', yd: 'Yard (yd)', ft: 'Foot (ft)', in: 'Inch (in)' },
      defaults: ['km', 'm']
    },
    weight: {
      units: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125 },
      labels: { kg: 'Kilogram (kg)', g: 'Gram (g)', mg: 'Milligram (mg)', lb: 'Pound (lb)', oz: 'Ounce (oz)' },
      defaults: ['kg', 'g']
    },
    temperature: {
      units: { C: 'C', F: 'F', K: 'K' },
      labels: { C: 'Celsius (°C)', F: 'Fahrenheit (°F)', K: 'Kelvin (K)' },
      defaults: ['C', 'F']
    },
    data: {
      units: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
      labels: { B: 'Byte (B)', KB: 'Kilobyte (KB)', MB: 'Megabyte (MB)', GB: 'Gigabyte (GB)', TB: 'Terabyte (TB)' },
      defaults: ['GB', 'MB']
    },
    time: {
      units: { s: 1, min: 60, hr: 3600, day: 86400 },
      labels: { s: 'Second (s)', min: 'Minute (min)', hr: 'Hour (hr)', day: 'Day' },
      defaults: ['hr', 'min']
    }
  };

  function populateUnits() {
    const cat = unitData[convCategory.value];
    convFrom.innerHTML = '';
    convTo.innerHTML = '';
    Object.keys(cat.units).forEach((key) => {
      const opt1 = document.createElement('option');
      opt1.value = key;
      opt1.textContent = cat.labels[key];
      const opt2 = opt1.cloneNode(true);
      convFrom.appendChild(opt1);
      convTo.appendChild(opt2);
    });
    convFrom.value = cat.defaults[0];
    convTo.value = cat.defaults[1];
    updateConversion();
  }

  function convertTemperature(value, from, to) {
    let c = value;
    if (from === 'F') c = (value - 32) * (5 / 9);
    else if (from === 'K') c = value - 273.15;

    if (to === 'C') return c;
    if (to === 'F') return c * (9 / 5) + 32;
    if (to === 'K') return c + 273.15;
    return c;
  }

  function updateConversion() {
    const val = parseFloat(convValue.value);
    if (Number.isNaN(val)) {
      convResult.value = '';
      return;
    }
    const catKey = convCategory.value;
    const from = convFrom.value;
    const to = convTo.value;
    let out = val;
    if (catKey === 'temperature') {
      out = convertTemperature(val, from, to);
    } else {
      const factors = unitData[catKey].units;
      out = (val * factors[from]) / factors[to];
    }
    try {
      convResult.value = formatNumber(out);
    } catch {
      convResult.value = 'Error';
    }
  }

  convCategory.addEventListener('change', populateUnits);
  convValue.addEventListener('input', updateConversion);
  convFrom.addEventListener('change', updateConversion);
  convTo.addEventListener('change', updateConversion);

  convSwap.addEventListener('click', () => {
    const tmp = convFrom.value;
    convFrom.value = convTo.value;
    convTo.value = tmp;
    updateConversion();
  });

  useConvResult.addEventListener('click', () => {
    if (convResult.value && convResult.value !== 'Error') {
      setDisplay(convResult.value);
      setExpression(convValue.value + ' ' + convFrom.value + ' → ' + convTo.value);
      lastAnswer = Number(convResult.value);
      justEvaluated = false;
      switchTab('standard');
    }
  });

  // Keyboard support
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.id !== 'display') return;
    if (e.target.tagName === 'SELECT') return;
    if (!converterPanel.hidden || !historyPanel.hidden) return;

    if ((e.key >= '0' && e.key <= '9') || '+-*/().^'.includes(e.key)) {
      const map = { '*': '×', '/': '÷', '-': '−' };
      appendValue(map[e.key] || e.key);
      e.preventDefault();
      return;
    }
    if (e.key === '%') {
      applyUnary('%', (x) => x / 100, (s) => '(' + s + ')%');
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter' || e.key === '=') {
      handleEquals();
      e.preventDefault();
      return;
    }
    if (e.key === 'Backspace') {
      deleteLast();
      e.preventDefault();
      return;
    }
    if (e.key === 'Escape') {
      clearDisplay();
      e.preventDefault();
      return;
    }
  });

  // Initialize
  clearDisplay();
  updateMemoryBadge();
  renderHistory();
  populateUnits();
})();
