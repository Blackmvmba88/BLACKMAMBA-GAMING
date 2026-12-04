# ADR 0001 · Monolito modular y estado autoritativo

**Estado:** aceptado para Genesis.

La API se ejecuta como un proceso con un único PostgreSQL. La transacción de una ronda controla simultáneamente el resultado y el crédito de cierre. Esta decisión simplifica el arranque, las pruebas de concurrencia y la trazabilidad. Las fronteras entre identidad, juego, créditos y administración se exponen mediante contratos HTTP. Se dividirán componentes cuando las métricas justifiquen el costo operativo.

El cliente presenta el tablero y envía la casilla elegida. La API convierte la acción en puntuación y crédito. Los datos de demo son sintéticos.
