/* =========================================================================
   app.js — Punto de arranque de FinancyX By Moises CM
   ========================================================================= */
(async function init() {
  document.getElementById('todayDate').textContent =
    new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  try {
    await openDB();
    await seedIfEmpty();
    await refreshState();
    render('dashboard');
  } catch (err) {
    container.innerHTML = `<div class="text-red-400 p-6">Error al iniciar la base local: ${err.message}</div>`;
  }
})();
