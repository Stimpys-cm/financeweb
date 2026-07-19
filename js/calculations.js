/* =========================================================================
   calculations.js — Cálculos financieros derivados del estado
   ========================================================================= */
function inCurrentMonth(iso) { return iso.slice(0, 7) === todayISO().slice(0, 7); }

function ingresosMes() {
  return state.transacciones
    .filter((t) => t.tipo_movimiento === 'INGRESO' && inCurrentMonth(t.fecha))
    .reduce((s, t) => s + t.monto, 0);
}

function gastosMes() {
  return state.transacciones
    .filter((t) => t.tipo_movimiento === 'GASTO' && inCurrentMonth(t.fecha))
    .reduce((s, t) => s + t.monto, 0);
}

function limitesTotales() {
  return state.categorias
    .filter((c) => c.tipo_categoria === 'GASTO')
    .reduce((s, c) => s + (c.limite_presupuesto || 0), 0);
}

function gastadoPorCategoria(catId) {
  return state.transacciones
    .filter((t) => t.tipo_movimiento === 'GASTO' && t.id_categoria === catId && inCurrentMonth(t.fecha))
    .reduce((s, t) => s + t.monto, 0);
}

/**
 * "Disponible En Mi Bolsillo":
 * Ingresos del mes − gastos del mes − reserva de presupuestos aún NO gastada.
 * Es el dinero libre real para el día a día.
 */
function disponibleBolsillo() {
  const gastadoPorCat = {};
  state.transacciones
    .filter((t) => t.tipo_movimiento === 'GASTO' && inCurrentMonth(t.fecha))
    .forEach((t) => { gastadoPorCat[t.id_categoria] = (gastadoPorCat[t.id_categoria] || 0) + t.monto; });

  const reservaPresupuestos = state.categorias
    .filter((c) => c.tipo_categoria === 'GASTO')
    .reduce((s, c) => {
      const gastado = gastadoPorCat[c.id] || 0;
      return s + Math.max((c.limite_presupuesto || 0) - gastado, 0);
    }, 0);

  return ingresosMes() - gastosMes() - reservaPresupuestos;
}
