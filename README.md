# Mi Contadorita

Prototipo de app web para una contadora que trabaja con clientes monotributistas.

- Clientes con validación de CUIT
- Facturación mensual, uso del tope de la categoría y período de recategorización
- Calendario de vencimientos (monotributo, Ingresos Brutos y recategorización)
- Honorarios con recordatorios por WhatsApp
- Resumen mensual imprimible para cada cliente

Es un solo archivo (`index.html`), sin backend: los datos quedan guardados en el navegador de cada persona y se pueden exportar e importar como respaldo en JSON. Trae 5 clientes ficticios de ejemplo, que se borran desde Configuración.

Topes de categorías: tabla de ARCA vigente desde el 1/08/2026.

## Versión real

La versión real (Vite + React + Firebase, para publicar en Vercel) está en la carpeta [`app/`](app/). Su [README](app/README.md) explica cómo ponerla en marcha.
