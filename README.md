# Banca Lit · Web Components para banca digital

Componentes web reutilizables construidos con **Lit** y **JavaScript (ES6+)** para una banca digital de ejemplo: cuentas, movimientos, transferencias y un asistente virtual que abre las pantallas con la información ya precargada mediante **deep links**.

**Demo:** https://alessandrorg.github.io/lit-banca-components/

> Todos los datos son ficticios. La API bancaria es una simulación en memoria con latencia y fallos de red aleatorios para ejercitar el manejo de errores.

## Qué demuestra

| Tema | Dónde |
| --- | --- |
| **Web Components con Lit y Shadow DOM**: componentes encapsulados, propiedades reactivas y eventos personalizados (`composed`) | [`src/components/`](src/components) |
| **Tematización** con variables CSS que atraviesan el Shadow DOM, modo claro y oscuro | [`index.html`](index.html), [`shared-styles.js`](src/components/shared-styles.js) |
| **Deep links con información precargada**, con lista blanca de rutas y parámetros | [`src/router/deep-link.js`](src/router/deep-link.js) |
| **Asistente virtual** que convierte una petición en lenguaje natural en una acción o un deep link | [`src/services/assistant.js`](src/services/assistant.js), [`bank-assistant.js`](src/components/bank-assistant.js) |
| **Integración con API** y **manejo de excepciones**: errores tipados, reintentos solo en fallos de red, cancelación con `AbortController` y mensajes claros para el usuario | [`src/services/banking-api.js`](src/services/banking-api.js), [`banca-app.js`](src/app/banca-app.js) |
| **Validación de formularios** accesible (`aria-invalid`, `aria-describedby`, foco en el primer error) | [`bank-transfer-form.js`](src/components/bank-transfer-form.js), [`validation.js`](src/utils/validation.js) |
| **Pruebas** unitarias y de componentes con Vitest | [`test/`](test) |
| **Integración continua**: pruebas, build y publicación en GitHub Pages en cada push | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

## Componentes

| Etiqueta | Propiedades | Eventos |
| --- | --- | --- |
| `<bank-account-card>` | `account` | `account-select` |
| `<bank-transaction-list>` | `transactions`, `loading`, `error` | `retry` |
| `<bank-transfer-form>` | `accounts`, `prefill`, `submitting`, `serverError` | `transfer-submit` |
| `<bank-assistant>` | `accounts`, `initialQuery` | `assistant-navigate` |

`<banca-app>` es el contenedor: escucha el hash de la URL, carga los datos y conecta los componentes con la API.

## Deep links

| Enlace | Resultado |
| --- | --- |
| `#/cuentas` | Resumen de cuentas |
| `#/movimientos?cuenta=nomina` | Movimientos de una cuenta |
| `#/transferir?origen=nomina&destino=ahorro&monto=500&concepto=Renta` | Transferencia con los datos precargados |
| `#/asistente?q=manda 1,200 a viaje` | El asistente recibe la petición y responde con el enlace precargado |

Las rutas y parámetros desconocidos se descartan y los montos inválidos se ignoran, así que un enlace externo no puede inyectar datos que la vista no espera.

## Asistente virtual

Ejemplos de peticiones que entiende:

- "Transfiere 500 de nómina a ahorro" → abre la transferencia con origen, destino y monto.
- "Manda $1,200.50 a viaje" → identifica que *viaje* es el destino.
- "¿Cuál es mi saldo de ahorro?" → responde con el saldo.
- "Ver movimientos de nómina" → abre los movimientos de esa cuenta.

## Ejecutar

Requiere Node.js 20 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:5173
npm test         # pruebas con Vitest
npm run build    # build de producción en dist/
```

## Estructura

```
src/
├── app/banca-app.js          # contenedor, ruteo por hash y llamadas a la API
├── components/               # Web Components reutilizables (Lit + Shadow DOM)
├── router/deep-link.js       # lectura y construcción de deep links
├── services/
│   ├── banking-api.js        # API simulada, errores tipados y reintentos
│   └── assistant.js          # interpretación de peticiones del asistente
└── utils/                    # formato de moneda y fechas, validaciones
test/                         # pruebas de lógica y de componentes
```

## Decisiones técnicas

- **Transferencias sin reintento automático.** Las consultas se reintentan ante fallos de red, pero una transferencia no, porque repetirla podría duplicar el cargo.
- **Montos en centavos** dentro de la API, para evitar errores de punto flotante.
- **Cancelación de peticiones.** Al cambiar de cuenta rápido, la consulta anterior se cancela para que una respuesta tardía no pise a la nueva.
- **Sin dependencias de UI.** Solo Lit; los estilos viven en cada componente.
