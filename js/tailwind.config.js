/* Configuración de Tailwind (CDN). Debe cargarse tras el script de Tailwind. */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        brand: { 500: '#22c55e', 600: '#16a34a' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
};
