/* =========================================================================
   modal.js — Formulario de registro de transacciones y borrado con reversión
   ========================================================================= */
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const txForm = document.getElementById('txForm');

function openModal(tipo) {
  closeFab();
  const titles = { INGRESO: '🟢 Registrar Ingreso', GASTO: '🔴 Registrar Gasto', TRASPASO_AHORRO: '🔵 Apartar para Ahorro' };
  modalTitle.textContent = titles[tipo];
  const flujo = cuentasFlujo();
  const cats = state.categorias.filter((c) => c.tipo_categoria === (tipo === 'INGRESO' ? 'INGRESO' : 'GASTO'));

  let fields = `
    <input type="hidden" name="tipo" value="${tipo}" />
    <div>
      <label class="text-xs text-slate-400">Monto</label>
      <input name="monto" type="number" step="0.01" min="0.01" required autofocus class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" placeholder="0.00" />
    </div>`;

  if (tipo === 'TRASPASO_AHORRO') {
    fields += `
      <div>
        <label class="text-xs text-slate-400">Desde (cuenta de flujo)</label>
        <select name="origen" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40">
          ${flujo.map((c) => `<option value="${c.id}">${c.nombre_cuenta} (${fmt(c.saldo_actual)})</option>`).join('')}
        </select>
      </div>
      <div class="text-xs text-slate-500 bg-sky-500/10 rounded-lg px-3 py-2">→ Se sumará a: <b class="text-sky-400">${cuentaAhorro().nombre_cuenta}</b></div>`;
  } else {
    fields += `
      <div>
        <label class="text-xs text-slate-400">Cuenta</label>
        <select name="origen" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40">
          ${flujo.map((c) => `<option value="${c.id}">${c.nombre_cuenta} (${fmt(c.saldo_actual)})</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="text-xs text-slate-400">Categoría</label>
        <select name="categoria" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40">
          ${cats.map((c) => `<option value="${c.id}">${c.nombre_categoria}</option>`).join('')}
        </select>
      </div>`;
  }

  fields += `
    <div>
      <label class="text-xs text-slate-400">Fecha</label>
      <input name="fecha" type="date" value="${todayISO()}" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" />
    </div>
    <div>
      <label class="text-xs text-slate-400">Nota (opcional)</label>
      <input name="nota" class="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-green-500/40" placeholder="Descripción..." />
    </div>
    <button type="submit" class="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-xl transition">Guardar</button>`;

  txForm.innerHTML = fields;
  modal.classList.remove('hidden'); modal.classList.add('flex');
  setTimeout(() => txForm.querySelector('[name=monto]').focus(), 50);
}

function closeModal() { modal.classList.add('hidden'); modal.classList.remove('flex'); }

txForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(txForm);
  const tipo = f.get('tipo');
  const monto = parseFloat(f.get('monto'));
  if (!monto || monto <= 0) return toast('Monto inválido', 'err');
  const origen = cuentaById(f.get('origen'));
  const fecha = f.get('fecha') || todayISO();
  const nota = f.get('nota') || '';

  const trans = { id: uid(), monto, tipo_movimiento: tipo, id_cuenta_origen: origen.id, id_cuenta_destino: null, id_categoria: null, fecha, nota };

  if (tipo === 'INGRESO') {
    origen.saldo_actual += monto;
    trans.id_categoria = f.get('categoria');
  } else if (tipo === 'GASTO') {
    if (origen.saldo_actual < monto && !confirm('Saldo insuficiente en la cuenta. ¿Registrar de todos modos (saldo negativo)?')) return;
    origen.saldo_actual -= monto;
    trans.id_categoria = f.get('categoria');
  } else { // TRASPASO_AHORRO
    const ahorro = cuentaAhorro();
    if (origen.saldo_actual < monto && !confirm('Saldo insuficiente para el traspaso. ¿Continuar de todos modos?')) return;
    origen.saldo_actual -= monto;
    ahorro.saldo_actual += monto;
    trans.id_cuenta_destino = ahorro.id;
    await put('cuentas', ahorro);
  }
  await put('cuentas', origen);
  await put('transacciones', trans);
  await refreshState();
  closeModal();
  render(currentView);
  toast('Movimiento registrado', 'ok');
});

async function deleteTransaction(id) {
  if (!confirm('¿Eliminar este movimiento? Se revertirá el saldo de las cuentas.')) return;
  const t = state.transacciones.find((x) => x.id === id);
  if (!t) return;
  const origen = cuentaById(t.id_cuenta_origen);
  if (t.tipo_movimiento === 'INGRESO' && origen) origen.saldo_actual -= t.monto;
  else if (t.tipo_movimiento === 'GASTO' && origen) origen.saldo_actual += t.monto;
  else if (t.tipo_movimiento === 'TRASPASO_AHORRO') {
    if (origen) origen.saldo_actual += t.monto;
    const dest = cuentaById(t.id_cuenta_destino); if (dest) { dest.saldo_actual -= t.monto; await put('cuentas', dest); }
  }
  if (origen) await put('cuentas', origen);
  await del('transacciones', id);
  await refreshState();
  render(currentView);
  toast('Movimiento eliminado', 'ok');
}
