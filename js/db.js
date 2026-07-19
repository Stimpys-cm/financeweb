/* =========================================================================
   db.js — Persistencia local con IndexedDB + datos semilla
   ========================================================================= */
const DB_NAME = 'financyx_db';
const DB_VERSION = 1;
const STORES = ['cuentas', 'categorias', 'transacciones'];
let db = null;

/* ---------- Utilidades globales ---------- */
const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 }).format(n || 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayISO = () => new Date().toISOString().slice(0, 10);

/* ---------- Apertura y helpers CRUD ---------- */
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      STORES.forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); });
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(db); };
    req.onerror = (e) => reject(e.target.error);
  });
}

function tx(store, mode = 'readonly') { return db.transaction(store, mode).objectStore(store); }

function getAll(store) {
  return new Promise((res, rej) => { const r = tx(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function put(store, obj) {
  return new Promise((res, rej) => { const r = tx(store, 'readwrite').put(obj); r.onsuccess = () => res(obj); r.onerror = () => rej(r.error); });
}
function del(store, id) {
  return new Promise((res, rej) => { const r = tx(store, 'readwrite').delete(id); r.onsuccess = () => res(); r.onerror = () => rej(r.error); });
}
function clearStore(store) {
  return new Promise((res, rej) => { const r = tx(store, 'readwrite').clear(); r.onsuccess = () => res(); r.onerror = () => rej(r.error); });
}

/* ---------- Datos semilla (solo si la base está vacía) ---------- */
async function seedIfEmpty() {
  const cuentas = await getAll('cuentas');
  if (cuentas.length) return;

  const cEfectivo = { id: uid(), nombre_cuenta: 'Efectivo / Cartera', saldo_actual: 3200, es_cuenta_ahorro: false };
  const cPrincipal = { id: uid(), nombre_cuenta: 'Cuenta Principal', saldo_actual: 18500, es_cuenta_ahorro: false };
  const cAhorro = { id: uid(), nombre_cuenta: 'Cuenta de Ahorro Separada', saldo_actual: 12000, es_cuenta_ahorro: true, meta: 50000 };
  for (const c of [cEfectivo, cPrincipal, cAhorro]) await put('cuentas', c);

  const cats = [
    { id: uid(), nombre_categoria: 'Salario', tipo_categoria: 'INGRESO', limite_presupuesto: 0 },
    { id: uid(), nombre_categoria: 'Freelance', tipo_categoria: 'INGRESO', limite_presupuesto: 0 },
    { id: uid(), nombre_categoria: 'Comida', tipo_categoria: 'GASTO', limite_presupuesto: 4000 },
    { id: uid(), nombre_categoria: 'Ropa', tipo_categoria: 'GASTO', limite_presupuesto: 1500 },
    { id: uid(), nombre_categoria: 'Combustible', tipo_categoria: 'GASTO', limite_presupuesto: 2000 },
    { id: uid(), nombre_categoria: 'Entretenimiento', tipo_categoria: 'GASTO', limite_presupuesto: 1200 },
    { id: uid(), nombre_categoria: 'Gimnasio/Suplementos', tipo_categoria: 'GASTO', limite_presupuesto: 1000 },
  ];
  for (const c of cats) await put('categorias', c);

  const catBy = (n) => cats.find((c) => c.nombre_categoria === n).id;
  const daysAgo = (d) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString().slice(0, 10); };
  const seedTx = [
    { monto: 15000, tipo_movimiento: 'INGRESO', id_cuenta_origen: cPrincipal.id, id_categoria: catBy('Salario'), fecha: daysAgo(6), nota: 'Salario quincenal' },
    { monto: 350, tipo_movimiento: 'GASTO', id_cuenta_origen: cEfectivo.id, id_categoria: catBy('Comida'), fecha: daysAgo(6), nota: 'Súper' },
    { monto: 800, tipo_movimiento: 'GASTO', id_cuenta_origen: cPrincipal.id, id_categoria: catBy('Combustible'), fecha: daysAgo(5), nota: 'Gasolina' },
    { monto: 2500, tipo_movimiento: 'INGRESO', id_cuenta_origen: cPrincipal.id, id_categoria: catBy('Freelance'), fecha: daysAgo(4), nota: 'Proyecto web' },
    { monto: 420, tipo_movimiento: 'GASTO', id_cuenta_origen: cEfectivo.id, id_categoria: catBy('Comida'), fecha: daysAgo(4), nota: 'Restaurante' },
    { monto: 600, tipo_movimiento: 'GASTO', id_cuenta_origen: cPrincipal.id, id_categoria: catBy('Entretenimiento'), fecha: daysAgo(3), nota: 'Cine y streaming' },
    { monto: 900, tipo_movimiento: 'GASTO', id_cuenta_origen: cPrincipal.id, id_categoria: catBy('Ropa'), fecha: daysAgo(2), nota: 'Tenis' },
    { monto: 3000, tipo_movimiento: 'TRASPASO_AHORRO', id_cuenta_origen: cPrincipal.id, id_cuenta_destino: cAhorro.id, id_categoria: null, fecha: daysAgo(2), nota: 'Ahorro mensual' },
    { monto: 300, tipo_movimiento: 'GASTO', id_cuenta_origen: cEfectivo.id, id_categoria: catBy('Gimnasio/Suplementos'), fecha: daysAgo(1), nota: 'Proteína' },
    { monto: 250, tipo_movimiento: 'GASTO', id_cuenta_origen: cEfectivo.id, id_categoria: catBy('Comida'), fecha: daysAgo(0), nota: 'Desayuno' },
  ];
  for (const t of seedTx) await put('transacciones', { id: uid(), ...t });
}
