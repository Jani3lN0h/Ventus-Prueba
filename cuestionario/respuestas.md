# Respuestas

Escribe tu respuesta en el bloque de cada pregunta, sin cambiar los identificadores.

---

## Q01

_Longitud indicativa: 200 palabras._

Lo primero que haría sería analizar cómo está trabajando actualmente OrderService, identificar sus responsabilidades y principalmente revisar el flujo del cálculo de tarifas, ya que es la parte que tendrá modificaciones. Antes de realizar cambios, buscaría implementar pruebas de caracterización para conocer el comportamiento actual y tener una referencia que nos permita identificar si estamos introduciendo algún error con el cambio que estamos realizando.
Mi propuesta sería realizar un refactor incremental, comenzando por separar la lógica del cálculo de tarifas en un componente independiente, de manera que podamos aislar la obtención de información de la ejecución de los cálculos. Esto nos permitiría tener una mejor segregación de responsabilidades, facilitar las pruebas unitarias y detectar de manera más puntual dónde puede originarse un problema sin comprometer el resto de la funcionalidad.
Descartaría realizar una refactorización completa de las 1.800 líneas antes del release, porque tenemos un tiempo limitado y actualmente no contamos con pruebas que nos den seguridad sobre los cambios. También evitaría seguir agregando funcionalidades directamente a la clase sin atender su acoplamiento y complejidad.
Cambiaría mi decisión si durante el análisis encontrara que la estructura actual impide implementar correctamente el cambio o que existen problemas críticos que comprometan la operación. En ese caso evaluaría ampliar el alcance del refactor, siempre considerando el riesgo y el tiempo disponible.

---

## Q02

_Longitud indicativa: 200 palabras._

Lo primero que haría sería analizar qué tienen en común los clientes que están presentando los tiempos de respuesta más altos, revisando los parámetros que están enviando, el volumen de información que manejan y los periodos que están consultando. Considerando que la tabla creció considerablemente de 8 a 60 millones de registros, revisaría principalmente los planes de ejecución del procedimiento almacenado para identificar si se están realizando búsquedas completas sobre las tablas, si los índices están siendo utilizados correctamente o si las estadísticas necesitan actualizarse. También revisaría si existe algún problema de parameter sniffing, ya que podría estar utilizando un plan de ejecución que funciona bien para algunos clientes, pero no para otros.
No realizaría una reestructuración completa del procedimiento ni agregaría índices sin antes conocer el impacto que pueden tener, ya que estamos próximos al cierre mensual y podríamos comprometer otras operaciones de la base de datos. Primero buscaría una solución puntual, como actualizar estadísticas, optimizar algún índice o corregir el plan de ejecución si se identifica una regresión. Haría pruebas con los parámetros de los clientes afectados antes de aplicar cualquier cambio en producción.
También revisaría las esperas y los bloqueos de SQL Server para determinar si el problema está relacionado con CPU, lecturas de disco o concurrencia. Cambiaría mi estrategia si identificara que el problema no está en el procedimiento, sino en la capacidad de la infraestructura o en la cantidad de solicitudes concurrentes. Mi prioridad sería estabilizar el servicio y garantizar el cierre mensual, dejando las optimizaciones más profundas para después, cuando tengamos mayor margen para probar y validar los cambios sin comprometer la operación del sistema.

---

## Q03

_Longitud indicativa: entre 120 y 200 palabras._

Asunto: Propuesta para mejorar la confiabilidad de las notificaciones a sistemas internos
Directora, actualmente tenemos un problema en el proceso de alta de clientes, donde aproximadamente el 1.5% de las notificaciones enviadas a nuestros sistemas internos no llegan correctamente cuando alguno de ellos presenta una falla. Esto puede ocasionar información desactualizada y procesos que requieren correcciones manuales.
Tenemos dos alternativas para resolverlo. La primera consiste en implementar un mecanismo de reintentos y almacenamiento de notificaciones pendientes en nuestra base de datos. Esta solución tomaría aproximadamente 3 semanas y no representaría costos adicionales de infraestructura. La segunda sería implementar un servicio de mensajería administrado en Azure, que ofrece una solución más robusta y escalable, pero requiere aproximadamente 8 semanas de implementación y un costo adicional de 900 USD mensuales.
Mi recomendación sería comenzar con la primera alternativa, ya que nos permite atender el problema en menor tiempo, reducir las notificaciones perdidas y evitar un gasto recurrente adicional. Si el volumen de operaciones crece o las necesidades del negocio cambian, podríamos evaluar posteriormente la segunda alternativa.
Necesitaría su aprobación para avanzar con la primera opción y comenzar su implementación.

---

## Q04

_Longitud indicativa: 200 palabras._

Lo primero que haría sería revisar el contrato OpenAPI actual e identificar cómo consumen el endpoint los 35 socios, principalmente aquellos que llevan más de dos años sin actualizar sus integraciones. Mi propuesta sería mantener el contrato actual y agregar los nuevos campos firstName y lastName mediante una nueva versión de la API, por ejemplo, v2, permitiendo que los socios puedan migrar de manera gradual sin afectar sus operaciones actuales.
No modificaría directamente la respuesta del endpoint existente ni eliminaría el campo name de inmediato, porque esto podría romper las integraciones que todavía dependen de él. Tampoco mantendría ambas versiones indefinidamente, ya que representaría un costo adicional de mantenimiento y pruebas para el equipo al tener las 2 versiones vigentes, para ello establecería un periodo de transición de seis meses, comunicando a los socios los cambios, proporcionando la documentación y definiendo una fecha de retiro para la versión anterior. También implementaría métricas para identificar qué integraciones siguen utilizando la versión anterior y dar seguimiento a su migración.
Cambiaría mi decisión si identificara que alguno de los socios tiene restricciones técnicas o contractuales que le impidan actualizarse dentro del plazo. En ese caso evaluaría una extensión controlada, buscando no comprometer la continuidad del servicio ni generar una dependencia permanente de la versión anterior.

---

## Q05

_Longitud indicativa: 200 palabras._

Lo primero que haría sería definir la estructura del formulario y cómo se va a compartir la información entre los cinco pasos, identificando también las validaciones que dependen de respuestas anteriores. Mi propuesta sería utilizar servicios con Signals y RxJS para centralizar el estado del formulario, de manera que cada paso pueda consultar y modificar la información sin depender directamente de los demás componentes.
Separaría cada paso en un componente independiente y utilizaría Reactive Forms para manejar los campos y sus validaciones, permitiendo conservar la información cuando el usuario avance o regrese entre pasos. También implementaría un mecanismo de guardado automático cada 30 segundos, utilizando RxJS para controlar los intervalos y evitar guardar información innecesariamente si no existen cambios. El borrador podría persistirse en el backend para que el usuario pueda recuperar su progreso incluso si cierra la aplicación.
Descartaría NgRx por el momento, porque el equipo no tiene experiencia utilizándolo en producción y agregarlo podría incrementar la complejidad y el tiempo de implementación sin que necesariamente tengamos un beneficio proporcional, ya que al no conocer NgRx naturalmente se tendrá una curva de aprendizaje para el equipo y luego el llevar a producción el cambio nos podría ser más perjudicial en caso de que se tenga algún defecto en la implementación por la falta de conocimiento. Tampoco utilizaría la URL como almacenamiento principal del estado, ya que tenemos una cantidad considerable de campos y datos que no deberían exponerse en los parámetros de navegación.
Cambiaría mi decisión si el formulario creciera considerablemente, tuviera múltiples módulos compartiendo el mismo estado o necesitáramos una administración más compleja de eventos y efectos.

---

## Q06

_Longitud indicativa: entre 120 y 200 palabras._

Asunto: Alcance de exportaciones y filtro avanzado para el próximo release
Equipo, revisando la solicitud de agregar exportación a Excel en las cinco pantallas y el nuevo filtro avanzado, considero que no sería conveniente comprometer todas estas funcionalidades para el release del viernes.
Actualmente tenemos nueve historias comprometidas y una capacidad disponible aproximada de dos días-persona. Además, las exportaciones requieren consultar tablas con decenas de millones de registros y actualmente no contamos con un mecanismo de procesamiento asíncrono. Implementarlo de manera apresurada podría generar problemas de rendimiento en la base de datos, afectar a otros usuarios y comprometer la estabilidad de las funcionalidades que ya están programadas para entrega.
Mi propuesta sería priorizar una de las exportaciones, seleccionando la pantalla que tenga mayor impacto para el negocio, y evaluar si podemos entregar una versión controlada con límites de registros. El resto de las exportaciones y el filtro avanzado los planificaría para el siguiente release, contemplando primero una solución de exportación asíncrona que permita procesar los archivos sin afectar la operación de la aplicación.
Necesitaría que nos ayuden a identificar cuál de las cinco exportaciones tiene mayor prioridad para enfocar los recursos disponibles y mantener el compromiso del release actual.

---

## Q07

_Longitud indicativa: 250 palabras._

Lo primero que haría sería analizar la arquitectura actual para identificar el nivel de acoplamiento entre pedidos, facturación e inventario, así como las dependencias que existen entre sus módulos y la base de datos. Considero que el principal problema no necesariamente es tener un monolito, sino que actualmente los equipos dependen de un mismo proceso de despliegue, lo que limita su capacidad de entregar cambios de manera independiente.
Mi propuesta sería comenzar por modularizar el sistema, estableciendo límites claros entre los dominios y separando responsabilidades a nivel de código. Posteriormente evaluaría extraer el módulo de facturación, ya que es el que tiene la necesidad de desplegar con mayor frecuencia. Para esto también habría que revisar las dependencias con SQL Server, porque separar el código sin separar adecuadamente el acceso y la propiedad de los datos no nos daría una verdadera independencia.
Descartaría una reescritura completa en microservicios, porque tenemos un sistema crítico que concentra toda la facturación de la empresa y no podemos detener el desarrollo durante nueve meses. Además, introduciríamos complejidad operativa, comunicación entre servicios y posibles problemas de consistencia distribuida.
El punto de no retorno sería cuando un módulo comience a operar de manera independiente, con sus propios contratos, despliegues y responsabilidades sobre los datos, evitando dependencias directas con el monolito.
Cambiaría mi estrategia si el análisis demostrara que los límites actuales del sistema hacen inviable la modularización o que las necesidades de escalabilidad y autonomía de los equipos justifican una separación mayor.

---

## Q08

_Longitud indicativa: 200 palabras._

Lo primero que haría sería identificar qué información realmente necesita conservarse para garantizar la trazabilidad de cada solicitud y respuesta. No considero conveniente almacenar los cuerpos completos sin ningún tipo de tratamiento, ya que contienen información personal que podría representar un riesgo en caso de una exposición de los registros y también incrementaría considerablemente el consumo de almacenamiento.
Mi propuesta sería implementar un middleware de auditoría en ASP.NET Core que capture la información necesaria, aplicando un proceso de anonimización o enmascaramiento de datos sensibles, como documentos de identidad, direcciones y otros datos personales. Mantendría identificadores de operación, fechas, usuario, endpoint, códigos de respuesta y la información necesaria para reconstruir el flujo de cada operación.
También evaluaría el procesamiento asíncrono de los registros para evitar que la escritura de auditoría afecte directamente los tiempos de respuesta de la API. Implementaría políticas de acceso restringido, cifrado y retención conforme a los cinco años requeridos.
Descartaría almacenar indiscriminadamente todos los cuerpos completos, porque comprometería la privacidad y el presupuesto de almacenamiento. Cambiaría mi decisión si existiera una obligación legal o regulatoria que exigiera conservar determinados datos originales, en cuyo caso evaluaría un almacenamiento separado, cifrado y con acceso estrictamente controlado.

---

## Q09

_Longitud indicativa: entre 120 y 200 palabras._

Asunto: Decisión sobre almacenamiento de documentos y auditoría
Director, para la nueva plataforma necesitamos definir dónde almacenaremos los documentos de configuración y el historial de auditoría. Tenemos dos alternativas y ambas cubren las necesidades, pero tienen diferencias importantes en costos y operación.
La primera opción es SQL Server, que ya tenemos licenciado y cuyo funcionamiento conoce nuestro equipo. Nos permitiría aprovechar la infraestructura actual, mantener los costos adicionales bajos y facilitar los reportes que relacionan información de diferentes entidades.
La segunda opción es Cosmos DB, que ofrece mayor flexibilidad para manejar documentos y capacidad de crecimiento global. Sin embargo, representa un costo estimado de 1,800 USD mensuales, que podría alcanzar los 4,000 USD en periodos de mayor consumo.
Considerando que la mayoría de las consultas serán por identificador y que los reportes entre entidades serán ocasionales, mi recomendación sería utilizar SQL Server, ya que cubre las necesidades actuales sin incorporar un costo adicional importante.
Necesitaría su aprobación para avanzar con esta alternativa. Si existen planes de expansión global o requerimientos de crecimiento que todavía no estamos considerando, sería importante conocerlos antes de tomar la decisión definitiva.

---

## Q10

_Longitud indicativa: 250 palabras._

Lo primero que haría sería analizar por qué las pruebas end-to-end están fallando de manera intermitente, identificando si el problema está en los datos de prueba, tiempos de espera, dependencias externas o problemas de sincronización entre los componentes. No considero correcto seguir relanzando las pruebas sin investigar el motivo, porque estaríamos normalizando fallos que podrían ocultar errores reales y ese 18% de fallo en las ejecuciones considero que es un número muy elevado para no haber realizado algún diagnóstico y solo continuar relanzando las pruebas.
También revisaría la distribución de las pruebas dentro del pipeline, buscando ejecutar primero las pruebas unitarias y de integración, dejando las pruebas end-to-end para validar los flujos principales de negocio. Revisaría que los 14 servicios tengan una cobertura adecuada, que sean de al menos el 80% de cobertura, y que existan pruebas de contrato para validar la comunicación entre ellos y el frontend.
Descartaría realizar una reestructuración completa del pipeline antes del release o intentar reducir los 55 minutos eliminando pruebas, ya que podríamos ganar tiempo a costa de perder seguridad en las entregas. Mi prioridad sería corregir los fallos intermitentes, establecer que los errores reales bloqueen el despliegue y agregar validaciones de salud y monitoreo después de liberar.
Cambiaría mi estrategia si identificara que los incidentes anteriores se originaron por falta de cobertura en escenarios específicos, en cuyo caso priorizaría agregar esas pruebas antes del release. También evaluaría un despliegue gradual y la posibilidad de rollback para reducir el impacto de cualquier problema en producción.

---

## Q11

_Longitud indicativa: 200 palabras._

Lo primero que haría sería analizar las responsabilidades que actualmente tiene `OrdersDashboardComponent` e identificar cuáles pueden separarse sin afectar el funcionamiento de las tres pantallas que lo utilizan. Mi propuesta sería comenzar por extraer la comunicación HTTP a servicios independientes, separar las reglas de descuentos en componentes o servicios de dominio y centralizar la gestión del estado de los filtros utilizando servicios con Signals o RxJS.
También revisaría las tres copias del componente para identificar qué lógica realmente es compartida y cuáles son las variaciones que necesita cada pantalla. Buscaría crear componentes reutilizables y parametrizables, evitando duplicar código y manteniendo las particularidades de cada flujo.
No intentaría aplicar todos los principios SOLID de manera estricta ni crear abstracciones para cada pequeña responsabilidad, porque podríamos terminar generando una arquitectura demasiado compleja para el tamaño del equipo y el tiempo disponible. Tampoco realizaría una reescritura completa considerando que solamente tenemos un 12% de cobertura de pruebas.
Priorizaría agregar pruebas a las reglas de negocio y a los flujos principales antes de modificarlos. Cambiaría mi decisión si identificara que las diferencias entre las pantallas son demasiado grandes y que forzar su reutilización terminaría generando más complejidad que mantener componentes independientes.

---

## Q12

_Longitud indicativa: entre 120 y 200 palabras._

Asunto: Actualización de incidente – Servicio de pedidos
Buenas tardes,
Desde las 14:10, después del último despliegue del servicio de pedidos, hemos identificado problemas al momento de guardar pedidos, afectando aproximadamente al 20% de las solicitudes y a cerca de 900 clientes.
Actualmente estamos investigando el origen del problema. Una de las posibles causas está relacionada con los últimos cambios realizados en la base de datos, pero todavía no tenemos una causa confirmada, por lo que estamos evitando realizar cambios que puedan generar un impacto mayor en la información existente.
Como siguiente paso, estamos revisando el comportamiento del servicio y evaluando la alternativa de regresar a la versión anterior. Este proceso tomaría aproximadamente 25 minutos, pero debemos considerar que podría requerir un tratamiento adicional para conservar la información de los aproximadamente 300 pedidos asociados a la migración.
Nuestra prioridad es recuperar la operación y evitar la pérdida de información. Estimamos compartir una nueva actualización a las 15:30, incluso si todavía no tenemos una solución definitiva.
Les mantendremos informados sobre cualquier cambio importante en el estado del incidente.
