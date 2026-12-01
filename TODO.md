## Ajustes de vista previa de propiedades
- [x] Las etiquetas flotantes de operación (Venta/Alquiler) y estado (Vendido/Alquilado) permanecen visibles sobre la imagen sin depender de hover.
- [x] La etiqueta «Publicado» no aparece en la ficha ni en el resumen público de la propiedad.
- [x] La URL https://inmobiliariariviera.github.io/propiedad/propiedad-en-san-rafael-mendoza/ muestra el contenido de la ficha también cuando los datos se insertan después de la vista de carga.
- [x] La página pública y el panel admin usan el logo completo, sin recortes, como favicon desde el HTML compartido, con archivos versionados `/riviera-favicon.png` y `/riviera-favicon.ico`; ya no se usa la ruta genérica anterior `/favicon.ico`.
- [x] La ficha «Propiedad en San Rafael, Mendoza.» ya no incluye el archivo del logo en su lista de fotos; conserva su foto real de la propiedad y el logo de marca del sitio.

## Seguridad, publicación y validación
- [x] El formulario público de consultas usa una Edge Function con validación del lado servidor, Turnstile, límite de 5 envíos por 15 minutos por hash HMAC de IP y campos CRM controlados por el servidor.
- [x] El bucket `property-images` pasa a privado; el frontend sólo recibe URLs firmadas temporales para avisos activos y el panel usa firmas para personal autenticado.
- [x] Se añadieron políticas de Storage, revocación de inserción anónima de consultas y tabla privada de rate limit; el SQL convierte URLs públicas existentes a rutas de objetos.
- [x] GitHub Actions fija las acciones a SHA completos, usa permisos mínimos, ejecuta pruebas y auditorías antes del build; `pnpm-workspace.yaml` sólo permite scripts de build de dependencias revisadas.
- [x] Dependencias corregibles actualizadas y lockfile validado en modo congelado con pnpm 12.21.0. `pnpm audit --prod` no detecta vulnerabilidades conocidas.
- [x] La auditoría completa conserva el aviso alto GHSA-fc5q-39xc-vjpf en `picomatch` por la cadena Vite/Vitest de desarrollo; el advisory no lista parche. CI permite sólo ese hallazgo exacto y bloquea otros avisos.
- [x] `pnpm check`, 22 pruebas y `pnpm build:static` completados. Las Edge Functions pasaron transpilación sintáctica con esbuild; no se desplegaron a una cuenta real.
- [ ] Aplicar el SQL actualizado, configurar secretos de Supabase y variables públicas de GitHub, registrar dominios Turnstile y desplegar las dos Edge Functions antes de publicar el nuevo frontend.


## CRM inmobiliario y control operativo
- [x] El panel incluye un pipeline Kanban responsive con seis etapas; el equipo puede mover prospectos arrastrando tarjetas o usando un selector accesible. Supabase registra automáticamente altas y transiciones con etapa anterior, nueva etapa y actor; los clientes autenticados no pueden insertar/editar/borrar eventos directamente y la Edge Function de servicio conserva su capacidad de registrar la bienvenida. Validado con TypeScript, pruebas existentes y build estático; migración aplicada en el proyecto Riviera.
- [ ] El panel privado conserva el acceso por Supabase Auth y agrega un embudo comercial con etapas, métricas de conversión, origen, propiedad, período y recomendaciones basadas en tiempos de respuesta y caídas por etapa.
- [ ] Los contactos permiten registrar presupuesto declarado, moneda, modalidad de pago, operación, interés, urgencia, zona, etiquetas, prioridad y consentimiento; la segmentación usa datos comerciales proporcionados y no infiere nivel socioeconómico sensible.
- [ ] Cada nuevo contacto puede generar un seguimiento y una plantilla de bienvenida; el sistema deja preparado el envío desacoplado para email/WhatsApp sin exponer credenciales en el frontend.
- [ ] El panel incluye una biblioteca de preguntas frecuentes editable, buscable y reutilizable desde la gestión de contactos, con registro de respuestas utilizadas.
- [ ] El editor de propiedades muestra una vista previa en vivo de la ficha mientras se cargan campos e imágenes, sin publicar ni subir hasta guardar.
- [ ] El panel incorpora una calculadora interna de precio, comisión, gastos, pago al dueño, margen porcentual y ganancia neta, con opción de asociar y guardar el cálculo.
- [ ] El panel incorpora ingresos, salidas, pagos a dueños, comisión y ganancia de Riviera; cada movimiento tiene estado pendiente/realizado/anulado, color visible, notas, fecha y auditoría protegida.
- [ ] Cada propiedad publicada conserva fecha de publicación y muestra una alerta al cumplir 90 días; la propiedad no se elimina automáticamente y la alerta puede convertirse en seguimiento.
- [ ] Las migraciones Supabase son idempotentes, tienen RLS por rol, índices y auditoría append-only; se validan en el proyecto `vejljxoxhlseyzoxbedb` antes de publicar.
- [ ] El build, las pruebas y la publicación de GitHub Pages se completan sin romper el catálogo público, las reseñas ni el menú móvil.

## Mejoras del catálogo público y fichas inmobiliarias
- [x] Los filtros permiten combinar ubicación, venta/alquiler, tipo de propiedad, rango de precio y superficie; en móvil se abren en una bandeja inferior cómoda.
- [x] Cada propiedad ofrece galería con desplazamiento táctil, contador de fotos, botón «Consultar» siempre visible y ficha rápida de precio, ubicación, superficie y operación.
- [x] El portal muestra indicadores de confianza basados en atención personalizada, conocimiento de Traslasierra, acompañamiento documental y contacto directo; no inventa cifras ni testimonios.
- [x] Cuando no hay propiedades, el estado explica «Estamos incorporando nuevas oportunidades» y ofrece un botón para recibir avisos por WhatsApp.
- [x] Se refuerzan contraste, foco visible, textos alternativos, botones táctiles amplios y navegación completa con teclado.
- [x] Las imágenes usan carga progresiva, placeholders elegantes y compresión para reducir el peso percibido y real en teléfonos.
- [x] Cada propiedad cuenta con metadatos específicos y títulos descriptivos; los enlaces compartidos por WhatsApp muestran una vista previa correcta de la propiedad.
  - Las fichas estáticas se generan con el catálogo público; el flujo de GitHub Pages falla en lugar de publicar un sitemap incompleto si faltan las variables de Supabase.
- [x] Las interacciones ofrecen toasts claros, confirmación al copiar enlaces, estados de carga y animaciones discretas al filtrar o cambiar de sección, respetando movimiento reducido.
