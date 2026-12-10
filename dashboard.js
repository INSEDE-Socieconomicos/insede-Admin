/* INSEDE · Dashboard ejecutivo (resumen financiero y operativo con cubo filtrable)
   Usa los datos ya cargados en la app de administración (D) y sus utilerías (h, mx, fe, sel, campo, go). */
(function () {
  const css = `
  .dz{--s1:#257de0;--s2:#f47230;--s3:#00b894;--ink2:#666;--grid:rgba(120,130,140,.22)}
  @media(prefers-color-scheme:dark){.dz{--s1:#338ced;--s2:#e76624;--s3:#00a888;--ink2:#9c9c9c}}
  .dz .fil{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.dz .fil select,.dz .fil input{width:auto;min-width:150px;flex:1 1 150px}.dz .fil .f3g select{min-width:0;width:100%}.dz .fil>div{flex:1 1 260px;min-width:0}
  .dz .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.dz .chip{border:1px solid var(--az);color:var(--az);background:none;border-radius:99px;padding:4px 10px;font-size:13px}
  .dz .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 14px}
  .dz .kp div{background:var(--card);border-radius:12px;padding:12px 14px;box-shadow:var(--sh)}.dz .kp small{display:block;color:var(--mut);font-size:12.5px}.dz .kp b{font-size:21px;display:block;white-space:nowrap}.dz .kp i{font-style:normal;font-size:12.5px;color:var(--mut)}
  .dz .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px}
  .dz .br{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr) auto;gap:8px;align-items:center;padding:4px 0;cursor:pointer;font-size:13.5px}
  .dz .br:hover{background:rgba(1,150,219,.06)}.dz .br span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dz .bt{height:14px;background:var(--grid);border-radius:4px;overflow:hidden}.dz .bt i{display:block;height:100%;background:var(--s1);border-radius:0 4px 4px 0}
  .dz .br b{font-weight:600;white-space:nowrap;text-align:right}
  .dz .lg{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--mut);margin:0 0 6px}.dz .lg span{display:inline-flex;align-items:center;gap:6px}.dz .lg i{width:12px;height:12px;border-radius:3px;display:inline-block}
  .dz .fig{position:relative;height:300px}.dz .fig svg{position:absolute;inset:0;width:100%;height:100%}
  .dz .tip{position:absolute;pointer-events:none;background:#1b2631;color:#fff;font-size:12.5px;padding:8px 10px;border-radius:8px;opacity:0;transition:opacity .12s;white-space:nowrap;z-index:5}
  .dz td.hm{text-align:right;white-space:nowrap}.dz .pv th:first-child,.dz .pv td:first-child{position:sticky;left:0;background:var(--card)}
  .dz .ctl{display:flex;flex-wrap:wrap;gap:8px}.dz .ctl>div{flex:1 1 160px}
  .dz .neg{color:var(--bad)}.dz .nota2{font-size:12.5px;color:var(--mut);margin:6px 0 0}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  const DIMS = {
    ciclo: ['Ciclo escolar', e => e.ciclo || 'Sin ciclo'],
    colegio: ['Colegio', e => e.colegio || '—'],
    nivel: ['Nivel actual', e => e.nivel || '—'],
    nivelC: ['Nivel que cursará', e => e.nivel_cursara || '—'],
    gradoC: ['Grado que cursará', e => e.grado_cursara || '—'],
    ts: ['Trabajadora social', e => e.ts_nombre || 'Sin asignar'],
    estatus: ['Estatus', e => e.estatus || 'Pendiente'],
    tipo: ['Tipo', e => e.tipo || 'Estudio'],
    beca: ['Calidad de beca', e => e.beca || '—'],
    mes: ['Mes de solicitud', e => mesDe(e.fecha_solicitud)],
    cobroE: ['Cobro al colegio', e => e.fecha_cobro ? 'Cobrado' : 'Por cobrar'],
    pagoE: ['Pago a TS', e => !e.ts_clave ? 'Sin TS' : e.fecha_pago_ts ? 'Pagado' : 'Por pagar'],
    entregaE: ['Entrega al colegio', e => entregaDe(e)],
  };
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const mesDe = s => { const m = /^(\d{4})-(\d{2})/.exec(s || ''); return m ? m[1] + '-' + m[2] : 'Sin fecha'; };
  const mesC = k => { const m = /^(\d{4})-(\d{2})$/.exec(k); return m ? MESES[+m[2] - 1] + ' ' + m[1].slice(2) : k; };
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesL = k => { const m = /^(\d{4})-(\d{2})$/.exec(k); return m ? MESL[+m[2] - 1] + ' de ' + m[1] : k; };
  const entregaDe = e => e.fecha_entrega_colegio ? (e.fecha_limite_colegio && e.fecha_entrega_colegio > e.fecha_limite_colegio ? 'Con retraso' : 'A tiempo')
    : (e.fecha_limite_colegio && e.fecha_limite_colegio < hoy() ? 'Vencido' : 'Por entregar');
  const sum = (L, k) => L.reduce((t, e) => t + (+e[k] || 0), 0);
  const MEDS = {
    estudios: ['Estudios', L => L.length, 'n'],
    hermanos: ['Hermanos (sin costo)', L => L.filter(e => e.tipo === 'Hermano').length, 'n'],
    cobro: ['Cobro a colegios', L => sum(L, 'cobro'), '$'],
    pago: ['Pago a trabajadoras sociales', L => sum(L, 'pago_ts'), '$'],
    util: ['Utilidad bruta', L => sum(L, 'cobro') - sum(L, 'pago_ts'), '$'],
    margen: ['Margen bruto', L => { const c = sum(L, 'cobro'); return c ? (c - sum(L, 'pago_ts')) / c : 0; }, '%'],
    cobrado: ['Cobrado', L => sum(L.filter(e => e.fecha_cobro), 'cobro'), '$'],
    porcobrar: ['Por cobrar', L => sum(L.filter(e => !e.fecha_cobro), 'cobro'), '$'],
    porpagar: ['Por pagar a TS', L => sum(L.filter(e => e.ts_clave && !e.fecha_pago_ts), 'pago_ts'), '$'],
    ticket: ['Cobro promedio por estudio', L => L.length ? sum(L, 'cobro') / L.length : 0, '$'],
  };
  const fmt = (v, t) => t === '$' ? mx(v) : t === '%' ? (Math.round(v * 1000) / 10).toFixed(1) + '%' : new Intl.NumberFormat('es-MX').format(v);
  const fmtC = (v, t) => t === '$' ? (Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(1) + ' M' : Math.abs(v) >= 1e4 ? '$' + Math.round(v / 1e3) + ' mil' : mx(v)) : fmt(v, t);

  const F = { sel: {}, de: '', a: '' };   // filtros activos (cubo)
  let PV = { fil: 'colegio', col: 'nivel', med: 'estudios' }, MB = 'estudios';
  const filtrados = () => D.estudios.filter(e => e.estatus !== 'Cancelado' || (F.sel.estatus && F.sel.estatus.has('Cancelado')))
    .filter(e => Object.keys(F.sel).every(k => !F.sel[k].size || F.sel[k].has(DIMS[k][1](e))))
    .filter(e => (!F.de || (e.fecha_solicitud || '') >= F.de) && (!F.a || (e.fecha_solicitud || '9') <= F.a));
  const movs = () => D.movimientos.filter(m => (!F.sel.ciclo || !F.sel.ciclo.size || F.sel.ciclo.has(m.ciclo || 'Sin ciclo'))
    && (!F.de || (m.fecha || '') >= F.de) && (!F.a || (m.fecha || '9') <= F.a));
  const add = (k, v) => { (F.sel[k] = F.sel[k] || new Set()).add(v); go('dashboard'); };
  const quita = (k, v) => { F.sel[k].delete(v); go('dashboard'); };

  function filtrosUI() {
    const s = sel(Object.keys(DIMS).map(k => [k, DIMS[k][0]]), '', 'Filtrar por…'), v = h('select', { disabled: true }, h('option', { value: '' }, 'Elige un valor…'));
    s.onchange = () => {
      const k = s.value; v.replaceChildren(h('option', { value: '' }, 'Elige un valor…'));
      if (!k) { v.disabled = true; return; }
      const vals = [...new Set(D.estudios.map(DIMS[k][1]))].sort((a, b) => String(a).localeCompare(String(b), 'es'));
      vals.forEach(x => v.append(h('option', { value: x }, k === 'mes' ? mesL(x) : x))); v.disabled = false;
    };
    v.onchange = () => { if (s.value && v.value) add(s.value, v.value); };
    const de = fdate(F.de), a = fdate(F.a);
    de.onchange = () => { F.de = de.value; go('dashboard'); }; a.onchange = () => { F.a = a.value; go('dashboard'); };
    const chips = [];
    Object.keys(F.sel).forEach(k => F.sel[k].forEach(x => chips.push(h('button', { class: 'chip', onclick: () => quita(k, x) }, DIMS[k][0] + ': ' + (k === 'mes' ? mesL(x) : x) + ' ×'))));
    if (F.de || F.a) chips.push(h('button', { class: 'chip', onclick: () => { F.de = F.a = ''; go('dashboard'); } }, 'Fechas: ' + (F.de ? fe(F.de) : '…') + ' a ' + (F.a ? fe(F.a) : '…') + ' ×'));
    if (chips.length > 1) chips.push(h('button', { class: 'chip', onclick: () => { F.sel = {}; F.de = F.a = ''; go('dashboard'); } }, 'Quitar todos'));
    return h('div', { class: 'card' }, h('div', { class: 'fil' }, s, v), h('div', { class: 'fil', style: 'margin-top:8px' }, campo('Desde (fecha de solicitud)', de), campo('Hasta', a)),
      chips.length ? h('div', { class: 'chips' }, chips) : h('p', { class: 'nota2' }, 'Sin filtros: se muestra todo. Da clic en cualquier barra o fila para filtrar por ese dato.'));
  }

  function kpis(L, M) {
    const c = sum(L, 'cobro'), p = sum(L, 'pago_ts'), ub = c - p, g = sum(M.filter(m => m.tipo === 'Gasto'), 'monto'), inv = sum(M.filter(m => m.tipo === 'Inversión'), 'monto'), oi = sum(M.filter(m => m.tipo === 'Otro ingreso'), 'monto');
    const un = ub - g - inv + oi, rec = L.filter(e => e.fecha_recibido).length, ent = L.filter(e => e.fecha_entrega_colegio), atiempo = ent.filter(e => !e.fecha_limite_colegio || e.fecha_entrega_colegio <= e.fecha_limite_colegio).length;
    const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
    const T = (l, v, sub, neg) => h('div', {}, h('small', {}, l), h('b', { class: neg ? 'neg' : '' }, v), sub ? h('i', {}, sub) : null);
    return h('div', { class: 'kp' },
      T('Estudios', fmt(L.length, 'n'), rec + ' realizados · ' + L.filter(e => e.tipo === 'Hermano').length + ' hermanos sin costo'),
      T('Cobro a colegios', mx(c), 'Cobrado ' + mx(MEDS.cobrado[1](L)) + ' · por cobrar ' + mx(MEDS.porcobrar[1](L))),
      T('Pago a trabajadoras sociales', mx(p), 'Por pagar ' + mx(MEDS.porpagar[1](L))),
      T('Utilidad bruta', mx(ub), 'Margen ' + pct(ub, c), ub < 0),
      T('Gastos', mx(g), M.length ? M.filter(m => m.tipo === 'Gasto').length + ' movimientos' : 'Sin gastos capturados'),
      T('Inversiones', mx(inv), oi ? 'Otros ingresos ' + mx(oi) : ''),
      T('Utilidad neta', mx(un), 'Margen neto ' + pct(un, c + oi), un < 0),
      T('Entregas a tiempo', pct(atiempo, ent.length), ent.length + ' entregados a colegios'));
  }

  /* Gráfica mensual: cobro, pago a TS y gastos+inversiones (barras) con utilidad neta (línea), un solo eje en pesos */
  function mensual(L, M) {
    const ks = [...new Set(L.map(e => mesDe(e.fecha_solicitud)).concat(M.map(m => mesDe(m.fecha))))].filter(k => k !== 'Sin fecha').sort();
    const row = k => { const l = L.filter(e => mesDe(e.fecha_solicitud) === k), m = M.filter(x => mesDe(x.fecha) === k), c = sum(l, 'cobro'), p = sum(l, 'pago_ts'), g = sum(m.filter(x => x.tipo !== 'Otro ingreso'), 'monto'), oi = sum(m.filter(x => x.tipo === 'Otro ingreso'), 'monto'); return { k, c, p, g, n: c - p - g + oi, e: l.length }; };
    const R = ks.map(row), box = h('div', { class: 'fig' }), tip = h('div', { class: 'tip' }), svgNS = 'http://www.w3.org/2000/svg';
    const card = h('div', { class: 'card' }, h('h3', {}, 'Flujo mensual'),
      h('div', { class: 'lg' }, ['Cobro a colegios|var(--s1)', 'Pago a TS|var(--s2)', 'Gastos e inversiones|var(--s3)'].map(x => { const [t, c] = x.split('|'); return h('span', {}, h('i', { style: 'background:' + c }), t); }), h('span', {}, h('i', { style: 'background:var(--tx);height:2px' }), 'Utilidad neta')),
      R.length ? h('div', { style: 'position:relative' }, box, tip) : h('p', { class: 'nota' }, 'Sin datos con fecha en el periodo.'));
    if (!R.length) return card;
    const svg = document.createElementNS(svgNS, 'svg'); box.append(svg);
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight, ml = 64, mr = 10, mt = 10, mb = 28, iw = W - ml - mr, ih = H - mt - mb; if (W < 50) return;
      const mxV = Math.max(1, ...R.map(r => Math.max(r.c, r.p, r.g, r.n))), mnV = Math.min(0, ...R.map(r => r.n));
      const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1))), f = Math.abs(v) / p; return Math.sign(v) * (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
      const top = nice(mxV), bot = mnV < 0 ? -nice(-mnV) : 0, y = v => mt + ih * (top - v) / (top - bot);
      const bw = iw / R.length, gw = Math.min(bw * .8, 72), b1 = Math.max(2, (gw - 4) / 3);
      let s = '';
      const ticks = 4; for (let i = 0; i <= ticks; i++) { const v = bot + (top - bot) * i / ticks, yy = y(v); s += `<line x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}" stroke="var(--grid)"/><text x="${ml - 8}" y="${yy + 4}" text-anchor="end" font-size="11" fill="var(--ink2)">${fmtC(v, '$')}</text>`; }
      const step = Math.ceil(R.length / Math.max(1, Math.floor(iw / 56)));
      R.forEach((r, i) => {
        const x0 = ml + i * bw + (bw - gw) / 2;
        [[r.c, 'var(--s1)'], [r.p, 'var(--s2)'], [r.g, 'var(--s3)']].forEach(([v, c], j) => { const yy = y(Math.max(v, 0)), hh = Math.max(0, y(0) - yy); if (hh > 0) s += `<rect x="${x0 + j * (b1 + 2)}" y="${yy}" width="${b1}" height="${hh}" rx="3" fill="${c}"/>`; });
        if (i % step === 0) s += `<text x="${ml + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--ink2)">${mesC(r.k)}</text>`;
        s += `<rect class="hit" data-i="${i}" x="${ml + i * bw}" y="${mt}" width="${bw}" height="${ih}" fill="transparent"/>`;
      });
      s += `<line x1="${ml}" x2="${W - mr}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink2)"/>`;
      s += `<polyline fill="none" stroke="var(--tx)" stroke-width="2" points="${R.map((r, i) => (ml + i * bw + bw / 2) + ',' + y(r.n)).join(' ')}"/>`;
      R.forEach((r, i) => { s += `<circle cx="${ml + i * bw + bw / 2}" cy="${y(r.n)}" r="4" fill="var(--tx)" stroke="var(--card)" stroke-width="2" pointer-events="none"/>`; });
      svg.innerHTML = s;
      svg.querySelectorAll('.hit').forEach(el => {
        el.addEventListener('mousemove', ev => { const r = R[+el.dataset.i], bb = box.getBoundingClientRect();
          tip.innerHTML = `<b>${mesL(r.k)}</b> · ${r.e} estudios<br>Cobro: ${mx(r.c)}<br>Pago a TS: ${mx(r.p)}<br>Gastos e inversiones: ${mx(r.g)}<br><b>Utilidad neta: ${mx(r.n)}</b>`;
          tip.style.opacity = 1; const x = ev.clientX - bb.left; tip.style.left = Math.min(x + 12, bb.width - tip.offsetWidth - 4) + 'px'; tip.style.top = (ev.clientY - bb.top - 10) + 'px'; });
        el.addEventListener('mouseleave', () => tip.style.opacity = 0);
        el.addEventListener('click', () => add('mes', R[+el.dataset.i].k));
      });
    };
    const ro = new ResizeObserver(draw); setTimeout(() => ro.observe(box), 0);
    return card;
  }

  /* Barras horizontales (HTML) por dimensión, medida elegida; clic = filtrar */
  function barras(L, dim, titulo, max = 10, orden, med) {
    const MK = med || MB, [lab, fn] = DIMS[dim], [ml, mf, mt] = MEDS[MK], g = {};
    L.forEach(e => { const k = fn(e); (g[k] = g[k] || []).push(e); });
    let R = Object.keys(g).map(k => [k, mf(g[k]), g[k].length]);
    R = orden ? R.sort((a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0])) : R.sort((a, b) => b[1] - a[1]);
    let otros = null; if (!orden && R.length > max) { const r = R.slice(max - 1); otros = ['Otros (' + r.length + ')', MEDS[MK][1](r.flatMap(x => g[x[0]])), 0]; R = R.slice(0, max - 1); }
    const all = otros ? R.concat([otros]) : R, top = Math.max(...all.map(r => Math.abs(r[1])), 1);
    return h('div', { class: 'card' }, h('h3', {}, titulo), h('p', { class: 'nota2', style: 'margin:-6px 0 8px' }, ml),
      all.length ? all.map(r => h('div', { class: 'br', title: r[0] + ' · ' + fmt(r[1], mt) + (r[2] ? ' · ' + r[2] + ' estudios' : ''), onclick: r === otros ? null : () => add(dim, r[0]) },
        h('span', {}, dim === 'mes' ? mesL(r[0]) : r[0]), h('div', { class: 'bt' }, h('i', { style: 'width:' + Math.max(1, Math.abs(r[1]) / top * 100) + '%' + (r[1] < 0 ? ';background:var(--bad)' : '') })), h('b', {}, fmt(r[1], mt))))
        : h('p', { class: 'nota' }, 'Sin datos.'));
  }

  /* Estado de resultados por ciclo escolar */
  function pyl(L, M) {
    const cs = [...new Set(L.map(e => e.ciclo || 'Sin ciclo').concat(M.map(m => m.ciclo || 'Sin ciclo')))].sort();
    const fila = c => { const l = L.filter(e => (e.ciclo || 'Sin ciclo') === c), m = M.filter(x => (x.ciclo || 'Sin ciclo') === c), co = sum(l, 'cobro'), p = sum(l, 'pago_ts'), g = sum(m.filter(x => x.tipo === 'Gasto'), 'monto'), i = sum(m.filter(x => x.tipo === 'Inversión'), 'monto'), oi = sum(m.filter(x => x.tipo === 'Otro ingreso'), 'monto'), n = co - p - g - i + oi;
      return [c, l.length, co, p, co - p, g, i, oi, n, co + oi ? n / (co + oi) : 0]; };
    const R = cs.map(fila), T = R.reduce((t, r) => t.map((v, j) => j === 0 ? 'Total' : j === 9 ? 0 : v + r[j]), ['Total', 0, 0, 0, 0, 0, 0, 0, 0, 0]); T[9] = T[2] + T[7] ? T[8] / (T[2] + T[7]) : 0;
    const cab = ['Ciclo escolar', 'Estudios', 'Cobro a colegios', 'Pago a TS', 'Utilidad bruta', 'Gastos', 'Inversiones', 'Otros ingresos', 'Utilidad neta', 'Margen neto'];
    const td = (v, j, b) => h('td', { class: j ? 'n' : '' }, b ? h('b', { class: (j === 8 || j === 4) && v < 0 ? 'neg' : '' }, j === 1 ? fmt(v, 'n') : j === 9 ? fmt(v, '%') : j ? mx(v) : v) : (j === 1 ? fmt(v, 'n') : j === 9 ? fmt(v, '%') : j ? mx(v) : v));
    return h('div', { class: 'card' }, h('h3', {}, 'Estado de resultados por ciclo escolar'),
      R.length ? h('div', { class: 'tw' }, h('table', {}, h('thead', {}, h('tr', {}, cab.map((x, j) => h('th', { class: j ? 'n' : '' }, x)))),
        h('tbody', {}, R.map(r => h('tr', { class: 'click', onclick: () => add('ciclo', r[0]) }, r.map((v, j) => td(v, j, j === 0 || j === 8)))), R.length > 1 ? h('tr', {}, T.map((v, j) => td(v, j, true))) : null))) : h('p', { class: 'nota' }, 'Sin datos.'),
      h('p', { class: 'nota2' }, 'Utilidad neta = cobro a colegios − pago a trabajadoras sociales − gastos − inversiones + otros ingresos. Los gastos e inversiones se toman de la pestaña «Gastos e inversiones» según su ciclo escolar.'));
  }

  /* Cubo: tabla dinámica filas × columnas × medida */
  function cubo(L) {
    const dimOpts = Object.keys(DIMS).map(k => [k, DIMS[k][0]]);
    const sf = sel(dimOpts, PV.fil), sc = sel([['', 'Sin columnas']].concat(dimOpts.filter(d => d[0] !== PV.fil)), PV.col), sm = sel(Object.keys(MEDS).map(k => [k, MEDS[k][0]]), PV.med);
    sf.onchange = () => { PV.fil = sf.value; if (PV.col === PV.fil) PV.col = ''; go('dashboard'); }; sc.onchange = () => { PV.col = sc.value; go('dashboard'); }; sm.onchange = () => { PV.med = sm.value; go('dashboard'); };
    const fr = DIMS[PV.fil][1], fc = PV.col ? DIMS[PV.col][1] : null, [mlab, mf, mt] = MEDS[PV.med];
    const ord = (k, a) => k === 'nivel' ? a.sort((x, y) => NIV.indexOf(x) - NIV.indexOf(y)) : k === 'estatus' ? a.sort((x, y) => EST.indexOf(x) - EST.indexOf(y)) : a.sort((x, y) => String(x).localeCompare(String(y), 'es'));
    const rows = ord(PV.fil, [...new Set(L.map(fr))]), cols = fc ? ord(PV.col, [...new Set(L.map(fc))]) : [];
    const cell = (r, c) => mf(L.filter(e => fr(e) === r && (c === undefined || fc(e) === c)));
    const vals = rows.flatMap(r => cols.length ? cols.map(c => cell(r, c)) : [cell(r)]), top = Math.max(...vals.map(Math.abs), 1);
    const shade = v => mt === '%' || !v ? '' : 'background:rgba(37,125,224,' + (0.06 + 0.34 * Math.abs(v) / top).toFixed(3) + ')';
    const lab = (k, v) => k === 'mes' ? mesL(v) : v;
    const csv = () => { const t = '﻿' + [[DIMS[PV.fil][0], ...(cols.length ? cols.map(c => lab(PV.col, c)) : [mlab]), ...(cols.length ? ['Total'] : [])].join(',')]
      .concat(rows.map(r => ['"' + lab(PV.fil, r) + '"', ...(cols.length ? cols.map(c => cell(r, c)) : [cell(r)]), ...(cols.length ? [cell(r)] : [])].join(','))).join('\r\n');
      const a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/csv' })), download: 'INSEDE_cubo_' + hoy() + '.csv' }); document.body.append(a); a.click(); a.remove(); };
    return h('div', { class: 'card' }, h('h3', {}, 'Cubo de análisis'),
      h('div', { class: 'ctl' }, campo('Filas', sf), campo('Columnas', sc), campo('Medida', sm), h('div', { style: 'display:flex;align-items:flex-end' }, h('button', { class: 'b', onclick: csv }, 'Descargar CSV'))),
      rows.length ? h('div', { class: 'tw pv', style: 'margin-top:10px' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, DIMS[PV.fil][0]), cols.length ? cols.map(c => h('th', { class: 'n' }, lab(PV.col, c))) : h('th', { class: 'n' }, mlab), cols.length ? h('th', { class: 'n' }, 'Total') : null)),
        h('tbody', {}, rows.map(r => h('tr', {}, h('td', { class: 'click', style: 'cursor:pointer', title: 'Filtrar por ' + lab(PV.fil, r), onclick: () => add(PV.fil, r) }, h('b', {}, lab(PV.fil, r))),
          cols.length ? cols.map(c => { const v = cell(r, c); return h('td', { class: 'hm', style: shade(v), title: lab(PV.fil, r) + ' · ' + lab(PV.col, c) }, v ? fmt(v, mt) : '·'); }) : h('td', { class: 'hm', style: shade(cell(r)) }, fmt(cell(r), mt)),
          cols.length ? h('td', { class: 'n' }, h('b', {}, fmt(cell(r), mt))) : null)),
          h('tr', {}, h('td', {}, h('b', {}, 'Total')), cols.length ? cols.map(c => h('td', { class: 'n' }, h('b', {}, fmt(mf(L.filter(e => fc(e) === c)), mt)))) : h('td', { class: 'n' }, h('b', {}, fmt(mf(L), mt))), cols.length ? h('td', { class: 'n' }, h('b', {}, fmt(mf(L), mt))) : null))))
        : h('p', { class: 'nota' }, 'Sin datos con estos filtros.'));
  }

  window.dashboard = function () {
    const L = filtrados(), M = movs(), mb = sel(Object.keys(MEDS).filter(k => k !== 'margen').map(k => [k, MEDS[k][0]]), MB);
    mb.onchange = () => { MB = mb.value; go('dashboard'); };
    const soloEst = Object.keys(F.sel).some(k => k !== 'ciclo' && F.sel[k].size);
    const gastosCat = (() => { const g = {}; M.filter(m => m.tipo !== 'Otro ingreso').forEach(m => { const k = (m.tipo === 'Inversión' ? 'Inversión · ' : '') + (m.categoria || 'Sin categoría'); g[k] = (g[k] || 0) + (+m.monto || 0); });
      const R = Object.entries(g).sort((a, b) => b[1] - a[1]), top = Math.max(1, ...R.map(r => r[1]));
      return h('div', { class: 'card' }, h('h3', {}, 'Gastos e inversiones por categoría'), R.length ? R.map(([k, v]) => h('div', { class: 'br', style: 'cursor:default', title: k + ' · ' + mx(v) }, h('span', {}, k), h('div', { class: 'bt' }, h('i', { style: 'width:' + Math.max(1, v / top * 100) + '%;background:var(--s3)' })), h('b', {}, mx(v)))) : h('p', { class: 'nota' }, 'Sin gastos ni inversiones capturados.')); })();
    return h('div', { class: 'dz' }, h('h2', {}, 'Dashboard ejecutivo'),
      filtrosUI(), kpis(L, M),
      soloEst ? h('p', { class: 'nota', style: 'margin:-6px 0 12px' }, 'Con filtros de colegio, nivel, trabajadora social u otros, los gastos e inversiones se muestran completos del ciclo o periodo: no se reparten entre colegios.') : null,
      mensual(L, M), pyl(L, M),
      h('div', { class: 'card row' }, h('span', { class: 'sp' }, h('b', {}, 'Medida de las gráficas de barras')), h('div', { style: 'min-width:240px' }, mb)),
      h('div', { class: 'g2' }, barras(L, 'colegio', 'Por colegio', 12), barras(L.filter(e => e.tipo === 'Hermano'), 'colegio', 'Hermanos atendidos por colegio (sin costo)', 12, null, 'estudios'), barras(L, 'ts', 'Por trabajadora social', 12), barras(L, 'nivel', 'Por nivel', 6, NIV.concat(['—'])),
        barras(L, 'estatus', 'Avance de los estudios', 6, EST), barras(L, 'entregaE', 'Entrega a colegios', 5, ['A tiempo', 'Con retraso', 'Por entregar', 'Vencido']), gastosCat),
      cubo(L));
  };
})();
