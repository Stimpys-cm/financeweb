/* =========================================================================
   state.js — Estado en memoria y accesos rápidos
   ========================================================================= */
const state = { cuentas: [], categorias: [], transacciones: [] };

async function refreshState() {
  state.cuentas = await getAll('cuentas');
  state.categorias = await getAll('categorias');
  state.transacciones = (await getAll('transacciones')).sort((a, b) => (b.fecha + b.id).localeCompare(a.fecha + a.id));
}

const cuentaById = (id) => state.cuentas.find((c) => c.id === id);
const catById = (id) => state.categorias.find((c) => c.id === id);
const cuentaAhorro = () => state.cuentas.find((c) => c.es_cuenta_ahorro);
const cuentasFlujo = () => state.cuentas.filter((c) => !c.es_cuenta_ahorro);
