# Enunciado — Reserva de salas de reuniones

> Este archivo es de solo lectura. Tu trabajo va en `especificacion/`, `src/` y `tests/`.

## Contexto

Nodo Oficinas es una empresa ficticia con 3 sedes y unas 40 salas de reuniones. Hoy las reservas se hacen por correo y hoja de cálculo, y con frecuencia dos equipos terminan en la misma sala a la misma hora. La empresa quiere una aplicación web sencilla para reservar salas.

## Objetivo

Construir una solución integrada de una aplicación web (Angular) que consume una API (.NET) para consultar salas y su disponibilidad, crear y cancelar reservas, y ver las reservas propias. El frontend debe usar realmente el backend; no se acepta un frontend con datos simulados.

## Requisitos

**Funcionales**

- **R01.** Listar las salas con nombre, sede, capacidad y equipamiento, con filtro por sede y por capacidad mínima.
- **R02.** Consultar la disponibilidad de una sala en una fecha: franjas de 30 minutos entre las 08:00 y las 20:00.
- **R03.** Crear una reserva indicando sala, fecha, hora de inicio, hora de fin, título y organizador. Inicio y fin deben ser múltiplos de 30 minutos y la duración máxima es de 4 horas.
- **R04.** Una sala no puede tener dos reservas que se solapen en el tiempo. Una reserva que termina a las 11:00 y otra que empieza a las 11:00 no se consideran solapadas.
- **R05.** Un organizador puede tener como máximo 3 reservas activas.
- **R06.** Cancelar una reserva: solo puede hacerlo su organizador y con al menos 2 horas de antelación al inicio. La franja queda libre.
- **R07.** Listar las reservas del organizador, con filtro entre próximas y pasadas.
- **R08.** El frontend ofrece: consulta de disponibilidad por sala y fecha, formulario de reserva con validación y mensajes claros ante los errores que devuelva el backend, y la lista de reservas propias con la opción de cancelar.

**No funcionales**

- **N01.** El contrato entre frontend y backend se documenta con una especificación OpenAPI, y los errores de la API siguen un formato consistente.
- **N02.** Los datos se guardan en SQL Server (puede ser en contenedor o LocalDB) con migraciones reproducibles. La autenticación puede simularse (por ejemplo, un identificador de usuario en una cabecera o una selección de usuario en la pantalla), pero debes explicar cómo lo hiciste.

## Entrega

- `especificacion/`: tu especificación, escrita **antes** de implementar: alcance, requisitos, criterios de aceptación, suposiciones y contrato entre frontend y backend.
- `src/backend/` y `src/frontend/`: el código.
- `tests/`: las pruebas (pueden estar también junto al código, pero indica dónde en el README).
- Completa todas las secciones del `README.md` de la raíz del repositorio.
- Usa el historial de commits de forma significativa: no entregues un único commit.
- El repositorio es público. No incluyas información confidencial ni tu CV.

## Tiempo y uso de IA

- Tiempo orientativo: **4 horas**. Prioriza lo que consideres más importante y documenta lo que dejas fuera.
- **Debes usar asistencia de IA** y **debes declararla** en el README: herramientas utilizadas y las correcciones que hiciste a lo que generó. La herramienta es de libre elección.
- Eres responsable de todo lo que entregas y deberás poder explicarlo en una conversación posterior.
