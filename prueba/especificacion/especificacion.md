# Especificación: reserva de salas de reuniones

Escrita antes de implementar. Documentos relacionados:

- [`openapi.yaml`](openapi.yaml): contrato entre frontend y backend.
- [`arquitectura.md`](arquitectura.md): diseño técnico, riesgos y plan de pruebas.

## 1. Alcance

**Incluye:** consultar salas y disponibilidad, crear y cancelar reservas, y ver las reservas propias, con una web Angular que consume una API .NET y guarda los datos en SQL Server.

**No incluye:** autenticación real, administración de sedes, salas o usuarios (se cargan como datos iniciales), edición de reservas, reservas recurrentes, invitados, notificaciones y despliegue.

## 2. Definiciones

| Término | Significado |
|---|---|
| Ahora | Hora actual del servidor convertida a la zona horaria configurada para las sedes |
| Franja | Intervalo de 30 minutos entre las 08:00 y las 20:00; son 24 por día |
| Organizador | Usuario que crea la reserva |
| Reserva activa | No cancelada y cuya hora de fin es posterior a ahora. Incluye la que está en curso |
| Solape | Dos reservas no canceladas de la misma sala y fecha en las que `inicioA < finB` y `inicioB < finA` |

## 3. Reglas y criterios de aceptación

### R01. Listar salas

- **CA01.1** Sin filtros, se devuelven todas las salas con nombre, sede, capacidad y equipamiento.
- **CA01.2** Con sede, solo se devuelven las salas de esa sede.
- **CA01.3** Con capacidad mínima 8, se devuelven las salas de capacidad 8 o mayor.
- **CA01.4** Los dos filtros se combinan. Si nada coincide, la lista llega vacía y la pantalla lo indica.
- **CA01.5** Una capacidad mínima menor que 1 se rechaza con 400.

### R02. Consultar disponibilidad

- **CA02.1** Se devuelven 24 franjas, de 08:00-08:30 a 19:30-20:00.
- **CA02.2** Con una reserva de 10:00 a 11:00, las franjas de 10:00 y 10:30 están `Ocupada`; las de 09:30 y 11:00 no.
- **CA02.3** Una franja sin reserva cuyo inicio ya pasó aparece como `Pasada`.
- **CA02.4** Una sala inexistente devuelve 404. Una fecha ausente o mal formada devuelve 400.
- **CA02.5** La respuesta no revela el título ni el organizador de las reservas.

### R03. Crear reserva

- **CA03.1** Con datos válidos se devuelve 201 y la reserva creada.
- **CA03.2** Se rechaza con 400 un inicio o fin que no sea múltiplo de 30 minutos, un fin que no sea posterior al inicio, una duración mayor de 4 horas o un horario fuera de 08:00-20:00.
- **CA03.3** Una duración de exactamente 4 horas se acepta.
- **CA03.4** Se rechaza con 400 un título vacío, solo con espacios o caracteres invisibles, o de más de 120 caracteres.
- **CA03.5** Se rechaza con 400 un inicio anterior a ahora.
- **CA03.6** Una sala inexistente devuelve 404.

### R04. Sin solapes

- **CA04.1** Con una reserva de 10:00 a 11:00, crear otra de 10:30 a 11:30 en la misma sala devuelve 409 `RESERVA_SOLAPADA`.
- **CA04.2** También se rechaza un horario idéntico, uno contenido y uno que contiene al existente.
- **CA04.3** Reservar de 11:00 a 12:00 o de 09:00 a 10:00 se acepta.
- **CA04.4** El mismo horario en otra sala o en otra fecha se acepta.
- **CA04.5** Si varias peticiones simultáneas piden la misma sala y hora, solo una se crea y las demás reciben 409.

### R05. Máximo de 3 reservas activas

- **CA05.1** La cuarta reserva activa devuelve 409 `LIMITE_RESERVAS_ACTIVAS`.
- **CA05.2** Las canceladas y las terminadas no cuentan.
- **CA05.3** Peticiones simultáneas del mismo organizador, incluso en salas distintas, no superan el límite.

### R06. Cancelar

- **CA06.1** El organizador cancela con más de 2 horas de antelación: 204 y la franja vuelve a estar libre.
- **CA06.2** Con exactamente 2 horas se permite. Con menos, 409 `CANCELACION_FUERA_DE_PLAZO`.
- **CA06.3** Otro usuario recibe 403 `NO_ES_ORGANIZADOR` y la reserva no cambia.
- **CA06.4** Una reserva inexistente devuelve 404. Una ya cancelada, 409 `RESERVA_YA_CANCELADA`.

### R07. Reservas propias

- **CA07.1** Solo se devuelven las reservas del usuario actual.
- **CA07.2** `proximas` son las no canceladas con fin posterior a ahora, de la más cercana a la más lejana.
- **CA07.3** `pasadas` son las no canceladas con fin igual o anterior a ahora, de la más reciente a la más antigua.

### R08. Frontend

- **CA08.1** El usuario filtra salas, elige una y una fecha, y ve sus franjas diferenciadas por texto además de color.
- **CA08.2** El formulario impide enviar datos que incumplen R03 y explica el motivo junto al campo.
- **CA08.3** Cada error del backend se muestra con un mensaje claro y se conserva lo escrito.
- **CA08.4** Tras crear una reserva o recibir un solape, la disponibilidad se vuelve a consultar.
- **CA08.5** Mis reservas alterna entre próximas y pasadas, y permite cancelar con confirmación previa.
- **CA08.6** Hay estados visibles de carga, de lista vacía y de fallo de conexión.
- **CA08.7** Al cambiar de un usuario a otro se pide confirmación. Si se está capturando una reserva, se avisa de que se hará a nombre del nuevo usuario y se conserva lo escrito. Si se rechaza, no cambia nada. La primera elección no pide confirmación. *(Añadido tras la primera entrega.)*
- **CA08.8** La reserva se captura en un modal con la sala, la fecha, el organizador, el horario y el título, y con los botones Guardar y Cancelar. Se abre desde una franja libre, con su horario ya puesto, o desde «Nueva reserva». Cancelar descarta lo escrito; al guardar, el modal se cierra y la página confirma la reserva. *(Añadido tras la primera entrega.)*

### No funcionales

- **CAN1.1** `openapi.yaml` describe todos los endpoints y la API responde según ese contrato.
- **CAN1.2** Todo error de la API es `application/problem+json` con un campo `codigo` estable. Quedan fuera las peticiones que el servidor web rechaza antes de llegar a la aplicación.
- **CAN2.1** Una base vacía queda lista, con esquema y datos iniciales, solo con las migraciones.
- **CAN2.2** Sin usuario, o con uno desconocido, los endpoints de reservas devuelven 401.

## 4. Suposiciones

El enunciado no define estos puntos. Se eligió la opción más simple que respeta sus reglas.

| # | Suposición | Motivo |
|---|---|---|
| S1 | Las tres sedes comparten una zona horaria, configurable; por defecto `America/Mexico_City` | Confirmada antes de implementar; el enunciado no la indica |
| S2 | Toda reserva empieza y termina el mismo día, entre 08:00 y 20:00 | R02 solo define franjas en ese horario |
| S3 | No se puede reservar con inicio en el pasado | Una reserva pasada no tiene utilidad y evadiría R05 |
| S4 | La reserva en curso cuenta como activa y aparece en próximas | Así, próximas coincide con lo que cuenta para R05 |
| S5 | Las canceladas se conservan en la base, pero no se listan | R07 solo pide próximas y pasadas |
| S6 | El organizador se toma del usuario actual y no del cuerpo de la petición | Evita reservar a nombre de otro; la pantalla lo muestra |
| S7 | No hay límite de antelación ni se excluyen fines de semana o festivos | El enunciado no lo pide |

## 5. Autenticación simulada

La pantalla ofrece un selector con usuarios ficticios. El frontend envía el elegido en la cabecera `X-Usuario-Id` y el backend comprueba que exista.

No es un mecanismo seguro: cualquiera puede enviar otro identificador. En producción se sustituiría por un proveedor de identidad y el usuario saldría del token. Solo cambiaría el componente que resuelve el usuario actual, no las reglas.
