/* =========================================================================
   views.js — Renderizado de las 4 pantallas principales
   ========================================================================= */
const container = document.getElementById('viewContainer');
const viewTitle = document.getElementById('viewTitle');

const TITLES = {
  dashboard: 'Dashboard General',
  transacciones: 'Transacciones e Historial',
  presupuestos: 'Presupuestos y Límites',
  boveda: 'Bóveda de Ahorros',
};

let currentView = 'dashboard';
let histFiltro = { texto: '', tipo: 'TODOS' };

function card(inner, cls = '') {
  return `<div class="bg-slate-900 border border-slate-800 rounded-2xl shadow-sm ${cls}">${inner}</div>`;
}

function render(view) {
  currentView = view;
  destroyCharts();
  viewTitle.textContent = TITLES[view];
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const active = b.dataset.view === view;
    b.className = 'nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ' +
      (active ? 'bg-green-500/15 text-green-400' : 'text-slate-400 hover:bg-slate-800 hover:text-white');
  });
  container.className = 'p-4 sm:p-6 max-w-7xl mx-auto fade-in';
  ({ dashboard: renderDashboard, transacciones: renderTransacciones, presupuestos: renderPresupuestos, boveda: renderBoveda }[view])();
}

/* ---------- DASHBOARD ---------- */
function renderDashboard() {
  const disp = disponibleBolsillo();
  const dispColor = disp >= 0 ? 'text-green-400' : 'text-red-400';
  const cuentaBadge = (c) => {
    const icon = c.es_cuenta_ahorro ? '🏦' : (c.nombre_cuenta.includes('Efectivo') ? '💵' : '🏛️');
    return card(`
      <div class="p-5">
        <div class="flex items-center gap-2 text-slate-400 text-sm">${icon} ${c.nombre_cuenta}</div>
        <div class="text-2xl font-bold text-white mt-2">${fmt(c.saldo_actual)}</div>
        ${c.es_cuenta_ahorro ? '<div class="text-xs text-emerald-400 mt-1">Aislada del flujo diario</div>' : ''}
      </div>`);
  };

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
      ${card(`
        <div class="p-6 bg-gradient-to-br from-slate-900 to-slate-800/50">
          <div class="text-slate-400 text-sm flex items-center gap-2">👛 Disponible En Mi Bolsillo</div>
          <div class="text-4xl font-extrabold ${dispColor} mt-2">${fmt(disp)}</div>
          <p class="text-xs text-slate-500 mt-2">Ingresos del mes − gastos − reserva de presupuestos. Tu dinero libre real.</p>
        </div>`, 'lg:col-span-1')}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:col-span-2">
        ${state.cuentas.map(cuentaBadge).join('')}
      </div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
      ${card(`<div class="p-5"><div class="text-slate-400 text-sm">📈 Ingresos del mes</div><div class="text-2xl font-bold text-green-400 mt-1">${fmt(ingresosMes())}</div></div>`)}
      ${card(`<div class="p-5"><div class="text-slate-400 text-sm">📉 Gastos del mes</div><div class="text-2xl font-bold text-red-400 mt-1">${fmt(gastosMes())}</div></div>`)}
      ${card(`<div class="p-5"><div class="text-slate-400 text-sm">🎯 Reservado en presupuestos</div><div class="text-2xl font-bold text-amber-400 mt-1">${fmt(limitesTotales())}</div></div>`)}
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${card(`<div class="p-5"><h3 class="text-white font-semibold mb-4">Tendencia del Balance Neto</h3><div class="h-64"><canvas id="chartTrend"></canvas></div></div>`)}
      ${card(`<div class="p-5"><h3 class="text-white font-semibold mb-4">Últimos 7 Días</h3><div class="h-64"><canvas id="chartWeek"></canvas></div></div>`)}
    </div>`;

  buildTrendChart();
  buildWeekChart();
}

/* ---------- TRANSACCIONES ---------- */
function renderTransacciones() {
  const tipoLabel = { INGRESO: '🟢 Ingreso', GASTO: '🔴 Gasto', TRASPASO_AHORRO: '🔵 Traspaso' };
  const tipoColor = { INGRESO: 'text-green-400', GASTO: 'text-red-400', TRASPASO_AHORRO: 'text-sky-400' };

  let list = state.transacciones.slice();
  if (histFiltro.tipo !== 'TODOS') list = list.filter((t) => t.tipo_movimiento === histFiltro.tipo);
  if (histFiltro.texto.trim()) {
    const q = histFiltro.texto.toLowerCase();
    list = list.filter((t) => {
      const cat = catById(t.id_categoria);
      return (t.nota || '').toLowerCase().includes(q) || (cat && cat.nombre_categoria.toLowerCase().includes(q));
    });
  }

  const rows = list.length ? list.map((t) => {
    const cat = catById(t.id_categoria);
    const origen = cuentaById(t.id_cuenta_origen);
    const destino = t.id_cuenta_destino ? cuentaById(t.id_cuenta_destino) : null;
    const signo = t.tipo_movimiento === 'INGRESO' ? '+' : (t.tipo_movimiento === 'GASTO' ? '−' : '→');
    const detalle = destino ? `${origen?.nombre_cuenta} → ${destino.nombre_cuenta}` : (origen?.nombre_cuenta || '');
    return `
      <tr class="border-b border-slate-800/60 hover:bg-slate-800/40 transition">
        <td class="py-3 px-3 text-slate-400 whitespace-nowrap">${t.fecha}</td>
        <td class="py-3 px-3 ${tipoColor[t.tipo_movimiento]} whitespace-nowrap">${tipoLabel[t.tipo_movimiento]}</td>
        <td class="py-3 px-3">${cat ? cat.nombre_categoria : '<span class="text-slate-500">—</span>'}</td>
        <td class="py-3 px-3 text-slate-400 text-xs">${detalle}${t.nota ? ` · <span class="text-slate-500">${t.nota}</span>` : ''}</td>
        <td class="py-3 px-3 text-right font-semibold ${tipoColor[t.tipo_movimiento]} whitespace-nowrap">${signo}${fmt(t.monto)}</td>
        <td class="py-3 px-3 text-right"><button data-del="${t.id}" class="text-slate-500 hover:text-red-400 text-xs">🗑️</button></td>
      </tr>`;
  }).join('') : `<tr><td colspan="6" class="py-10 text-center text-slate-500">Sin movimientos.</td></tr>`;

  const filtBtn = (val, lbl) => `<button data-filtro="${val}" class="px-3 py-1.5 rounded-lg text-xs font-medium transition ${histFiltro.tipo === val ? 'bg-green-500/15 text-green-400' : 'bg-slate-800 text-slate-400 hover:text-white'}">${lbl}</button>`;

  container.innerHTML = card(`
    <div class="p-5">
      <div class="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <input id="searchInput" value="${histFiltro.texto}" placeholder="🔎 Buscar por nota o categoría..." class="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500/40" />
        <div class="flex gap-2 flex-wrap">
          ${filtBtn('TODOS', 'Todos')}${filtBtn('INGRESO', 'Ingresos')}${filtBtn('GASTO', 'Gastos')}${filtBtn('TRASPASO_AHORRO', 'Traspasos')}
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead><tr class="text-left text-slate-500 text-xs border-b border-slate-800">
            <th class="py-2 px-3 font-medium">Fecha</th><th class="py-2 px-3 font-medium">Tipo</th><th class="py-2 px-3 font-medium">Categoría</th><th class="py-2 px-3 font-medium">Detalle</th><th class="py-2 px-3 font-medium text-right">Monto</th><th></th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`);

  const si = document.getElementById('searchInput');
  si.addEventListener('input', (e) => {
    histFiltro.texto = e.target.value;
    renderTransacciones();
    setTimeout(() => { const el = document.getElementById('searchInput'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 0);
  });
  container.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { histFiltro.tipo = b.dataset.filtro; renderTransacciones(); }));
  container.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteTransaction(b.dataset.del)));
}

/* ---------- PRESUPUESTOS ---------- */
function renderPresupuestos() {
  const gastoCats = state.categorias.filter((c) => c.tipo_categoria === 'GASTO');
  const bars = gastoCats.map((c) => {
    const gastado = gastadoPorCategoria(c.id);
    const limite = c.limite_presupuesto || 0;
    const pct = limite ? (gastado / limite) * 100 : 0;
    let color = 'bg-green-500', txt = 'text-green-400', estado = 'Saludable';
    if (pct > 100) { color = 'bg-red-500'; txt = 'text-red-400'; estado = '¡Límite superado!'; }
    else if (pct >= 51) { color = 'bg-amber-400'; txt = 'text-amber-400'; estado = 'Alerta'; }
    const w = Math.min(pct, 100);
    return card(`
      <div class="p-5">
        <div class="flex items-center justify-between mb-2">
          <div>
            <div class="text-white font-medium">${c.nombre_categoria}</div>
            <div class="text-xs text-slate-500">${fmt(gastado)} de ${fmt(limite)}</div>
          </div>
          <div class="text-right">
            <div class="${txt} font-semibold">${pct.toFixed(0)}%</div>
            <div class="text-[11px] ${txt}">${estado}</div>
          </div>
        </div>
        <div class="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div class="${color} h-full rounded-full transition-all duration-500" style="width:${w}%"></div>
        </div>
        <div class="flex items-center gap-2 mt-3">
          <input type="number" min="0" value="${limite}" data-limite="${c.id}" class="w-32 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" />
          <button data-savelimite="${c.id}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg">Guardar límite</button>
          <button data-delcat="${c.id}" class="text-xs text-slate-500 hover:text-red-400 ml-auto">Eliminar</button>
        </div>
      </div>`);
  }).join('');

  container.innerHTML = `
    <div class="mb-4">${card(`
      <div class="p-5 flex flex-col sm:flex-row gap-3 sm:items-end">
        <div class="flex-1">
          <label class="text-xs text-slate-400">Nueva categoría de gasto</label>
          <input id="newCatName" placeholder="Ej. Transporte" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" />
        </div>
        <div>
          <label class="text-xs text-slate-400">Límite mensual</label>
          <input id="newCatLimit" type="number" min="0" value="1000" class="mt-1 w-32 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" />
        </div>
        <button id="addCatBtn" class="bg-green-500 hover:bg-green-600 text-white font-medium px-5 py-2.5 rounded-xl text-sm">+ Agregar</button>
      </div>`)}
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${bars || '<p class="text-slate-500">Sin categorías de gasto.</p>'}</div>`;

  container.querySelectorAll('[data-savelimite]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.savelimite;
    const val = parseFloat(container.querySelector(`[data-limite="${id}"]`).value) || 0;
    const cat = catById(id); cat.limite_presupuesto = val; await put('categorias', cat); await refreshState(); render('presupuestos'); toast('Límite actualizado', 'ok');
  }));
  container.querySelectorAll('[data-delcat]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Eliminar categoría? Las transacciones asociadas quedarán sin categoría.')) return;
    await del('categorias', b.dataset.delcat); await refreshState(); render('presupuestos'); toast('Categoría eliminada', 'ok');
  }));
  document.getElementById('addCatBtn').addEventListener('click', async () => {
    const name = document.getElementById('newCatName').value.trim();
    const limit = parseFloat(document.getElementById('newCatLimit').value) || 0;
    if (!name) return toast('Escribe un nombre', 'err');
    await put('categorias', { id: uid(), nombre_categoria: name, tipo_categoria: 'GASTO', limite_presupuesto: limit });
    await refreshState(); render('presupuestos'); toast('Categoría agregada', 'ok');
  });
}

/* ---------- BÓVEDA ---------- */
function renderBoveda() {
  const c = cuentaAhorro();
  const meta = c.meta || 50000;
  const pct = Math.min((c.saldo_actual / meta) * 100, 100);
  const R = 80, circ = 2 * Math.PI * R, offset = circ - (pct / 100) * circ;
  const traspasos = state.transacciones.filter((t) => t.tipo_movimiento === 'TRASPASO_AHORRO').slice(0, 8);

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${card(`
        <div class="p-6 flex flex-col items-center">
          <h3 class="text-white font-semibold mb-1">${c.nombre_cuenta}</h3>
          <p class="text-xs text-slate-500 mb-5">Aislada del flujo diario</p>
          <div class="relative w-56 h-56">
            <svg class="w-full h-full -rotate-90" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="${R}" fill="none" stroke="#1e293b" stroke-width="16" />
              <circle cx="100" cy="100" r="${R}" fill="none" stroke="url(#grad)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" style="transition:stroke-dashoffset 1s ease" />
              <defs><linearGradient id="grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22c55e"/><stop offset="100%" stop-color="#10b981"/></linearGradient></defs>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <div class="text-3xl font-extrabold text-white">${pct.toFixed(0)}%</div>
              <div class="text-xs text-slate-500">de la meta</div>
            </div>
          </div>
          <div class="text-center mt-5">
            <div class="text-2xl font-bold text-green-400">${fmt(c.saldo_actual)}</div>
            <div class="text-sm text-slate-500">Meta: ${fmt(meta)}</div>
            <div class="text-xs text-slate-500 mt-1">Faltan ${fmt(Math.max(meta - c.saldo_actual, 0))}</div>
          </div>
          <div class="flex items-center gap-2 mt-5">
            <input id="metaInput" type="number" min="0" value="${meta}" class="w-36 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" />
            <button id="saveMeta" class="text-sm bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">Fijar meta</button>
          </div>
        </div>`)}
      ${card(`
        <div class="p-5">
          <h3 class="text-white font-semibold mb-4">Historial de aportaciones</h3>
          <div class="space-y-2">
            ${traspasos.length ? traspasos.map((t) => `
              <div class="flex items-center justify-between bg-slate-800/50 rounded-xl px-4 py-3">
                <div><div class="text-sm text-white">${t.nota || 'Aportación'}</div><div class="text-xs text-slate-500">${t.fecha}</div></div>
                <div class="text-sky-400 font-semibold">+${fmt(t.monto)}</div>
              </div>`).join('') : '<p class="text-slate-500 text-sm">Aún no hay aportaciones. Usa el botón X → Apartar para Ahorro.</p>'}
          </div>
          <button id="quickSave" class="mt-4 w-full bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 font-medium py-3 rounded-xl text-sm">🔵 Apartar dinero ahora</button>
        </div>`)}
    </div>`;

  document.getElementById('saveMeta').addEventListener('click', async () => {
    const v = parseFloat(document.getElementById('metaInput').value) || 0;
    c.meta = v; await put('cuentas', c); await refreshState(); render('boveda'); toast('Meta actualizada', 'ok');
  });
  document.getElementById('quickSave').addEventListener('click', () => openModal('TRASPASO_AHORRO'));
}
