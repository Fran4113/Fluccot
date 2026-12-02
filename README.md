# Photon Labs — A01744478

Sitio estático del proyecto académico TE1020: portada ilustrada, laboratorio solar y cotizador de seis modelos de paneles vendidos por pallet. Abre `index.html` en un navegador. No requiere instalación ni base de datos.

## Archivos principales

- `index.html`, `styles.css`, `site-effects.js`: portada, panel 3D y carrusel de fotografías.
- `simulador.html`, `simulador.css`, `simulador.js`, `solar-model.js`: experiencias de una celda y un panel ilustrativo de 400 W.
- `quote-model.js`, `cotizador.js`, `cotizador.css`: catálogo, carrito, casa ilustrada, estimación y resumen descargable.
- `page-transitions.js`: transiciones compartidas entre portada y simulador.

Three.js r128 se carga desde cdnjs. Si falla WebGL o la conexión, la portada conserva una ilustración y los controles de luz. Las fotografías del carrusel requieren conexión. El cotizador y el simulador no necesitan servicios externos.

## Catálogo y precios

El catálogo está en `quote-model.js`. `price` es el precio del **pallet completo antes de IVA**, `units` es el número de paneles incluidos y `watts` es la potencia nominal de cada panel. Una unidad del carrito representa un pallet, no un panel individual.

Los seis precios se transcribieron de las capturas compartidas por el propietario el 1 de diciembre de 2026. No son precios obtenidos en tiempo real ni una garantía de disponibilidad. El resumen separa subtotal, IVA calculado al 16 % y total. No incluye instalación, inversor, estructura, protecciones ni envío.

El carrito se guarda únicamente en el almacenamiento local del navegador. El botón de cotización crea un resumen; no procesa pagos, no envía pedidos y no contacta al proveedor. El formulario de contacto prepara texto para copiar y no envía datos.

## Estimación de ahorro

Producción anual = potencia nominal en kW × horas de sol pico al día × 365 × rendimiento. El mes promedio equivale a 365/12 días. El ahorro usa la parte de producción aprovechada, limitada al consumo mensual, multiplicada por la tarifa introducida. El anual equivale a doce meses del mismo escenario.

Los valores iniciales son ejemplos editables. No reproduce tarifas CFE, estacionalidad, pagos por excedentes, cargos fijos, compatibilidad eléctrica ni el espacio real del techo. La ilustración representa hasta doce paneles; todos los paneles incluidos en los pallets cuentan en el cálculo. La simulación de la celda tiene otra escala y no se usa para cotizar.

## Comprobaciones

Ejecuta `node --test tests/models.test.cjs` desde esta carpeta. Las pruebas cubren precios, cantidad de paneles por pallet, redondeo monetario, IVA, límites de ahorro y comportamiento de los modelos solares.

## Publicación

El repositorio es `fran4113/photon-labs-a01744478`; GitHub Pages sirve la raíz de `main`. **Pedir autorización explícita al propietario antes de cada subida.** Conservar juntos los HTML, CSS, JavaScript y `assets`.
