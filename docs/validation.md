# Validación de Genesis

El historial de Git identifica los archivos y revisiones del sprint. El workflow Genesis CI repite la validación en GitHub Actions.

## Comandos

Consulta [el README](../README.md) para reproducir pytest, Ruff, Alembic, Vitest, ESLint, TypeScript, Vite y Playwright. Se probó sobre PostgreSQL 16 con datos sintéticos.

## Resultados locales · 4 de diciembre de 2026

| Verificación | Resultado |
| --- | --- |
| Alembic upgrade, downgrade y upgrade en la base desechable | Pasó |
| Alembic check contra PostgreSQL | Sin cambios pendientes |
| Pytest | 7 pruebas pasaron, incluida la emisión única con seis reintentos simultáneos, control de acceso y rechazo de puntuación enviada por el cliente |
| Ruff y ESLint | Pasaron |
| TypeScript y Vite | Build de producción generado |
| Vitest | 1 prueba pasó |
| Playwright con el build de producción | 2 flujos pasaron, escritorio y móvil emulado |

La primera ejecución E2E encontró un bloqueo de Vite al coexistir con la demo. El ejecutor quedó configurado para comprobar el build mediante Vite Preview en otro puerto. La repetición pasó con la demo activa. Pytest registró una advertencia de deprecación del adaptador de prueba HTTP de Starlette.

## Límites

El alcance corresponde a una demo local. El perfil utiliza cuentas sintéticas y la página de socios es informativa. El acceso móvil se comprueba con emulación Chromium. La etapa de pruebas de carga, la revisión de accesibilidad con tecnología de asistencia y los controles contra juego automatizado siguen pendientes.
