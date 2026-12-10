# Evaluación y mejora del CRM administrativo de RIVIERA

RIVIERA ya cuenta con las bases de un CRM inmobiliario: etapas, prioridad, origen, presupuesto, etiquetas, asignación y seguimientos. Los cambios agrupan Pipeline y Consultas en una sola sección, reducen pasos frecuentes y hacen más visibles los próximos pasos del equipo. La evaluación toma funciones publicadas por seis plataformas del sector como referencia, no como lista de funciones que RIVIERA deba copiar.

## Patrones de los CRM inmobiliarios consultados

| Plataforma | Funciones documentadas | Aplicación para RIVIERA |
|---|---|---|
| Follow Up Boss | Automatizaciones por eventos y condiciones que pueden crear tareas, enviar correos, actualizar datos, notificar o reasignar leads. [1] | Priorizar tareas y avisos automáticos cuando el equipo valide sus tiempos y reglas de atención. |
| Lofty | Leads organizados por etapa, origen, puntuación, etiquetas y agente; incluye cronología unificada de comunicaciones y etapas configurables. [2] | Mantener la ficha comercial ordenada y considerar una cronología de contactos como siguiente mejora. |
| BoomTown | Segmentación por zona, precio e historial; planes de acción con correos, SMS y tareas; prioridad de oportunidades. [3] | Usar filtros claros hoy y medir después qué segmentos y seguimientos ayudan a convertir. |
| Wise Agent | Captura de leads, tareas, seguimientos automatizados, colaboración, transacciones, plazos, informes y acceso móvil. [4] | Mantener la agenda ligada al lead y optimizar el uso desde pantallas pequeñas. |
| Propertybase | Captura y asignación de leads, pipeline desde consulta hasta comisión, tareas, informes e hitos de operación. [5] | Separar el avance comercial de las operaciones cerradas y vincular consultas con propiedades. |
| BoldTrail, evolución de kvCORE | CRM inteligente, generación de leads, sitios IDX y automatización de marketing. [6] | Dejar la automatización avanzada para una fase posterior, cuando haya reglas y datos suficientes. |

## Mejoras implementadas

Pipeline y Consultas ahora comparten una sección llamada **CRM comercial**. El usuario puede alternar entre tablero por etapa y lista, sin duplicar los registros. La búsqueda incluye datos de contacto y comerciales. Los filtros permiten acotar por etapa, prioridad y responsable.

El CRM destaca consultas nuevas, leads activos sin seguimiento y tareas vencidas asociadas a consultas. En la vista Lista se ven etapa, responsable, interés, prioridad, origen, fecha y próximo paso. Las tarjetas del Pipeline muestran operación y zona de interés, además de datos existentes como presupuesto y propiedad asociada.

Cada contacto ofrece accesos directos a llamada, WhatsApp y correo cuando hay datos disponibles. Desde el lead se puede abrir la agenda con una tarea de contacto precompletada. El alta manual admite propiedad vinculada, operación, zona, presupuesto, forma de pago, urgencia, prioridad y etiquetas; asigna el registro a la persona que lo crea.

El encabezado administrativo reutiliza el lockup de marca del sitio público. Se ajustaron superficies, estados de interacción y contrastes para los temas claro y oscuro. La línea luminosa cambia de azul a blanca según el tema. El movimiento decorativo se desactiva con la preferencia de movimiento reducido.

## Siguientes prioridades

1. **Cronología del lead.** Mostrar llamadas, correos, mensajes, cambios de etapa y notas en una secuencia ordenada. Lofty documenta una cronología unificada como parte de la ficha del contacto. [2]
2. **Reglas de atención.** Una vez que RIVIERA defina plazos de respuesta, automatizar recordatorios para leads nuevos y sin actividad. Follow Up Boss documenta tareas, notificaciones y reasignaciones activadas por eventos. [1]
3. **Medición comercial.** Agregar conversión por etapa y origen, además de tiempo hasta el primer contacto. Esto permitiría evaluar los canales y la cadencia antes de introducir automatizaciones más complejas.

No se modificaron el esquema de base de datos, las políticas de acceso ni los permisos de roles. La asignación y los cambios de etapa conservan el control administrativo existente.

## Validación

`pnpm check` pasó. `pnpm test` pasó con 30 pruebas Vitest y 6 pruebas Node. `pnpm build:static` pasó y `git diff --check` no informó errores. El build mostró los avisos ya previstos por la falta de configuración de Supabase y por el tamaño de un paquete JavaScript. El panel autenticado no se probó con una sesión real porque este entorno no tiene las variables de Supabase configuradas.

## Referencias

[1]: https://www.followupboss.com/features/automations "Follow Up Boss Automations"
[2]: https://developer.lofty.com/concepts/leads "Lofty Lead Concepts"
[3]: https://boomtownroi.com/real-estate-crm-core/ "BoomTown Real Estate CRM"
[4]: https://wiseagent.com/features.asp "Wise Agent Features"
[5]: https://www.propertybase.com/ "Propertybase Real Estate CRM"
[6]: https://boldtrail.com/platform/ "BoldTrail Platform"
