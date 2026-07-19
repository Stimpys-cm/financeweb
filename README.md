# 💠 FinancyX By Moises CM

Aplicación web de finanzas personales **100% local y privada**. No se conecta a
ninguna API, servidor ni base de datos en la nube: toda la persistencia vive en
tu navegador mediante **IndexedDB**. Al recargar la página, tus datos siguen ahí.

## 🚀 Uso

Abre `index.html` en cualquier navegador moderno. No requiere instalación ni
servidor. Las dependencias (Tailwind CSS y Chart.js) se cargan por CDN.

> Para trabajar sin conexión total puedes descargar ambas librerías localmente.

## 📁 Estructura del proyecto

```
financeweb/
├── index.html              # Estructura HTML y carga de scripts
├── css/
│   └── styles.css          # Estilos y animaciones
└── js/
    ├── tailwind.config.js  # Configuración de Tailwind (CDN)
    ├── db.js               # IndexedDB + datos semilla
    ├── state.js            # Estado en memoria y accesos rápidos
    ├── calculations.js     # Cálculos financieros
    ├── charts.js           # Gráficas (Chart.js)
    ├── views.js            # Render de las 4 pantallas
    ├── modal.js            # Formulario de transacciones + borrado
    ├── ui.js               # FAB, navegación, toasts, import/export
    └── app.js              # Punto de arranque
```

> El orden de los `<script>` en `index.html` importa: cada archivo usa
> funciones globales definidas en los anteriores.

## 🎛️ Módulos

1. **Dashboard General** — "Disponible En Mi Bolsillo" (ingresos del mes − gastos
   − reserva de presupuestos), desglose de las 3 carteras (Efectivo, Cuenta
   Principal, Cuenta de Ahorro Separada), gráfica de tendencia del balance neto y
   barras de ingresos/gastos de los últimos 7 días.
2. **Transacciones e Historial** — botón flotante "X" con acciones rápidas
   (Ingreso 🟢, Gasto 🔴, Apartar para Ahorro 🔵), historial filtrable con buscador.
3. **Presupuestos y Límites** — semáforo inteligente con barras de progreso que
   cambian de color (verde <50 %, amarillo 51-89 %, rojo >100 %).
4. **Bóveda de Ahorros** — cuenta de ahorro aislada con progreso circular hacia
   una meta financiera.

## 💾 Esquema de datos

- **CUENTAS**: `id, nombre_cuenta, saldo_actual, es_cuenta_ahorro, meta`
- **CATEGORIAS**: `id, nombre_categoria, tipo_categoria (INGRESO|GASTO), limite_presupuesto`
- **TRANSACCIONES**: `id, monto, tipo_movimiento (INGRESO|GASTO|TRASPASO_AHORRO), id_cuenta_origen, id_cuenta_destino, id_categoria, fecha, nota`

## ✨ Mejoras incluidas

- Datos semilla para apreciar la app desde el primer arranque.
- Exportar / importar respaldo en JSON y reiniciar datos.
- Eliminación de movimientos con reversión automática de saldos.
- Diseño responsivo con sidebar colapsable en móvil, toasts y animaciones.
- Alertas de saldo insuficiente antes de registrar.

## 🔒 Privacidad

Ningún dato sale de tu dispositivo. Puedes verificarlo en las herramientas de red
del navegador: solo se solicitan los CDN de las librerías de interfaz.
