# BLACKMAMBA GAMING

Genesis v0.1.0 · Entertainment & Gaming Technologies
Una iniciativa de BlackMamba Corp para desarrollar videojuegos originales y tecnología comercial de entretenimiento digital. Mercado inicial previsto: México. Licencia propietaria pendiente de formalización.

Genesis incluye un portal, cuentas sintéticas, Mamba Reflex, clasificación, historial de créditos y métricas administrativas. Los créditos son gratuitos, no comprables, no transferibles y sin valor monetario. Consulta la [propuesta original](docs/genesis.md) para conocer el modelo comercial y el roadmap completo.

## Universo Genesis — roadmap creativo (propuesto)

Prioridad actual: diversión, piezas 3D, movimiento, física arcade y acabado audiovisual. Genesis v0.1 conserva el portal y Mamba Reflex. Los siguientes módulos son propuestas, no implementaciones verificadas.

| Juego | Dirección creativa |
| --- | --- |
| Mamba Racing | Carreras principalmente de asfalto, deportivos y competición; algunos circuitos dirt/rally y camionetas robustas |
| Mamba Monster | Juego independiente de Monster Trucks, obstáculos, saltos y acrobacias |
| Mamba Garage | Diseño, pintura y configuración de vehículos |
| Mamba Track Builder | Editor de circuitos, rampas, terrenos y escenarios |
| Mamba Arena | Acción arcade ficticia con escenarios y vehículos opcionales; futuro |
| Mamba Moto | Investigación opcional de inclinación, postura del piloto, cámara y control; sin compromiso de lanzamiento |

### Laboratorio de piezas, movimiento y efectos

- **Asset Lab:** chasis, carrocerías, ruedas, rines, dirección, suspensión, frenos, luces y accesorios independientes. Pivotes, escalas, ejes, colisionadores y niveles de detalle coherentes. Evaluar GLB/glTF.
- **Motion Lab:** rotación de ruedas según velocidad, dirección delantera, compresión y rebote de suspensión, transferencia visual de peso, balanceo, aceleración, frenado, saltos y aterrizajes. Separar animación visual de simulación.
- **Physics Lab:** agarre por superficie, tracción, deslizamiento lateral, derrape progresivo y recuperación. Parámetros por vehículo, paso fijo de simulación e interpolación visual.
- **FX Lab:** humo de neumáticos según deslizamiento, polvo en tierra, huellas de derrape, bruma, partículas, reflejos, sombras y luces de freno. Limitar partículas y reutilizar emisores.
- **Audio Lab:** motor según RPM y carga, cambios de marcha, rechinido según deslizamiento, rodadura por superficie, viento, suspensión e impactos virtuales. Música original de BlackMamba RECORDS con derechos verificados; sin publicación automática.
- **Camera & Controls:** seguimiento suave, cámaras baja y elevada, teclado y mando, sensibilidad configurable, HUD de velocidad, vueltas y cronómetro, opción de movimiento reducido.
- **Escenarios:** pista inicial de asfalto con curvas, rectas y zona de derrape; tierra secundaria para comparar agarre. Monster Truck tendrá terrenos propios.
- **Arquitectura:** evaluar módulos compartidos de vehículos, superficies, física, audio y partículas, manteniendo reglas y mapas independientes. No sustituir el stack existente sin prototipo comparativo.

### Orden de desarrollo y aceptación

| Etapa | Entregable | Criterio propuesto |
| --- | --- | --- |
| A | Vehículo modular y pista de pruebas | Escala, pivotes y colisiones correctos |
| B | Dirección, suspensión y derrape | Maniobras reproducibles a distintas tasas de render |
| C | Humo, polvo, huellas, bruma y sonido | Efectos sincronizados con eventos físicos y sin acumulación ilimitada |
| D | Carrera arcade de asfalto | Partida completa con vueltas, cronómetro y controles consistentes |
| E | Garage y editor de pistas | Activos exportables y reutilizables |
| F | Monster Truck independiente | Saltos, aterrizajes y obstáculos con física propia |

Medir FPS, tiempo de cuadro, memoria, latencia de control y estabilidad en el equipo de referencia. Objetivo provisional: 60 FPS en escritorio con calidad ajustable; no es un resultado medido. Conservar escenas reproducibles y registrar regresiones. Usar activos originales o con derechos verificados.

### Comercialización — fase futura

Evaluar acceso gratuito limitado, membresía premium sin ventajas competitivas compradas, venta de juegos, licencias B2B/white label y servicios de integración. Formalizar licencia propietaria, derechos de activos y revisar visibilidad del repositorio, demanda, costos y condiciones jurídicas antes de comercializar. Precios y cobros pendientes. Mantener créditos gratuitos sin valor monetario; no activar pagos, apuestas ni premios monetarios, ni realizar gastos o despliegues comerciales sin autorización.

## Arranque local

Requisitos: PostgreSQL 16, Python 3.13 con uv, y Node 24 con npm. Ejecuta todo desde la raíz del repositorio.

Arranca una instancia de PostgreSQL de desarrollo en el puerto 55432. Con una instancia existente, crea la base y adapta la URL en el comando de la API.

```sh
createdb -h 127.0.0.1 -p 55432 blackmamba_gaming
```

Como opción, Docker Compose prepara esa base y conserva su volumen. Usa esta opción como alternativa a la instancia anterior.

```sh
docker compose -f infra/compose.yml up -d
export DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:55432/blackmamba_gaming
```

En la terminal de la API, usa la URL anterior si ejecutaste Compose. Con PostgreSQL local y el rol del usuario actual, la URL de `.env.example` es el valor predeterminado. Las variables se leen del entorno del proceso.

```sh
cd apps/api
uv sync --locked --python 3.13
uv run --locked alembic upgrade head
GENESIS_DEMO=1 uv run --locked uvicorn app.main:app --host 127.0.0.1 --port 8000
```

En otra terminal:

```sh
cd apps/web
npm ci
npm run dev
```

Abre [la demo local](http://127.0.0.1:5173). En Perfil entra como `jugador` con `reflejos-demo`. Abre Mamba Reflex, completa las cinco rondas y consulta Créditos. Para ver las métricas, cierra sesión y entra como `admin` con `panel-demo`. Se emiten cinco créditos por partida completada, independientemente del resultado.

## Validación

Para las pruebas API, prepara una base desechable llamada `blackmamba_gaming_test` en la misma instancia. La prueba de integración limpia sus tablas de demo.

```sh
createdb -h 127.0.0.1 -p 55432 blackmamba_gaming_test
cd apps/api
export DATABASE_URL=postgresql+psycopg://localhost:55432/blackmamba_gaming_test
uv run --locked alembic upgrade head
uv run --locked alembic check
uv run --locked ruff check .
uv run --locked ruff format --check .
uv run --locked pytest -q
```

Con la API de demo activa y desde `apps/web`:

```sh
npm run lint
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

## Estado del sprint

- [Arquitectura](docs/architecture.md) y [decisión de diseño](docs/decisions/0001-monolito-modular.md)
- [Reglas de la demo y límites operativos](docs/compliance.md)
- [Seguridad](SECURITY.md) e [informe de validación](docs/validation.md)
