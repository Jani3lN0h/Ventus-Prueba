# Prueba técnica — Desarrollador full-stack

Este repositorio contiene dos partes: un cuestionario escrito (`cuestionario/`) y un ejercicio de desarrollo (`prueba/`). Copia esta estructura completa en un repositorio **público** tuyo, complétala y envía la URL del repositorio a quien te la solicitó.

## Reglas importantes

- **El repositorio será público.** No incluyas información confidencial de ninguna empresa (ni actual ni anterior), ni datos personales de terceros, ni credenciales.
- **Tu CV no forma parte del repositorio.** Se recibe por separado; no lo subas.
- **Uso de IA:**
  - **El cuestionario se resuelve de forma individual y sin herramientas de IA.**
  - **El ejercicio de desarrollo requiere usar IA con especificaciones.** Eliges libremente la herramienta y debes declararla en este README.

## Qué debes entregar

| Parte | Dónde | Tiempo indicativo |
|---|---|---|
| Cuestionario (12 preguntas) | Respuestas en `cuestionario/respuestas.md` | 1,6 a 2,4 horas |
| Ejercicio de desarrollo | `prueba/` (enunciado en `prueba/ENUNCIADO.md`) | 4 horas |
| **Total** | | **5,6 a 6,4 horas** |

Lee `cuestionario/PREGUNTAS.md` y responde en `cuestionario/respuestas.md`. Para el ejercicio, lee `prueba/ENUNCIADO.md` y deja tu especificación en `prueba/especificacion/`, el código en `prueba/src/backend/` y `prueba/src/frontend/`, y las pruebas en `prueba/tests/`.

---

## Resumen de la especificación

La solución permite consultar salas y su disponibilidad, reservar, cancelar y ver las reservas propias. Una web Angular consume una API .NET que guarda los datos en SQL Server.

La especificación se escribió antes que el código y está en [`prueba/especificacion/`](prueba/especificacion/):

- [`especificacion.md`](prueba/especificacion/especificacion.md): alcance, criterios de aceptación y suposiciones.
- [`openapi.yaml`](prueba/especificacion/openapi.yaml): contrato entre frontend y backend, con el formato de los errores.
- [`arquitectura.md`](prueba/especificacion/arquitectura.md): diseño, riesgos y plan de pruebas.

## Decisiones tomadas

- **Sin dobles reservas (R04) ni más de 3 activas (R05), también con peticiones simultáneas.** Crear una reserva ocurre en una transacción que bloquea la fila del organizador y después la de la sala. El orden fijo evita interbloqueos.
- **Pruebas sobre SQL Server real.** Una base en memoria no reproduce esos bloqueos.
- **Autenticación simulada.** La pantalla tiene un selector de usuarios ficticios y el frontend envía el elegido en la cabecera `X-Usuario-Id`. El backend comprueba que exista. No es seguro: cualquiera puede enviar otro identificador. En producción el usuario saldría del token de un proveedor de identidad.
- **El organizador es el usuario actual.** La petición no lo incluye, para que nadie reserve a nombre de otro.
- **Hora de las sedes.** Se usa `America/Mexico_City`, configurable en `appsettings.json`. Las pruebas usan un reloj fijo.
- **Errores uniformes.** Todos son `application/problem+json` con un `codigo` estable, incluidos los que genera el propio framework. La excepción son las peticiones mal formadas que el servidor web rechaza antes de llegar a la aplicación.
- **Un solo proyecto de backend**, organizado por carpetas, porque hay pocos casos de uso.

## Opciones descartadas

- **Transacción `SERIALIZABLE` sin bloqueos explícitos:** las peticiones simultáneas suelen acabar en interbloqueo y exigen reintentos.
- **Tabla de franjas con índice único:** garantiza R04 en la propia base, pero no resuelve R05 y añade hasta 8 filas por reserva.
- **Bloqueo en memoria:** falla con más de una instancia de la API.
- **SQLite o base en memoria para las pruebas:** no reproducen la concurrencia de SQL Server.
- **Capas en proyectos separados y repositorios:** más código sin beneficio a esta escala.

## Correcciones realizadas a la salida de la IA

| Qué generó la IA | Problema | Corrección |
|---|---|---|
| Zona horaria `America/Bogota` por defecto | Era una suposición sin base en el enunciado | Se cambió a la de México antes de programar |
| Contrato sin código de error para rutas inexistentes | La arquitectura pedía un formato uniforme para todos los errores | Se añadió `RUTA_NO_ENCONTRADA` |
| Aviso «Reserva creada» gestionado por la página | Seguía visible junto al error del siguiente intento; se detectó en el navegador | El aviso desaparece al empezar otra captura o al cambiar de sala, fecha o usuario |
| Respuestas aplicadas sin comprobar el contexto | Si se cambiaba de sala o de usuario durante el envío, el aviso aparecía donde no correspondía y se borraba lo escrito | Los datos se bloquean durante el envío y el resultado no se muestra a otro usuario |
| Prueba de cancelaciones simultáneas | Seguía en verde al quitar el bloqueo, porque las peticiones no coincidían en el tiempo | Las conexiones se abren antes, y se comprobó que ahora falla sin el bloqueo |
| Validación del formulario y de la API | Se podían enviar horas pasadas y títulos invisibles; el cuerpo vacío respondía en inglés; se aceptaba `salaId` como texto | Reglas añadidas con sus pruebas |
| Interfaz | En móvil el panel quedaba oculto bajo la lista; se perdía el foco; el fallo al cargar sedes no se avisaba; un título largo desbordaba | Desplazamiento al panel, gestión del foco, aviso con reintento y ajuste del texto |

## Herramientas de IA utilizadas

- **Claude Code (Claude Opus 5.6)**, solo en el ejercicio de desarrollo: especificación, código, pruebas, este README y revisión final.
- El trabajo se dividió en fases: arquitectura, aprobación de las suposiciones, desarrollo, auditoría y QA.
- El cuestionario no se compartió con la herramienta.

## Cómo ejecutar las pruebas

**Requisitos:** SDK de .NET 10, Node.js 24.15 o posterior y SQL Server LocalDB. Si no tienes LocalDB, mira más abajo cómo usar Docker.

Los comandos parten de la raíz del repositorio.

**Pruebas del backend** (en `prueba/tests/ReservaSalas.Tests`). Crean una base temporal y la borran al terminar:

```bash
dotnet test prueba/tests/ReservaSalas.Tests
```

**Pruebas del frontend** (archivos `*.spec.ts` junto a cada componente):

```bash
cd prueba/src/frontend
npm ci
npm test -- --watch=false
```

**Aplicación completa**, en dos terminales. La API crea la base con las migraciones y los datos iniciales al arrancar:

```bash
dotnet run --project prueba/src/backend/ReservaSalas.Api
```

```bash
cd prueba/src/frontend
npm ci
npm start
```

Abre <http://localhost:4200>. La API escucha en <http://localhost:5080>.

**Con Docker en lugar de LocalDB** (PowerShell). Elige una contraseña que cumpla los requisitos de SQL Server y ejecuta los comandos anteriores en la misma terminal:

```powershell
$env:MSSQL_SA_PASSWORD = "<tu contraseña>"
docker compose -f prueba/src/backend/docker-compose.yml up -d --wait
$servidor = "Server=localhost,1433;User Id=sa;Password=$env:MSSQL_SA_PASSWORD;TrustServerCertificate=True"
$env:ConnectionStrings__ReservaSalas = "$servidor;Database=ReservaSalas"
$env:RESERVASALAS_PRUEBAS_SQL = $servidor
```

**Migraciones a mano** (opcional):

```bash
cd prueba/src/backend
dotnet tool restore
dotnet ef database update --project ReservaSalas.Api
```

## Observaciones

- **Suposiciones:** no se reserva en el pasado; la reserva en curso cuenta como activa y aparece en próximas; las canceladas se conservan en la base, pero no se listan. La lista completa está en la especificación.
- **Límite conocido:** la garantía contra solapes depende de que toda escritura pase por la API. Un `INSERT` manual en la base podría crear uno.
- **Zona horaria en dos sitios:** si se cambia en `appsettings.json`, hay que cambiarla también en `prueba/src/frontend/src/app/nucleo/fechas.ts`.
- **Fuera del alcance:** autenticación real, administración de salas, edición de reservas, reservas recurrentes, notificaciones y despliegue. El recorrido completo en navegador se comprobó, pero no se incluye como prueba automatizada.
- **Docker:** la opción con contenedor está preparada, pero solo se ha verificado con LocalDB.
