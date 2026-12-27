// Hariom All-in-One Super Calculator Logic
(() => {
  const $ = id => document.getElementById(id);
  const appCard = $('appCard');
  const display = $('display');
  const exprLine = $('expressionLine');
  const sciKeys = $('sciKeys');
  const angleToggle = $('angleToggle');
  const memoryBadge = $('memoryBadge');
  let angleMode = 'DEG', memory = 0, lastAns = 0, expr = '', justEvaluated = false;
  let history = [];
  try { history = JSON.parse(localStorage.getItem('hariomCalcHistory') || '[]'); } catch {}

  const WIDE_TABS = new Set(['graph', 'map', 'algebra', 'matrix', 'stats', 'finance', 'geo']);
  const PANEL_MAP = {
    standard: 'calcPanel', scientific: 'calcPanel', graph: 'graphPanel', map: 'mapPanel',
    algebra: 'algebraPanel', matrix: 'matrixPanel', stats: 'statsPanel', programmer: 'programmerPanel',
    finance: 'financePanel', geo: 'geoPanel', converter: 'converterPanel', history: 'historyPanel'
  };

  function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    Object.values(PANEL_MAP).forEach(id => { if ($(id)) $(id).hidden = true; });
    $(PANEL_MAP[tab]).hidden = false;
    sciKeys.hidden = tab !== 'scientific';
    appCard.classList.toggle('wide', WIDE_TABS.has(tab));
    if (tab === 'graph') { drawGraph(); drawDataChart(); }
    if (tab === 'map') drawMap();
  }
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  document.querySelectorAll('.sub-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.panel');
      parent.querySelectorAll('.sub-tab').forEach(s => {
        s.classList.toggle('active', s === btn);
        const tgt = $(s.dataset.sub);
        if (tgt) tgt.hidden = s !== btn;
      });
      if (btn.dataset.sub === 'funcGraph') drawGraph();
      if (btn.dataset.sub === 'dataPlot') drawDataChart();
    });
  });

  function fmt(n, d = 10) {
    if (!Number.isFinite(n)) return 'Error';
    if (Math.abs(n) < 1e-12) return '0';
    return Number(n.toPrecision(d)).toString();
  }

  function fact(n) {
    n = Math.round(n);
    if (n < 0 || n > 170) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  function nCr(n, r) {
    n = Math.round(n); r = Math.round(r);
    if (r < 0 || n < 0 || r > n) return 0;
    return fact(n) / (fact(r) * fact(n - r));
  }
  function nPr(n, r) {
    n = Math.round(n); r = Math.round(r);
    if (r < 0 || n < 0 || r > n) return 0;
    return fact(n) / fact(n - r);
  }

  function evalMathExpr(raw, xVal) {
    let s = String(raw || '').trim()
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'PI')
      .replace(/mod/gi, '%').replace(/\^/g, '**').replace(/(\d)(x\b)/gi, '$1*$2')
      .replace(/\b(sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|sqrt|cbrt|abs|log|ln|exp|floor|ceil|round)\s*\(/gi, m => m.toLowerCase());
    const toRad = v => angleMode === 'DEG' ? (v * Math.PI / 180) : v;
    const fromRad = v => angleMode === 'DEG' ? (v * 180 / Math.PI) : v;
    const scope = {
      PI: Math.PI, e: Math.E, E: Math.E, Ans: lastAns, x: xVal,
      sin: v => Math.sin(xVal !== undefined ? v : toRad(v)),
      cos: v => Math.cos(xVal !== undefined ? v : toRad(v)),
      tan: v => Math.tan(xVal !== undefined ? v : toRad(v)),
      asin: v => xVal !== undefined ? Math.asin(v) : fromRad(Math.asin(v)),
      acos: v => xVal !== undefined ? Math.acos(v) : fromRad(Math.acos(v)),
      atan: v => xVal !== undefined ? Math.atan(v) : fromRad(Math.atan(v)),
      sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
      sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
      log: Math.log10, ln: Math.log, exp: Math.exp,
      floor: Math.floor, ceil: Math.ceil, round: Math.round,
      fact, nCr, nPr
    };
    const fn = new Function(...Object.keys(scope), `"use strict"; return (${s});`);
    return Number(fn(...Object.values(scope)));
  }

  function setDisplay(val) { display.value = val; }
  function updateMemBadge() { memoryBadge.hidden = memory === 0; }

  angleToggle.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleToggle.textContent = angleMode;
  });

  function appendToken(tok) {
    if (justEvaluated && !['+', '−', '×', '÷', '^', 'mod', ')'].includes(tok)) expr = '';
    justEvaluated = false;
    expr += tok;
    setDisplay(expr || '0');
  }

  function doCalc() {
    try {
      if (!expr.trim()) return;
      const res = evalMathExpr(expr);
      if (!Number.isFinite(res)) { setDisplay('Error'); return; }
      const out = fmt(res, 12);
      exprLine.textContent = expr + ' =';
      addHistory(expr, out);
      lastAns = res;
      expr = out;
      justEvaluated = true;
      setDisplay(out);
    } catch { setDisplay('Error'); }
  }

  function currentNum() {
    try { const v = evalMathExpr(expr || display.value); return Number.isFinite(v) ? v : 0; }
    catch { return 0; }
  }

  document.querySelectorAll('#calcPanel .btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.value, f = btn.dataset.func, a = btn.dataset.action;
      if (v !== undefined) appendToken(v);
      else if (f !== undefined) appendToken(f);
      else if (a === 'clear') { expr = ''; exprLine.textContent = ''; setDisplay('0'); }
      else if (a === 'delete') { expr = expr.slice(0, -1); setDisplay(expr || '0'); }
      else if (a === 'equals') doCalc();
      else if (a === 'plus-minus') { expr = expr.startsWith('-') ? expr.slice(1) : '-' + (expr || display.value); setDisplay(expr); }
      else if (a === 'percent') { expr = fmt(currentNum() / 100); setDisplay(expr); }
      else if (a === 'square') { expr = fmt(Math.pow(currentNum(), 2)); setDisplay(expr); }
      else if (a === 'cube') { expr = fmt(Math.pow(currentNum(), 3)); setDisplay(expr); }
      else if (a === 'pow10') { expr = fmt(Math.pow(10, currentNum())); setDisplay(expr); }
      else if (a === 'exp') { expr = fmt(Math.exp(currentNum())); setDisplay(expr); }
      else if (a === 'reciprocal') { expr = fmt(1 / currentNum()); setDisplay(expr); }
      else if (a === 'factorial') { expr = fmt(fact(currentNum())); setDisplay(expr); }
      else if (a === 'abs') { expr = fmt(Math.abs(currentNum())); setDisplay(expr); }
      else if (a === 'ans') appendToken(fmt(lastAns));
      else if (a === 'rand') appendToken(fmt(Math.random(), 6));
    });
  });

  document.querySelectorAll('.mem-btn').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.mem, v = currentNum();
    if (m === 'MC') memory = 0;
    else if (m === 'MR') appendToken(fmt(memory));
    else if (m === 'M+') memory += v;
    else if (m === 'M-') memory -= v;
    else if (m === 'MS') memory = v;
    updateMemBadge();
  }));

  document.addEventListener('keydown', e => {
    if ($('calcPanel').hidden || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (/^[0-9.()]$/.test(e.key)) appendToken(e.key);
    else if (e.key === '+') appendToken('+');
    else if (e.key === '-') appendToken('−');
    else if (e.key === '*') appendToken('×');
    else if (e.key === '/') { e.preventDefault(); appendToken('÷'); }
    else if (e.key === '^') appendToken('^');
    else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); doCalc(); }
    else if (e.key === 'Backspace') { expr = expr.slice(0, -1); setDisplay(expr || '0'); }
    else if (e.key === 'Escape') { expr = ''; exprLine.textContent = ''; setDisplay('0'); }
  });

  // History
  function saveHistory() { try { localStorage.setItem('hariomCalcHistory', JSON.stringify(history)); } catch {} }
  function addHistory(ex, res) {
    history.unshift({ expr: ex, result: res, ts: Date.now() });
    if (history.length > 60) history.pop();
    saveHistory(); renderHistory();
  }
  function renderHistory() {
    const list = $('historyList'); list.innerHTML = '';
    if (!history.length) { list.innerHTML = '<li class="history-empty">No calculations yet.</li>'; return; }
    history.forEach(item => {
      const li = document.createElement('li'); li.className = 'history-item';
      li.innerHTML = `<div class="history-expr">${item.expr} =</div><div class="history-res">${item.result}</div>`;
      li.addEventListener('click', () => { expr = item.result; lastAns = Number(item.result); setDisplay(expr); exprLine.textContent = item.expr + ' ='; switchTab('standard'); });
      list.appendChild(li);
    });
  }
  $('clearHistoryBtn').addEventListener('click', () => { history = []; saveHistory(); renderHistory(); });
  renderHistory();

  // Grapher
  const gCanvas = $('graphCanvas'), gCtx = gCanvas.getContext('2d');
  let gxMin = -10, gxMax = 10, gyMin = -5, gyMax = 5, dragging = false, dragStart = null;
  const gColors = ['#0b5fff', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

  function drawGraph() {
    const W = gCanvas.width, H = gCanvas.height;
    gCtx.clearRect(0, 0, W, H);
    gCtx.fillStyle = '#fff'; gCtx.fillRect(0, 0, W, H);
    const sx = x => (x - gxMin) / (gxMax - gxMin) * W;
    const sy = y => H - (y - gyMin) / (gyMax - gyMin) * H;
    const xStep = Math.pow(10, Math.floor(Math.log10((gxMax - gxMin) / 6)));
    const yStep = Math.pow(10, Math.floor(Math.log10((gyMax - gyMin) / 4)));
    gCtx.strokeStyle = '#e2e8f0'; gCtx.lineWidth = 1;
    for (let x = Math.ceil(gxMin / xStep) * xStep; x <= gxMax; x += xStep) {
      gCtx.beginPath(); gCtx.moveTo(sx(x), 0); gCtx.lineTo(sx(x), H); gCtx.stroke();
    }
    for (let y = Math.ceil(gyMin / yStep) * yStep; y <= gyMax; y += yStep) {
      gCtx.beginPath(); gCtx.moveTo(0, sy(y)); gCtx.lineTo(W, sy(y)); gCtx.stroke();
    }
    gCtx.strokeStyle = '#334155'; gCtx.lineWidth = 1.5;
    if (gxMin <= 0 && gxMax >= 0) { gCtx.beginPath(); gCtx.moveTo(sx(0), 0); gCtx.lineTo(sx(0), H); gCtx.stroke(); }
    if (gyMin <= 0 && gyMax >= 0) { gCtx.beginPath(); gCtx.moveTo(0, sy(0)); gCtx.lineTo(W, sy(0)); gCtx.stroke(); }
    const exprs = $('graphExprs').value.split(',').map(s => s.trim()).filter(Boolean);
    exprs.forEach((ex, i) => {
      gCtx.strokeStyle = gColors[i % gColors.length]; gCtx.lineWidth = 2.2; gCtx.beginPath();
      let started = false;
      for (let px = 0; px <= W; px += 2) {
        const x = gxMin + (px / W) * (gxMax - gxMin);
        let y; try { y = evalMathExpr(ex, x); } catch { y = NaN; }
        if (Number.isFinite(y) && Math.abs(y) < 1e6) {
          const py = sy(y);
          if (!started) { gCtx.moveTo(px, py); started = true; } else gCtx.lineTo(px, py);
        } else started = false;
      }
      gCtx.stroke();
    });
  }
  $('plotGraphBtn').addEventListener('click', drawGraph);
  document.querySelectorAll('[data-preset]').forEach(c => c.addEventListener('click', () => { $('graphExprs').value = c.dataset.preset; drawGraph(); }));
  $('zoomInBtn').addEventListener('click', () => {
    const cx = (gxMin + gxMax) / 2, cy = (gyMin + gyMax) / 2, dx = (gxMax - gxMin) * 0.35, dy = (gyMax - gyMin) * 0.35;
    gxMin = cx - dx; gxMax = cx + dx; gyMin = cy - dy; gyMax = cy + dy; drawGraph();
  });
  $('zoomOutBtn').addEventListener('click', () => {
    const cx = (gxMin + gxMax) / 2, cy = (gyMin + gyMax) / 2, dx = (gxMax - gxMin) * 0.7, dy = (gyMax - gyMin) * 0.7;
    gxMin = cx - dx; gxMax = cx + dx; gyMin = cy - dy; gyMax = cy + dy; drawGraph();
  });
  $('resetGraphBtn').addEventListener('click', () => { gxMin = -10; gxMax = 10; gyMin = -5; gyMax = 5; drawGraph(); });
  $('downloadGraphBtn').addEventListener('click', () => {
    const a = document.createElement('a'); a.download = 'graph.png'; a.href = gCanvas.toDataURL(); a.click();
  });
  $('evalGraphBtn').addEventListener('click', () => {
    const xv = Number($('evalX').value);
    const out = $('graphExprs').value.split(',').map(s => s.trim()).filter(Boolean).map(ex => {
      try { return `f(${xv}) [${ex}] = ${fmt(evalMathExpr(ex, xv), 8)}`; } catch { return `[${ex}] = Error`; }
    });
    $('graphEvalOut').textContent = out.join('\n');
  });
  gCanvas.addEventListener('mousedown', e => { dragging = true; dragStart = { x: e.clientX, y: e.clientY, gxMin, gxMax, gyMin, gyMax }; });
  window.addEventListener('mouseup', () => dragging = false);
  gCanvas.addEventListener('mousemove', e => {
    const rect = gCanvas.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width, ry = (e.clientY - rect.top) / rect.height;
    const x = gxMin + rx * (gxMax - gxMin), y = gyMax - ry * (gyMax - gyMin);
    $('graphTrace').textContent = `x = ${x.toFixed(3)}, y = ${y.toFixed(3)}`;
    if (dragging && dragStart) {
      const dx = (e.clientX - dragStart.x) / rect.width * (dragStart.gxMax - dragStart.gxMin);
      const dy = (e.clientY - dragStart.y) / rect.height * (dragStart.gyMax - dragStart.gyMin);
      gxMin = dragStart.gxMin - dx; gxMax = dragStart.gxMax - dx;
      gyMin = dragStart.gyMin + dy; gyMax = dragStart.gyMax + dy;
      drawGraph();
    }
  });

  // Data Plotter
  const dCanvas = $('dataCanvas'), dCtx = dCanvas.getContext('2d');
  function drawDataChart() {
    const rows = $('dataPlotInput').value.split('\n').map(l => l.split(',').map(s => s.trim())).filter(r => r.length >= 2);
    const labels = rows.map(r => r[0]), vals = rows.map(r => Number(r[1])).filter(v => Number.isFinite(v));
    const W = dCanvas.width, H = dCanvas.height; dCtx.clearRect(0, 0, W, H); dCtx.fillStyle = '#fff'; dCtx.fillRect(0, 0, W, H);
    if (!vals.length) return;
    const type = $('chartType').value, maxV = Math.max(...vals, 1), pad = 44;
    if (type === 'pie') {
      const total = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1; let ang = 0;
      const cx = W / 2, cy = H / 2, rad = Math.min(W, H) * 0.36;
      vals.forEach((v, i) => {
        const sl = (Math.max(0, v) / total) * Math.PI * 2;
        dCtx.fillStyle = gColors[i % gColors.length];
        dCtx.beginPath(); dCtx.moveTo(cx, cy); dCtx.arc(cx, cy, rad, ang, ang + sl); dCtx.closePath(); dCtx.fill();
        const mid = ang + sl / 2;
        dCtx.fillStyle = '#0f172a'; dCtx.font = '12px sans-serif';
        dCtx.fillText(`${labels[i]} (${((v / total) * 100).toFixed(1)}%)`, cx + Math.cos(mid) * (rad + 14) - 20, cy + Math.sin(mid) * (rad + 14));
        ang += sl;
      });
      return;
    }
    const bw = (W - pad * 2) / vals.length;
    dCtx.strokeStyle = '#94a3b8'; dCtx.beginPath(); dCtx.moveTo(pad, 20); dCtx.lineTo(pad, H - pad); dCtx.lineTo(W - 20, H - pad); dCtx.stroke();
    dCtx.fillStyle = '#0b5fff'; dCtx.strokeStyle = '#0b5fff'; dCtx.lineWidth = 2.5;
    if (type === 'line') dCtx.beginPath();
    vals.forEach((v, i) => {
      const x = pad + bw * i + bw / 2, y = H - pad - (v / maxV) * (H - pad - 30);
      if (type === 'bar') { dCtx.fillStyle = gColors[i % gColors.length]; dCtx.fillRect(pad + bw * i + 8, y, Math.max(8, bw - 16), H - pad - y); }
      else if (type === 'line') { if (i === 0) dCtx.moveTo(x, y); else dCtx.lineTo(x, y); }
      else { dCtx.beginPath(); dCtx.arc(x, y, 6, 0, Math.PI * 2); dCtx.fill(); }
      dCtx.fillStyle = '#334155'; dCtx.font = '11px sans-serif'; dCtx.fillText(labels[i], x - 12, H - pad + 16);
    });
    if (type === 'line') dCtx.stroke();
  }
  $('plotDataBtn').addEventListener('click', drawDataChart);

  // Map & Geo
  const mCanvas = $('mapCanvas'), mCtx = mCanvas.getContext('2d');
  let mapPts = [{ name: 'Patna', lat: 25.5941, lon: 85.1376 }, { name: 'Delhi', lat: 28.6139, lon: 77.2090 }];
  function haversine(a, b) {
    const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    const la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180, dL = (b.lon - a.lon) * Math.PI / 180;
    const y = Math.sin(dL) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dL);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function drawMap() {
    const W = mCanvas.width, H = mCanvas.height;
    mCtx.fillStyle = '#e0f2fe'; mCtx.fillRect(0, 0, W, H);
    mCtx.strokeStyle = '#bae6fd'; mCtx.lineWidth = 1;
    for (let lo = -180; lo <= 180; lo += 30) { const x = (lo + 180) / 360 * W; mCtx.beginPath(); mCtx.moveTo(x, 0); mCtx.lineTo(x, H); mCtx.stroke(); }
    for (let la = -90; la <= 90; la += 30) { const y = (90 - la) / 180 * H; mCtx.beginPath(); mCtx.moveTo(0, y); mCtx.lineTo(W, y); mCtx.stroke(); }
    const toXY = p => [((p.lon + 180) / 360) * W, ((90 - p.lat) / 180) * H];
    if (mapPts.length >= 2) {
      mCtx.strokeStyle = '#0b5fff'; mCtx.lineWidth = 2.5; mCtx.beginPath();
      mapPts.forEach((p, i) => { const [x, y] = toXY(p); if (i === 0) mCtx.moveTo(x, y); else mCtx.lineTo(x, y); });
      mCtx.stroke();
    }
    mapPts.forEach((p, i) => {
      const [x, y] = toXY(p);
      mCtx.fillStyle = i === 0 ? '#10b981' : '#ef4444';
      mCtx.beginPath(); mCtx.arc(x, y, 5, 0, Math.PI * 2); mCtx.fill();
      mCtx.fillStyle = '#0f172a'; mCtx.font = 'bold 11px sans-serif'; mCtx.fillText(p.name, x + 7, y + 4);
    });
    let txt = mapPts.map((p, i) => `${i + 1}. ${p.name} (${p.lat.toFixed(4)}, ${p.lon.toFixed(4)})`).join('\n');
    if (mapPts.length >= 2) {
      let tot = 0; for (let i = 1; i < mapPts.length; i++) tot += haversine(mapPts[i - 1], mapPts[i]);
      const brg = bearing(mapPts[0], mapPts[1]);
      const midLat = (mapPts[0].lat + mapPts[1].lat) / 2, midLon = (mapPts[0].lon + mapPts[1].lon) / 2;
      txt += `\n\nTotal Route Distance: ${tot.toFixed(2)} km | ${(tot * 0.621371).toFixed(2)} mi | ${(tot * 0.539957).toFixed(2)} nm`;
      txt += `\nBearing (1→2): ${brg.toFixed(2)}° | Midpoint: (${midLat.toFixed(4)}, ${midLon.toFixed(4)})`;
    }
    if (mapPts.length >= 3) {
      let area = 0; const rad = Math.PI / 180, R = 6371;
      for (let i = 0; i < mapPts.length; i++) {
        const p1 = mapPts[i], p2 = mapPts[(i + 1) % mapPts.length];
        area += (p2.lon - p1.lon) * rad * (2 + Math.sin(p1.lat * rad) + Math.sin(p2.lat * rad));
      }
      txt += `\nPolygon Area: ${Math.abs(area * R * R / 2).toFixed(2)} km²`;
    }
    $('mapStats').textContent = txt || 'No points plotted.';
  }
  $('addCityBtn').addEventListener('click', () => {
    const v = $('cityPreset').value; if (!v) return;
    const [name, lat, lon] = v.split(','); mapPts.push({ name, lat: Number(lat), lon: Number(lon) }); drawMap();
  });
  $('addPointBtn').addEventListener('click', () => {
    const lat = Number($('ptLat').value), lon = Number($('ptLon').value);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    mapPts.push({ name: $('ptName').value || `P${mapPts.length + 1}`, lat, lon }); drawMap();
  });
  $('clearMapBtn').addEventListener('click', () => { mapPts = []; drawMap(); });
  $('toDmsBtn').addEventListener('click', () => {
    const d = Number($('decCoord').value), sign = d < 0 ? '-' : '', a = Math.abs(d);
    const deg = Math.floor(a), mf = (a - deg) * 60, min = Math.floor(mf), sec = (mf - min) * 60;
    $('dmsOut').textContent = `${sign}${deg}° ${min}' ${sec.toFixed(2)}"`;
  });
  $('toDecBtn').addEventListener('click', () => {
    const parts = $('dmsCoord').value.trim().split(/[\s°'"]+/);
    const deg = Number(parts[0]) || 0, min = Number(parts[1]) || 0, sec = Number(parts[2]) || 0;
    const dir = (parts[3] || '').toUpperCase();
    let dec = Math.abs(deg) + min / 60 + sec / 3600;
    if (deg < 0 || dir === 'S' || dir === 'W') dec = -dec;
    $('dmsOut').textContent = `Decimal: ${dec.toFixed(6)}°`;
  });

  // Algebra & Calculus
  $('solveEqBtn').addEventListener('click', () => {
    const t = $('eqType').value, a = +$('eqA').value, b = +$('eqB').value, c = +$('eqC').value, d = +$('eqD').value;
    if (t === 'linear') $('eqOut').textContent = a === 0 ? 'No unique solution' : `x = ${fmt(-b / a, 8)}`;
    else if (t === 'quadratic') {
      if (a === 0) { $('eqOut').textContent = b === 0 ? 'Invalid' : `x = ${fmt(-c / b, 8)}`; return; }
      const D = b * b - 4 * a * c;
      if (D >= 0) $('eqOut').textContent = `x₁ = ${fmt((-b + Math.sqrt(D)) / (2 * a), 8)}\nx₂ = ${fmt((-b - Math.sqrt(D)) / (2 * a), 8)}`;
      else { const re = fmt(-b / (2 * a), 6), im = fmt(Math.sqrt(-D) / (2 * a), 6); $('eqOut').textContent = `x₁ = ${re} + ${im}i\nx₂ = ${re} - ${im}i`; }
    } else {
      const f = x => a * x ** 3 + b * x ** 2 + c * x + d;
      const roots = [];
      for (let x = -50; x <= 50; x += 0.25) {
        if (f(x) * f(x + 0.25) <= 0) {
          let lo = x, hi = x + 0.25;
          for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
          const r = (lo + hi) / 2; if (!roots.some(q => Math.abs(q - r) < 1e-4)) roots.push(r);
        }
      }
      $('eqOut').textContent = roots.length ? roots.map((r, i) => `x${i + 1} = ${fmt(r, 7)}`).join('\n') : 'No real roots found in [-50, 50]';
    }
  });
  $('solveSysBtn').addEventListener('click', () => {
    const M = $('sysInput').value.trim().split('\n').map(r => r.split(',').map(Number));
    const n = M.length;
    for (let i = 0; i < n; i++) {
      let maxR = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[maxR][i])) maxR = k;
      [M[i], M[maxR]] = [M[maxR], M[i]];
      if (Math.abs(M[i][i]) < 1e-12) { $('sysOut').textContent = 'Singular / No unique solution'; return; }
      for (let k = i + 1; k < n; k++) {
        const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
      }
    }
    const sol = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      sol[i] = M[i][n] / M[i][i];
      for (let k = i - 1; k >= 0; k--) M[k][n] -= M[k][i] * sol[i];
    }
    const vars = ['x', 'y', 'z'];
    $('sysOut').textContent = sol.map((v, i) => `${vars[i] || 'x' + i} = ${fmt(v, 8)}`).join('\n');
  });
  $('derivBtn').addEventListener('click', () => {
    const ex = $('calcFunc').value, x0 = +$('calcPt').value, h = 1e-6;
    $('calculusOut').textContent = `f'(${x0}) ≈ ${fmt((evalMathExpr(ex, x0 + h) - evalMathExpr(ex, x0 - h)) / (2 * h), 8)}`;
  });
  $('integBtn').addEventListener('click', () => {
    const ex = $('calcFunc').value, a = +$('calcLo').value, b = +$('calcHi').value, n = 200, h = (b - a) / n;
    let sum = evalMathExpr(ex, a) + evalMathExpr(ex, b);
    for (let i = 1; i < n; i++) sum += (i % 2 === 0 ? 2 : 4) * evalMathExpr(ex, a + i * h);
    $('calculusOut').textContent = `∫[${a}, ${b}] ≈ ${fmt(sum * h / 3, 8)}`;
  });
  $('rootBtn').addEventListener('click', () => {
    const ex = $('calcFunc').value; let x = +$('calcPt').value; const h = 1e-6;
    for (let i = 0; i < 60; i++) {
      const fx = evalMathExpr(ex, x), df = (evalMathExpr(ex, x + h) - evalMathExpr(ex, x - h)) / (2 * h);
      if (Math.abs(df) < 1e-12) break; x -= fx / df; if (Math.abs(fx) < 1e-10) break;
    }
    $('calculusOut').textContent = `Root ≈ ${fmt(x, 8)}  (f(x) = ${fmt(evalMathExpr(ex, x), 4)})`;
  });

  // Matrix & Vector
  const parseMat = s => s.trim().split('\n').map(r => r.split(',').map(Number));
  const fmtMat = M => M.map(r => r.map(v => fmt(v, 6)).join('\t')).join('\n');
  function detMat(M) {
    if (M.length === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
    return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  }
  function invMat(M) {
    const d = detMat(M); if (Math.abs(d) < 1e-12) return null;
    if (M.length === 2) return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]];
    const adj = Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) => {
      const sub = M.filter((_, i) => i !== c).map(row => row.filter((_, j) => j !== r));
      return ((r + c) % 2 === 0 ? 1 : -1) * detMat(sub) / d;
    }));
    return adj;
  }
  $('matCalcBtn').addEventListener('click', () => {
    const op = $('matOp').value, A = parseMat($('matA').value), B = parseMat($('matB').value);
    if (op === 'add') $('matOut').textContent = fmtMat(A.map((r, i) => r.map((v, j) => v + B[i][j])));
    else if (op === 'sub') $('matOut').textContent = fmtMat(A.map((r, i) => r.map((v, j) => v - B[i][j])));
    else if (op === 'mul') $('matOut').textContent = fmtMat(A.map((r, i) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))));
    else if (op === 'detA') $('matOut').textContent = `det(A) = ${fmt(detMat(A), 8)}`;
    else if (op === 'transA') $('matOut').textContent = fmtMat(A[0].map((_, j) => A.map(r => r[j])));
    else if (op === 'invA') { const inv = invMat(A); $('matOut').textContent = inv ? fmtMat(inv) : 'Matrix is singular (no inverse)'; }
  });
  $('vecCalcBtn').addEventListener('click', () => {
    const a = $('vecA').value.split(',').map(Number), b = $('vecB').value.split(',').map(Number);
    while (a.length < 3) a.push(0); while (b.length < 3) b.push(0);
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const ma = Math.hypot(...a), mb = Math.hypot(...b);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const ang = Math.acos(Math.max(-1, Math.min(1, dot / (ma * mb)))) * 180 / Math.PI;
    $('vecOut').textContent = `Dot: ${fmt(dot, 6)}\nCross: (${cross.map(v => fmt(v, 5)).join(', ')})\n|A| = ${fmt(ma, 6)}, |B| = ${fmt(mb, 6)}\nAngle: ${fmt(ang, 4)}°`;
  });

  // Statistics & Probability
  $('calcStatsBtn').addEventListener('click', () => {
    const arr = $('statsData').value.split(/[\s,]+/).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    if (!arr.length) return;
    const n = arr.length, sum = arr.reduce((a, b) => a + b, 0), mean = sum / n;
    const med = p => { const idx = p * (n - 1), lo = Math.floor(idx); return arr[lo] + (arr[Math.ceil(idx)] - arr[lo]) * (idx - lo); };
    const freq = {}; arr.forEach(v => freq[v] = (freq[v] || 0) + 1);
    const maxF = Math.max(...Object.values(freq)), mode = Object.keys(freq).filter(k => freq[k] === maxF).join(', ');
    const varP = arr.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
    $('statsOut').textContent = `Count: ${n} | Sum: ${fmt(sum, 6)}\nMin: ${arr[0]} | Max: ${arr[n - 1]} | Range: ${arr[n - 1] - arr[0]}\nMean: ${fmt(mean, 6)} | Median: ${fmt(med(0.5), 6)} | Mode: ${mode}\nQ1: ${fmt(med(0.25), 6)} | Q3: ${fmt(med(0.75), 6)}\nVar(pop): ${fmt(varP, 6)} | SD(pop): ${fmt(Math.sqrt(varP), 6)}`;
  });
  $('calcRegBtn').addEventListener('click', () => {
    const pts = $('regData').value.trim().split('\n').map(l => l.split(',').map(Number));
    const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
    const sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), sx2 = pts.reduce((a, p) => a + p[0] * p[0], 0);
    const m = (n * sxy - sx * sy) / (n * sx2 - sx * sx), b = (sy - m * sx) / n;
    const my = sy / n, ssTot = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0), ssRes = pts.reduce((a, p) => a + (p[1] - (m * p[0] + b)) ** 2, 0);
    $('regOut').textContent = `y = ${fmt(m, 6)}x + ${fmt(b, 6)}\nR² = ${fmt(1 - ssRes / ssTot, 6)}`;
  });
  function erf(x) {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  $('binomBtn').addEventListener('click', () => {
    const n = Math.round(+$('probN').value), k = Math.round(+$('probK').value), p = +$('probP').value;
    const pmf = nCr(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
    let cdf = 0; for (let i = 0; i <= k; i++) cdf += nCr(n, i) * Math.pow(p, i) * Math.pow(1 - p, n - i);
    $('probOut').textContent = `nCr(${n},${k}) = ${nCr(n, k)} | nPr(${n},${k}) = ${nPr(n, k)}\nBinomial P(X=${k}) = ${fmt(pmf, 6)}\nP(X≤${k}) = ${fmt(cdf, 6)}`;
  });
  $('normBtn').addEventListener('click', () => {
    const mu = +$('probN').value, x = +$('probK').value, sd = +$('probP').value || 1;
    const pdf = Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
    const cdf = 0.5 * (1 + erf((x - mu) / (sd * Math.SQRT2)));
    $('probOut').textContent = `Normal PDF = ${fmt(pdf, 6)}\nNormal CDF = ${fmt(cdf, 6)}`;
  });

  // Programmer
  function syncBases(src, base) {
    try {
      const val = src === 'dec' ? BigInt($('progDec').value.trim() || '0')
        : BigInt((base === 2 ? '0b' : base === 8 ? '0o' : '0x') + $(src === 'bin' ? 'progBin' : src === 'oct' ? 'progOct' : 'progHex').value.trim());
      if (src !== 'dec') $('progDec').value = val.toString(10);
      if (src !== 'bin') $('progBin').value = val.toString(2);
      if (src !== 'oct') $('progOct').value = val.toString(8);
      if (src !== 'hex') $('progHex').value = val.toString(16).toUpperCase();
    } catch {}
  }
  $('progDec').addEventListener('input', () => syncBases('dec', 10));
  $('progBin').addEventListener('input', () => syncBases('bin', 2));
  $('progOct').addEventListener('input', () => syncBases('oct', 8));
  $('progHex').addEventListener('input', () => syncBases('hex', 16));
  $('bitCalcBtn').addEventListener('click', () => {
    const a = parseInt($('bitA').value, 10) || 0, b = parseInt($('bitB').value, 10) || 0, op = $('bitOp').value;
    const r = op === 'AND' ? (a & b) : op === 'OR' ? (a | b) : op === 'XOR' ? (a ^ b) : op === 'NOT' ? (~a) : op === 'SHL' ? (a << b) : (a >> b);
    $('bitOut').textContent = `DEC: ${r}\nBIN: ${(r >>> 0).toString(2)}\nHEX: 0x${(r >>> 0).toString(16).toUpperCase()}`;
  });

  // Finance
  $('emiBtn').addEventListener('click', () => {
    const P = +$('emiP').value, r = (+$('emiR').value) / 1200, n = +$('emiN').value;
    const emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    $('emiOut').textContent = `Monthly EMI: ${emi.toFixed(2)}\nTotal Interest: ${(emi * n - P).toFixed(2)}\nTotal Payment: ${(emi * n).toFixed(2)}`;
  });
  $('sipBtn').addEventListener('click', () => {
    const P = +$('finP').value, r = (+$('finR').value) / 1200, n = (+$('finT').value) * 12;
    const fv = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    $('finOut').textContent = `Invested: ${(P * n).toFixed(2)}\nEst. Returns: ${(fv - P * n).toFixed(2)}\nTotal Value: ${fv.toFixed(2)}`;
  });
  $('ciBtn').addEventListener('click', () => {
    const P = +$('finP').value, R = (+$('finR').value) / 100, T = +$('finT').value, A = P * Math.pow(1 + R, T);
    $('finOut').textContent = `Compound Interest: ${(A - P).toFixed(2)}\nTotal Amount: ${A.toFixed(2)}`;
  });
  $('siBtn').addEventListener('click', () => {
    const P = +$('finP').value, R = +$('finR').value, T = +$('finT').value, si = P * R * T / 100;
    $('finOut').textContent = `Simple Interest: ${si.toFixed(2)}\nTotal Amount: ${(P + si).toFixed(2)}`;
  });
  $('gstAddBtn').addEventListener('click', () => {
    const a = +$('gstAmt').value, r = +$('gstRate').value, g = a * r / 100;
    $('gstOut').textContent = `GST: ${g.toFixed(2)}\nTotal (incl. GST): ${(a + g).toFixed(2)}`;
  });
  $('gstRemBtn').addEventListener('click', () => {
    const a = +$('gstAmt').value, r = +$('gstRate').value, base = a / (1 + r / 100);
    $('gstOut').textContent = `Base Amount: ${base.toFixed(2)}\nGST Included: ${(a - base).toFixed(2)}`;
  });
  $('discBtn').addEventListener('click', () => {
    const a = +$('gstAmt').value, r = +$('gstRate').value, d = a * r / 100;
    $('gstOut').textContent = `Discount: ${d.toFixed(2)}\nFinal Price: ${(a - d).toFixed(2)}`;
  });
  $('plBtn').addEventListener('click', () => {
    const cp = +$('gstAmt').value, sp = +$('gstRate').value, diff = sp - cp;
    $('gstOut').textContent = `${diff >= 0 ? 'Profit' : 'Loss'}: ${Math.abs(diff).toFixed(2)} (${((Math.abs(diff) / cp) * 100).toFixed(2)}%)`;
  });
  const rates = { USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154, AED: 3.67, CAD: 1.39, AUD: 1.53 };
  Object.keys(rates).forEach(c => { $('currFrom').add(new Option(c, c)); $('currTo').add(new Option(c, c)); });
  $('currTo').value = 'INR';
  $('currSaveRateBtn').addEventListener('click', () => {
    const code = $('currTo').value, val = +$('currRateEdit').value;
    if (val > 0) { rates[code] = val; $('currOut').textContent = `Updated: 1 USD = ${val} ${code}`; }
  });
  $('currConvBtn').addEventListener('click', () => {
    const amt = +$('currAmt').value, f = $('currFrom').value, t = $('currTo').value;
    $('currOut').textContent = `${amt} ${f} = ${(amt / rates[f] * rates[t]).toFixed(4)} ${t}`;
  });

  // Geo / Health / Date / GPA
  $('shapeBtn').addEventListener('click', () => {
    const s = $('shapeSelect').value, p1 = +$('sh1').value, p2 = +$('sh2').value, p3 = +$('sh3').value, p4 = +$('sh4').value;
    let out = '';
    if (s === 'circle') out = `Area: ${fmt(Math.PI * p1 * p1, 6)} | Perimeter: ${fmt(2 * Math.PI * p1, 6)}`;
    else if (s === 'rect') out = `Area: ${fmt(p1 * p2, 6)} | Perimeter: ${fmt(2 * (p1 + p2), 6)}`;
    else if (s === 'triangle') out = `Area: ${fmt(0.5 * p1 * p2, 6)} | Perimeter: ${fmt(p1 + p3 + p4, 6)}`;
    else if (s === 'trapezoid') out = `Area: ${fmt(0.5 * (p1 + p2) * p3, 6)}`;
    else if (s === 'sphere') out = `Volume: ${fmt(4 / 3 * Math.PI * p1 ** 3, 6)} | Surface: ${fmt(4 * Math.PI * p1 ** 2, 6)}`;
    else if (s === 'cylinder') out = `Volume: ${fmt(Math.PI * p1 ** 2 * p2, 6)} | Surface: ${fmt(2 * Math.PI * p1 * (p1 + p2), 6)}`;
    else if (s === 'cone') out = `Volume: ${fmt(Math.PI * p1 ** 2 * p2 / 3, 6)} | Surface: ${fmt(Math.PI * p1 * (p1 + Math.hypot(p1, p2)), 6)}`;
    else if (s === 'cube') out = `Volume: ${fmt(p1 ** 3, 6)} | Surface: ${fmt(6 * p1 ** 2, 6)}`;
    else if (s === 'cuboid') out = `Volume: ${fmt(p1 * p2 * p3, 6)} | Surface: ${fmt(2 * (p1 * p2 + p2 * p3 + p1 * p3), 6)}`;
    $('shapeOut').textContent = out;
  });
  $('bmiBtn').addEventListener('click', () => {
    const w = +$('bmiW').value, h = +$('bmiH').value, age = +$('bmiAge').value, sex = $('bmiSex').value;
    const bmi = w / ((h / 100) ** 2);
    const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
    const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161);
    $('bmiOut').textContent = `BMI: ${bmi.toFixed(2)} (${cat})\nBMR: ${Math.round(bmr)} kcal/day\nModerate Activity: ${Math.round(bmr * 1.55)} kcal/day`;
  });
  $('date2').valueAsDate = new Date();
  $('dateBtn').addEventListener('click', () => {
    const d1 = new Date($('date1').value), d2 = new Date($('date2').value);
    const days = Math.abs(Math.round((d2 - d1) / 86400000));
    $('dateOut').textContent = `Difference: ${days} days\n≈ ${(days / 365.25).toFixed(2)} years | ${(days / 30.4375).toFixed(1)} months | ${(days / 7).toFixed(1)} weeks`;
  });
  $('gpaBtn').addEventListener('click', () => {
    const marks = $('marksGot').value.split(',').map(Number).filter(Number.isFinite);
    const max = (+$('marksMax').value || 100) * marks.length;
    const got = marks.reduce((a, b) => a + b, 0), pct = (got / max) * 100;
    $('gpaOut').textContent = `Total: ${got} / ${max}\nPercentage: ${pct.toFixed(2)}%\nGPA (4.0 scale): ${(pct / 25).toFixed(2)} | CGPA (10 scale): ${(pct / 9.5).toFixed(2)}`;
  });

  // Complete Unit Converter (12 categories)
  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495, ton: 1000 },
    temperature: { C: 'C', F: 'F', K: 'K' },
    area: { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 'ft²': 0.092903, acre: 4046.86, hectare: 10000 },
    volume: { L: 1, mL: 0.001, 'm³': 1000, gal: 3.78541, qt: 0.946353, cup: 0.236588 },
    speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
    time: { s: 1, ms: 0.001, min: 60, hr: 3600, day: 86400, week: 604800 },
    data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
    pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.76 },
    energy: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, kWh: 3.6e6 },
    power: { W: 1, kW: 1000, MW: 1e6, hp: 745.7 },
    angle: { deg: 1, rad: 180 / Math.PI, grad: 0.9 }
  };
  function populateUnits() {
    const cat = $('convCategory').value, keys = Object.keys(UNITS[cat]);
    $('convFrom').innerHTML = ''; $('convTo').innerHTML = '';
    keys.forEach(k => { $('convFrom').add(new Option(k, k)); $('convTo').add(new Option(k, k)); });
    if (keys[1]) $('convTo').value = keys[1];
    convertUnit();
  }
  function convertUnit() {
    const cat = $('convCategory').value, v = +$('convValue').value, f = $('convFrom').value, t = $('convTo').value;
    let res;
    if (cat === 'temperature') {
      const c = f === 'C' ? v : f === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
      res = t === 'C' ? c : t === 'F' ? c * 9 / 5 + 32 : c + 273.15;
    } else res = v * UNITS[cat][f] / UNITS[cat][t];
    $('convResult').value = fmt(res, 10);
  }
  $('convCategory').addEventListener('change', populateUnits);
  $('convValue').addEventListener('input', convertUnit);
  $('convFrom').addEventListener('change', convertUnit);
  $('convTo').addEventListener('change', convertUnit);
  $('convSwap').addEventListener('click', () => {
    const tmp = $('convFrom').value; $('convFrom').value = $('convTo').value; $('convTo').value = tmp; convertUnit();
  });
  $('useConvResult').addEventListener('click', () => {
    expr = $('convResult').value; lastAns = Number(expr); setDisplay(expr); switchTab('standard');
  });
  populateUnits();
})();

// App Shell, Animated Splash Screen, Mobile Drawer & Responsive Canvases
(() => {
  const $ = id => document.getElementById(id);
  const splash = $('splashScreen');
  const skipBtn = $('skipSplashBtn');
  const replayBtn = $('replayIntroBtn');
  const menuBtn = $('mobileMenuBtn');
  const sidebar = $('appSidebar');
  const backdrop = $('sidebarBackdrop');
  const activeTitle = $('activeModuleTitle');
  let splashTimer = null;

  function hideSplash() {
    if (splashTimer) { clearTimeout(splashTimer); splashTimer = null; }
    if (splash) splash.classList.add('splash-hide');
  }

  function showSplash() {
    if (!splash) return;
    if (splashTimer) clearTimeout(splashTimer);
    splash.classList.remove('splash-hide');
    splash.classList.add('replaying');
    // Force animation restart for bg reveal, logo, text & progress bar
    void splash.offsetWidth;
    splash.querySelectorAll('.splash-bg-reveal, .splash-logo-wrap, .splash-title, .splash-subtitle, .splash-credit, .splash-progress-bar').forEach(el => {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
    splash.classList.remove('replaying');
    splashTimer = setTimeout(hideSplash, 3400);
  }

  if (splash) {
    splashTimer = setTimeout(hideSplash, 3400);
    if (skipBtn) skipBtn.addEventListener('click', hideSplash);
    if (replayBtn) replayBtn.addEventListener('click', showSplash);
  }

  function setDrawerOpen(open) {
    if (!sidebar || !backdrop || !menuBtn) return;
    sidebar.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      setDrawerOpen(!sidebar.classList.contains('open'));
    });
  }
  if (backdrop) backdrop.addEventListener('click', () => setDrawerOpen(false));

  function resizeAndRedrawCanvases() {
    ['graphCanvas', 'dataCanvas', 'mapCanvas'].forEach(id => {
      const c = $(id);
      if (!c) return;
      const parent = c.parentElement;
      if (!parent || parent.offsetParent === null) return;
      const w = Math.max(320, Math.floor(parent.clientWidth - 28));
      const h = id === 'graphCanvas'
        ? Math.max(280, Math.min(480, Math.round(w * 0.46)))
        : Math.max(260, Math.min(420, Math.round(w * 0.42)));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    });
    const gp = $('graphPanel');
    if (gp && !gp.hidden) {
      const fg = $('funcGraph');
      if (fg && !fg.hidden && $('plotGraphBtn')) $('plotGraphBtn').click();
      const dp = $('dataPlot');
      if (dp && !dp.hidden && $('plotDataBtn')) $('plotDataBtn').click();
    }
    const mp = $('mapPanel');
    if (mp && !mp.hidden) {
      // Trigger map redraw cleanly
      if ($('addCityBtn')) {
        const sel = $('cityPreset');
        if (sel && sel.value === '') $('addCityBtn').click();
      }
    }
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (activeTitle && btn.dataset.title) {
        activeTitle.textContent = btn.dataset.title;
      }
      setDrawerOpen(false);
      setTimeout(resizeAndRedrawCanvases, 60);
    });
  });

  document.querySelectorAll('.sub-tab').forEach(btn => {
    btn.addEventListener('click', () => setTimeout(resizeAndRedrawCanvases, 60));
  });

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(resizeAndRedrawCanvases);
  });
})();
