# Arquitectura de Genesis

React y Vite sirven el portal y reenvían la API al proceso FastAPI. SQLAlchemy persiste sesiones de identidad, partidas y eventos. Alembic controla el esquema PostgreSQL.

Cada partida tiene cinco objetivos servidos de uno en uno. El servidor valida propietario, ronda, casilla y tiempo transcurrido. Una respuesta correcta entre 120 y 2499 ms obtiene 100 puntos más `floor((2500 - ms) / 25)`. Una casilla incorrecta, una acción demasiado rápida o una ronda vencida puntúan cero. Los tiempos incluyen latencia. La señal del objetivo es visible al cliente durante la ronda.

Una transacción bloquea la fila de la partida al procesar la acción. La última ronda inserta el evento de crédito en la misma transacción. La clave primaria del evento coincide con el ID de la partida. Repetir la misma acción devuelve el estado vigente y no vuelve a emitir créditos. El saldo se calcula sumando los eventos positivos del propietario. El historial muestra los 100 movimientos más recientes. La clasificación toma la mejor puntuación final de cada cuenta sintética.

La administración consulta conteos de partidas iniciadas, completadas y créditos emitidos. El área de socios presenta el programa de licencias. Torneos, atribución, administración del catálogo, Audit Core y observabilidad avanzada quedan en el roadmap.
