# Arquitectura

## Revisión inicial (2026-12-31)

### Resumen

El CRUD es sencillo. La dificultad está en la concurrencia (R04 y R05), en las reglas que dependen de la hora (R05, R06 y R07) y en que todos los errores tengan el mismo formato. El diseño y las pruebas se concentran ahí.

### Tecnología

| Pieza | Elección | Motivo |
|---|---|---|
| Backend | .NET 10, ASP.NET Core con controladores | Versión LTS |
| Datos | EF Core 10 y SQL Server | Migraciones incluidas; LocalDB por defecto y contenedor como alternativa |
| Frontend | Angular 22, componentes standalone, signals y formularios reactivos | Versión estable actual |
| Pruebas backend | xUnit sobre SQL Server real | SQLite o la base en memoria no reproducen los bloqueos de SQL Server |
| Pruebas frontend | Vitest, incluido con Angular | Sin dependencias extra |

### Estructura

```text
prueba/
  src/backend/
    ReservaSalas.slnx
    docker-compose.yml         SQL Server opcional
    ReservaSalas.Api/
      Controllers/             HTTP: entrada, salida y códigos de estado
      Dominio/                 Entidades y reglas puras: horario, solape, plazos
      Servicios/               Casos de uso y transacciones
      Datos/                   DbContext, migraciones y datos iniciales
      Comun/                   Errores, usuario actual, hora local y JSON
  src/frontend/src/app/
    nucleo/                    Clientes HTTP, usuario actual, interceptor y errores
    salas/                     Filtros, disponibilidad y formulario
    mis-reservas/              Lista y cancelación
  tests/ReservaSalas.Tests/    Pruebas del backend
```

Las pruebas del frontend van junto a cada componente, como es habitual en Angular.

Se usa un solo proyecto de backend. Separarlo en capas físicas añadiría proyectos y mapeos sin beneficio para tres casos de uso. Tampoco hay repositorios: `DbContext` ya cumple esa función.

### Datos

| Tabla | Columnas | Restricciones |
|---|---|---|
| `Sedes` | `Id`, `Nombre` | Nombre único |
| `Salas` | `Id`, `SedeId`, `Nombre`, `Capacidad`, `Equipamiento` | Nombre único por sede; capacidad mayor que 0 |
| `Usuarios` | `Id`, `Nombre` | |
| `Reservas` | `Id`, `SalaId`, `OrganizadorId`, `Titulo` (120), `Fecha` (`date`), `HoraInicio` y `HoraFin` (`time(0)`), `CanceladaEn` (`datetimeoffset`, nulo) | Fin mayor que inicio; índices por `(SalaId, Fecha)` y `(OrganizadorId, Fecha)` |

- `Equipamiento` se guarda como colección JSON. Solo se muestra, así que no necesita tabla propia.
- Una reserva se cancela rellenando `CanceladaEn`; la fila no se borra.
- La fecha y las horas se guardan en hora local de la sede, porque así están definidas las franjas.
- Datos iniciales: 3 sedes, 40 salas y 5 usuarios ficticios.

### Concurrencia

Comprobar y después insertar sin protección permite que dos peticiones simultáneas pasen la comprobación. Crear una reserva se hace así, en una transacción:

1. Validar el formato y el horario, sin tocar la base.
2. Bloquear la fila del organizador con `UPDLOCK, HOLDLOCK`.
3. Bloquear del mismo modo la fila de la sala. Si no existe, 404.
4. Contar las reservas activas del organizador. Con 3 o más, 409.
5. Buscar solapes en la sala y la fecha. Si hay alguno, 409.
6. Insertar y confirmar.

Los bloqueos se toman siempre en el mismo orden, usuario y después sala, para evitar interbloqueos. Dos reservas de salas y usuarios distintos no se esperan entre sí. La cancelación bloquea la fila de la reserva, de modo que un doble clic produce un 204 y un 409.

**Alternativas descartadas**

| Alternativa | Por qué no |
|---|---|
| Transacción `SERIALIZABLE` sin bloqueos explícitos | Dos peticiones simultáneas suelen acabar en interbloqueo y exigen reintentos |
| Tabla de franjas ocupadas con índice único | Garantiza R04 en la propia base, pero no resuelve R05 y añade hasta 8 filas por reserva |
| Bloqueo en memoria de la aplicación | Deja de funcionar con más de una instancia |

Límite conocido: la garantía depende de que toda escritura pase por el servicio. Un `INSERT` manual en la base podría crear un solape.

### Hora

El servicio recibe `TimeProvider`, que las pruebas sustituyen por un reloj fijo. Un único componente convierte la hora UTC a la zona configurada. El frontend no decide plazos: usa los estados de las franjas, también para rechazar una hora de inicio pasada, y `puedeCancelar`.

### Errores

Las reglas lanzan una excepción de negocio con código y estado HTTP, y un manejador global la convierte en `ProblemDetails`. Los errores de formato que genera ASP.NET Core (JSON inválido, fecha imposible, ruta inexistente) deben salir con la misma forma. Los fallos inesperados se registran en el servidor y responden `ERROR_INTERNO`, sin detalles técnicos.

### Frontend

- Dos rutas: `/salas` y `/mis-reservas`. La cabecera contiene el selector de usuario, que se recuerda en el navegador.
- Un interceptor añade `X-Usuario-Id`.
- Un proxy de desarrollo reenvía `/api` al backend, por lo que no hace falta CORS.
- Al elegir una franja libre se abre el modal de reserva con su horario. Los modales usan el elemento nativo `<dialog>`.
- El modal incluye su propio selector de organizador, porque la cabecera queda inactiva mientras está abierto.
- Los iconos son de HugeIcons (paquete gratuito, licencia MIT) y siempre acompañan a un texto.
- Al cambiar de usuario se recargan sus reservas.
- Si una consulta nueva sustituye a otra, la respuesta antigua se descarta.
- Mientras se envía una reserva el modal no se cierra ni permite cambios. Si se cambia de usuario durante una cancelación, el resultado no se muestra al nuevo.

### Riesgos

| Riesgo | Severidad | Mitigación |
|---|---|---|
| Doble reserva por peticiones simultáneas | Alta | Bloqueos en transacción y prueba con peticiones en paralelo |
| Superar el límite de 3 desde salas distintas | Alta | Bloqueo del organizador y prueba en paralelo |
| Pruebas verdes sobre un motor distinto al real | Alta | Pruebas sobre SQL Server |
| Errores del framework con otro formato | Media | Configurar la respuesta de modelo inválido y probarla |
| Horas serializadas como `HH:mm:ss` | Media | Conversor JSON estricto `HH:mm` y prueba del contrato |
| Zona horaria del servidor distinta de la sede | Media | Zona configurable y reloj inyectado |
| El contrato y el código divergen | Media | Pruebas de integración sobre rutas, estados y nombres de campos |
| El evaluador no tiene LocalDB | Media | `docker-compose.yml` y cadena de conexión por variable de entorno, sin contraseñas en el repositorio |

### Pruebas

| Nivel | Qué cubre |
|---|---|
| Unitarias backend | Múltiplos de 30, duración, horario, estado de las franjas y plazo de 2 horas, con sus límites |
| Integración backend | Todos los criterios de R01 a R07, formato de errores, migración desde cero y concurrencia |
| Unitarias frontend | Validación del formulario, traducción de errores, interceptor y cancelación |
| Manual | Recorrido completo en el navegador contra la API real |

### Orden de implementación

Cada paso termina con pruebas en verde. Los pasos muy relacionados pueden compartir commit.

1. Especificación y contrato.
2. Proyecto backend, modelo, migración y datos iniciales.
3. Reglas de dominio.
4. Errores y usuario simulado.
5. Salas y disponibilidad.
6. Crear reserva, con concurrencia.
7. Cancelar y listar reservas propias.
8. Base del frontend: rutas, cliente HTTP y selector de usuario.
9. Salas, disponibilidad y formulario.
10. Mis reservas.
11. README y correcciones de QA.

Si falta tiempo, se recorta el acabado visual, nunca R04, R05 ni sus pruebas.

### Veredicto

**Lista con observaciones.** No hay bloqueos. Las suposiciones S1 (zona horaria de México), S3 (sin reservas en el pasado) y S6 (organizador tomado del usuario actual) quedaron confirmadas antes de programar.
