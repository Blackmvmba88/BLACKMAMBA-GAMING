# BLACKMAMBA GAMING

Genesis v0.1.0 · Entertainment & Gaming Technologies
Una iniciativa de BlackMamba Corp para desarrollar videojuegos originales y tecnología comercial de entretenimiento digital. Mercado inicial previsto: México. Licencia propietaria pendiente de formalización.

Genesis incluye un portal, cuentas sintéticas, Mamba Reflex, clasificación, historial de créditos y métricas administrativas. Los créditos son gratuitos, no comprables, no transferibles y sin valor monetario. Consulta la [propuesta original](docs/genesis.md) para conocer el modelo comercial y el roadmap completo.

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

## Mamba Rally

Primera contrarreloj de BlackMamba Gaming. **Cañada del Cobre** es un tramo original
de tierra de 1,35 km con parcial a mitad de recorrido y récord local por navegador.

La escena usa geometría 3D original de Three.js para los autos, la pista y el
paisaje. Las mallas se generan en `apps/web/src/rally-scene.ts` y
`apps/web/src/rally-car.ts`. El modo
individual y el multijugador comparten la escena. En navegadores sin WebGL se
utiliza la vista Canvas 2D.

Desde `apps/web`, ejecuta `npm ci` y `npm run dev`. En el catálogo elige **Jugar
Mamba Rally** o abre [el tramo directamente](http://127.0.0.1:5173/?juego=rally).
El tramo se ejecuta en el navegador sin cuenta, API ni base de datos.

Usa flechas o WASD para acelerar, frenar y girar. Espacio cambia el agarre para
derrapar. En una pantalla táctil puedes mantener pulsados varios controles a la vez.
El tiempo comienza al pulsar **Iniciar tramo**. Salirse del camino reduce la velocidad.

### Garaje 3D

En **Garaje 3D** puedes inspeccionar el hatchback Mamba Cobre 01 y el coupé
Mamba Sierra 02 desde cualquier ángulo. Las vistas frontal, lateral, trasera
e inferior son accesos directos. Las carrocerías comparten el chasis y los
anclajes de las piezas de competición.

Elige pintura, ruedas de grava o asfalto, alerón, faros auxiliares, cubre
cárter y faldillas. El montaje cambia las mallas en la vista y se guarda en
este navegador. Al crear o unirte a una sala, el servidor valida y comparte
la configuración visual con los demás pilotos. Las piezas son cosméticas y
todos los pilotos conservan la misma física de carrera.

### Multijugador en línea

Admite salas de 2 a 8 pilotos. El anfitrión crea la sala y comparte el enlace o
el código. El servidor sincroniza la salida, simula los vehículos y publica la
clasificación. Al terminar se puede correr una revancha con la misma sala.

Desde `apps/web` con Node 24:

```sh
npm ci
npm run build
npm run rally
```

Abre [Mamba Rally](http://127.0.0.1:4188/?juego=rally), elige **Multijugador en
línea** y crea una sala. Para invitar desde otra red, ambos pilotos deben abrir
el mismo origen HTTPS que apunte al puerto 4188. El servidor de rally entrega el
juego y las rutas de sala sin depender de Genesis API ni PostgreSQL. Las salas
viven en memoria en una sola instancia y se cierran cuando queda vacía.

Para trabajar desde el catálogo con Vite, conserva el servidor de rally activo
en otra terminal. Vite envía las rutas de sala a `RALLY_ORIGIN` o al puerto 4188
por defecto. La carrera dura como máximo tres minutos tras la salida.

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
