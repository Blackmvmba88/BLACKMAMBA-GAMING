# Seguridad

Genesis funciona como demo local con cuentas sintéticas conocidas. Mantén API y frontend en interfaces de loopback. Las sesiones usan cookies HttpOnly, SameSite Strict y vencimiento de dos horas. PostgreSQL guarda el hash del token y el cierre de sesión lo revoca.

Comunica hallazgos a los mantenedores por un canal privado. Incluye la revisión de código, impacto y evidencia con datos sintéticos redactados. Antes de un piloto externo, el proyecto requiere identidad gestionada, TLS, límites de peticiones, política de sesiones y revisión de antifraude.
