/* =========================================================================
   ui.js — FAB, navegación, sidebar móvil, toasts, import/export/reset
   ========================================================================= */

/* ---------- FAB (botón flotante "X") ---------- */
const fabBtn = document.getElementById('fabBtn');
const fabMenu = document.getElementById('fabMenu');
let fabOpen = false;

function closeFab() {
  fabOpen = false;
  fabMenu.classList.add('hidden'); fabMenu.classList.remove('flex');
  fabBtn.style.transform = '';
}

fabBtn.addEventListener('click', () => {
  fabOpen = !fabOpen;
  fabMenu.classList.toggle('hidden', !fabOpen);
  fabMenu.classList.toggle('flex', fabOpen);
  fabBtn.style.transform = fabOpen ? 'rotate(45deg)' : '';
});
fabMenu.querySelectorAll('[data-action]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.action)));

/* ---------- Modal: cierre ---------- */
document.getElementById('modalClose').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeFab(); } });

/* ---------- Navegación ---------- */
document.getElementById('nav').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-btn'); if (!btn) return;
  render(btn.dataset.view); closeSidebar();
});

/* ---------- Sidebar móvil ---------- */
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
function openSidebar() { sidebar.classList.remove('-translate-x-full'); overlay.classList.remove('hidden'); }
function closeSidebar() { if (window.innerWidth < 768) { sidebar.classList.add('-translate-x-full'); overlay.classList.add('hidden'); } }
document.getElementById('menuBtn').addEventListener('click', openSidebar);
overlay.addEventListener('click', closeSidebar);

/* ---------- Toast ---------- */
function toast(msg, type = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl text-sm font-medium shadow-lg ' +
    (type === 'ok' ? 'bg-green-500 text-white' : 'bg-red-500 text-white');
  t.classList.remove('hidden');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('hidden'), 2200);
}

/* ---------- Exportar / Importar / Reiniciar ---------- */
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = { version: DB_VERSION, exportado: new Date().toISOString(), ...state };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `financyx-backup-${todayISO()}.json`; a.click(); URL.revokeObjectURL(a.href);
  toast('Datos exportados', 'ok');
});

document.getElementById('importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data.cuentas || !data.transacciones) throw new Error('Formato inválido');
    for (const s of STORES) { await clearStore(s); for (const item of (data[s] || [])) await put(s, item); }
    await refreshState(); render(currentView); toast('Datos importados', 'ok');
  } catch (err) { toast('Error al importar: ' + err.message, 'err'); }
  e.target.value = '';
});

document.getElementById('resetBtn').addEventListener('click', async () => {
  if (!confirm('¿Borrar TODOS los datos y volver a los datos de ejemplo? Esta acción no se puede deshacer.')) return;
  for (const s of STORES) await clearStore(s);
  await seedIfEmpty(); await refreshState(); render(currentView); toast('Datos reiniciados', 'ok');
});
