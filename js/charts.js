/* =========================================================================
   charts.js — Gráficas con Chart.js
   ========================================================================= */
let charts = {};
function destroyCharts() { Object.values(charts).forEach((c) => c && c.destroy()); charts = {}; }

function chartOpts(single = false) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: !single, labels: { color: '#94a3b8', usePointStyle: true } },
      tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${fmt(c.parsed.y)}` } },
    },
    scales: {
      x: { grid: { color: 'rgba(148,163,184,.08)' }, ticks: { color: '#64748b' } },
      y: { grid: { color: 'rgba(148,163,184,.08)' }, ticks: { color: '#64748b', callback: (v) => '$' + (v / 1000).toFixed(0) + 'k' } },
    },
  };
}

/** Balance neto total reconstruido día a día durante los últimos 30 días. */
function buildTrendChart() {
  const days = [];
  for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d.toISOString().slice(0, 10)); }

  const saldoTotalActual = state.cuentas.reduce((s, c) => s + c.saldo_actual, 0);

  // Variación neta por día (los traspasos no cambian el neto total).
  const netByDay = {};
  state.transacciones.forEach((t) => {
    if (t.tipo_movimiento === 'TRASPASO_AHORRO') return;
    const delta = t.tipo_movimiento === 'INGRESO' ? t.monto : -t.monto;
    netByDay[t.fecha] = (netByDay[t.fecha] || 0) + delta;
  });

  // Caminamos hacia atrás desde el saldo actual para conocer el saldo al cierre de cada día.
  const acc = {};
  let bal = saldoTotalActual;
  for (const d of days.slice().reverse()) { acc[d] = bal; bal -= (netByDay[d] || 0); }
  const serie = days.map((d) => acc[d]);

  charts.trend = new Chart(document.getElementById('chartTrend'), {
    type: 'line',
    data: {
      labels: days.map((d) => d.slice(5)),
      datasets: [{
        label: 'Balance neto', data: serie,
        borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,.12)',
        fill: true, tension: .35, pointRadius: 0, borderWidth: 2,
      }],
    },
    options: chartOpts(true),
  });
}

/** Ingresos (verde) vs gastos (rojo) de los últimos 7 días. */
function buildWeekChart() {
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d.toISOString().slice(0, 10)); }

  const ing = days.map((d) => state.transacciones.filter((t) => t.tipo_movimiento === 'INGRESO' && t.fecha === d).reduce((s, t) => s + t.monto, 0));
  const gas = days.map((d) => state.transacciones.filter((t) => t.tipo_movimiento === 'GASTO' && t.fecha === d).reduce((s, t) => s + t.monto, 0));

  charts.week = new Chart(document.getElementById('chartWeek'), {
    type: 'bar',
    data: {
      labels: days.map((d) => new Date(d + 'T00:00').toLocaleDateString('es-MX', { weekday: 'short' })),
      datasets: [
        { label: 'Ingresos', data: ing, backgroundColor: '#22c55e', borderRadius: 6 },
        { label: 'Gastos', data: gas, backgroundColor: '#f43f5e', borderRadius: 6 },
      ],
    },
    options: chartOpts(),
  });
}
