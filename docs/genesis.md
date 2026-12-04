# BLACKMAMBA GAMING

> Propuesta original de Genesis. El README describe el estado de implementación.

Genesis v0.1.0 — Entertainment & Gaming Technologies

Una iniciativa de BlackMamba Corp para construir videojuegos originales, experiencias interactivas y tecnología comercial de entretenimiento digital.
Construir, medir, validar y evolucionar. El negocio debe generar valor tecnológico, no depender de las pérdidas de los jugadores.

Estado: arquitectura propuesta; implementación y pruebas pendientes.
Repositorio propuesto: BLACKMAMBA-GAMING (privado).
Mercado inicial: México.
Licencia: propietaria; pendiente de formalización.

## 1. Misión
Construir una plataforma modular, escalable y auditable inspirada en la organización visual de portales de gaming: catálogo, banners, navegación por categorías, perfiles, recompensas, torneos y paneles administrativos. Todos los activos, marcas y juegos deberán ser originales o contar con licencia válida.

La primera versión utiliza exclusivamente créditos virtuales gratuitos, no comprables, no transferibles y sin posibilidad de retiro o conversión a dinero. No incluye apuestas reales, depósitos, premios monetarios ni enlaces de afiliación a casinos.

## 2. Modelo comercial
| Producto | Monetización propuesta |
| --- | --- |
| Portal de entretenimiento | Membresías por funciones adicionales, sin ventajas competitivas compradas |
| Juegos originales | Licencias B2B y venta de juegos independientes |
| Plataforma white label | Suscripción empresarial y personalización |
| Servicios de integración | Desarrollo, soporte y mantenimiento |
| BlackMamba RECORDS | Licencias de música y efectos sonoros con derechos verificados |
| Programa de socios | Comisión sobre ventas verificadas de licencias, no sobre pérdidas de jugadores |


Validar demanda y costos antes de comprometer recursos. Cualquier expansión hacia apuestas o premios de valor económico constituye otro proyecto y requiere autorización expresa, evaluación jurídica y cumplimiento regulatorio independiente.

## 3. Arquitectura
```mermaid
flowchart TD
  U[Usuarios y socios] --> W[Web App]
  W --> A[API Gateway]
  A --> I[Identity Core]
  A --> G[Game Core]
  A --> L[Virtual Credit Ledger]
  A --> T[Tournament Core]
  A --> P[Partner Core]
  A --> B[Business Admin]
  I --> D[(PostgreSQL)]
  G --> D
  L --> D
  T --> D
  P --> D
  B --> D
  L --> Q[Audit Core Adapter]
  G --> Q
  P --> Q
  B --> Q
  Q --> O[Observability]
```
| Módulo | Responsabilidad |
| --- | --- |
| Identity Core | Registro, sesiones, roles y privacidad |
| Game Core | Motor de reglas, sesiones, puntuaciones y validación en servidor |
| Virtual Credit Ledger | Créditos gratuitos con transacciones atómicas e idempotentes |
| Tournament Core | Clasificaciones, competencias gratuitas y resultados |
| Partner Core | Socios y atribución de ventas de software |
| Business Admin | Gestión de catálogo, usuarios, incidencias y licencias |
| Audit Core Adapter | Contrato de eventos, integridad y trazabilidad |
| Observability | Métricas, errores, rendimiento y alertas |


Empezar como monolito modular, no como una red de microservicios. Separar componentes cuando las mediciones lo justifiquen.

## 4. Stack inicial
- Frontend: React, TypeScript, Vite; CSS responsivo.
- Backend: Python, FastAPI, Pydantic, SQLAlchemy y Alembic.
- Datos: PostgreSQL; pruebas de integración sobre PostgreSQL.
- Juegos: Canvas 2D; Three.js solo cuando un juego lo requiera.
- Pruebas: Pytest, Vitest y Playwright.
- Calidad: Ruff, ESLint, TypeScript strict, GitHub Actions.
- Entorno: Docker Compose opcional; desarrollo local compatible con macOS ARM64.
- Integración futura: BlackMamba Audit Core, tras comprobar su contrato y disponibilidad.

## 5. Experiencia de usuario
Identidad visual: negro obsidiana, verde esmeralda, dorado, tipografía legible y animaciones moderadas. Diseño adaptable a móvil y escritorio, accesible por teclado, con opción de movimiento reducido.

Pantallas mínimas: inicio, catálogo, detalle de juego, área de juego, perfil, clasificación, historial de créditos, portal de socios y administración. Mostrar de forma permanente que los créditos no tienen valor monetario. Sin mecanismos engañosos, presión de compra ni recompensas condicionadas a pérdidas.

## 6. Estructura prevista del repositorio
```text
BLACKMAMBA-GAMING/
├── README.md
├── SECURITY.md
├── .env.example
├── .gitignore
├── .github/workflows/ci.yml
├── apps/
│   ├── web/
│   └── api/
│       ├── app/
│       │   ├── identity/
│       │   ├── games/
│       │   ├── ledger/
│       │   ├── tournaments/
│       │   ├── partners/
│       │   ├── admin/
│       │   └── audit/
│       └── tests/
├── packages/
│   ├── game-sdk/
│   └── ui/
├── infra/
├── docs/
│   ├── architecture.md
│   ├── decisions/
│   └── compliance.md
└── experiments/
```


## 7. Contrato API inicial (propuesto)
```text
GET  /health
GET  /v1/games
POST /v1/game-sessions
POST /v1/game-sessions/{id}/actions
GET  /v1/game-sessions/{id}
GET  /v1/me/credits
GET  /v1/me/credit-events
GET  /v1/leaderboards/{game_id}
GET  /v1/admin/metrics
```

El servidor valida acciones, puntuaciones, permisos y límites. El cliente nunca decide el saldo ni certifica su propia puntuación. Los eventos de crédito incluyen identificador único, usuario, motivo, delta entero, fecha UTC y clave de idempotencia. Prohibir saldos negativos y duplicación por reintentos o concurrencia.

## 8. Roadmap
| Fase | Entregable | Criterio de aceptación |
| --- | --- | --- |
| 000 — Foundation | Repo, README, ADR, scaffold y CI | Build reproducible y pruebas iniciales verdes |
| 001 — Genesis | Portal, sesiones y un juego original de habilidad | Partida completa con puntuación validada en servidor |
| 002 — Ledger | Créditos gratuitos e historial | Pruebas de concurrencia, idempotencia y autorización |
| 003 — Arena | Clasificaciones y torneos gratuitos | Resultados reproducibles y controles antifraude |
| 004 — Business | Panel administrativo y socios de licencias | Roles, atribución y trazabilidad verificables |
| 005 — Product | Empaquetado, documentación y demo | Piloto controlado; métricas y costos documentados |


Primer juego sugerido: Mamba Reflex, reto de habilidad y precisión con puntuación por tiempo y aciertos. No emplea apuestas ni premios monetarios.

## 9. Calidad, seguridad y evidencia
- No guardar secretos, contraseñas, tokens ni datos personales en Git o logs.
- Roles mínimos, sesiones seguras, validación de entrada y limitación de peticiones.
- Pruebas de acceso entre usuarios, alteración de puntuaciones y abuso de reintentos.
- Migraciones reversibles, respaldos y pruebas de restauración.
- Auditoría de dependencias, licencias y derechos de recursos visuales y musicales.
- Objetivo inicial: p95 de API inferior a 300 ms en una prueba documentada de 20 usuarios concurrentes, excluyendo servicios externos; no es un resultado medido.
- Medir latencia, memoria, errores, retención, finalización de partidas y costos sin introducir métricas que incentiven juego compulsivo.
Cada sprint registra commit, archivos modificados, comandos ejecutados, resultados, errores y limitaciones. Distinguir siempre lo propuesto, implementado, probado, integrado y desplegado.

## 10. Directiva para Codex — Sprint 000/001
1. Inspeccionar el repositorio y el entorno; preservar trabajo previo. Si está vacío, inicializar la arquitectura mínima.
2. Trabajar en la rama feat/genesis-v01; no fusionar a main ni desplegar sin revisión.
3. Crear el frontend, API, configuración y CI. Usar datos de prueba sintéticos.
4. Implementar el portal y Mamba Reflex como corte vertical funcional. Validar puntuaciones en servidor.
5. Agregar pruebas de unidad, integración y flujo completo, incluyendo autorización y manipulación de puntuaciones.
6. Ejecutar pruebas, lint y build reales. Si falta una dependencia o acceso, documentar el bloqueo; no inventar resultados.
7. Entregar una demo local, instrucciones de arranque verificadas, informe de pruebas y próximos pasos.
Restricciones: no realizar cargos, no publicar música, no activar pagos ni apuestas reales, no utilizar secretos de producción, no copiar activos de terceros, no ejecutar operaciones destructivas sin autorización. No marcar como terminado lo que no haya sido comprobado.

## 11. Definición de terminado
Genesis v0.1 se considera listo cuando una persona puede abrir el portal, iniciar y terminar una partida, consultar su resultado y verificar su historial de créditos virtuales gratuitos; un administrador autorizado puede consultar las métricas; las pruebas y el build pasan en CI; y existe documentación reproducible del arranque local.
BLACKMAMBA CORP — GAMING DIVISION
Engineering · Entertainment · Intelligence
