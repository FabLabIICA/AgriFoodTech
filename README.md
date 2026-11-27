# Micrositio AgriFoodTech — GitHub Pages + Supabase

Esta primera versión conserva la estructura visual y el contenido de presentación del HTML original, separando la aplicación en `index.html`, `styles.css` y `app.js`. Los catálogos y textos publicados se consultan desde Supabase; el CSS original se conserva para respetar el diseño. Los archivos multimedia extraídos del HTML se publican inicialmente en `assets/` para que la réplica funcione en GitHub Pages mientras se completa la migración a Supabase Storage.

## 1. Configurar Supabase

1. En Supabase, ejecuta primero `agrifoodtech_supabase_schema.sql` y luego `agrifoodtech_seed_inicial_corregido.sql` (si ya ejecutaste ambos, no hace falta repetirlos).
2. En Project Settings → API, copia **Project URL** y la clave **anon/public** o **publishable**.
3. Abre `app.js` y sustituye:
   - `https://TU-PROYECTO.supabase.co`
   - `TU_CLAVE_ANON_O_PUBLISHABLE`
4. No pongas nunca la `service_role` o una clave secreta en este archivo.
5. Verifica que las políticas RLS permiten SELECT público únicamente sobre registros publicados.

## 2. Probar localmente

No abras `index.html` con doble clic. Desde la carpeta del proyecto ejecuta un servidor estático, por ejemplo:

```bash
python -m http.server 8000
```

Abre `http://localhost:8000`.

## 3. Publicar en GitHub Pages

1. Crea un repositorio GitHub y sube todo el contenido de esta carpeta, incluyendo `assets/`.
2. En Settings → Pages, selecciona `Deploy from a branch`, la rama `main` y `/ (root)`.
3. Guarda y espera la URL publicada.

## 4. Cómo se leen los datos

`app.js` consulta `institutions`, `components`, `institution_components`, `categories`, `programs`, `program_categories`, `resources`, `agreements`, `agenda_items` y `site_content`. Convierte los registros al formato que ya utiliza el renderizador original. Solo muestra instituciones activas y publicadas y los demás registros con `publication_status = 'published'`.

## 5. Multimedia: situación de esta versión

Los archivos que estaban embebidos en el HTML se extrajeron a `assets/` y se sirven desde GitHub Pages. La tabla `resources` ya tiene los nombres/rutas iniciales. En esta primera versión `fileUrl()` resuelve esas rutas localmente. En la siguiente etapa se puede mover el contenido a Supabase Storage y cambiar esa función para usar `storage.from('public-assets').getPublicUrl(path)`, actualizando `file_path`, `image_path`, `preview_path` y `logo_path` con las rutas reales.

## 6. Alcance de esta entrega

Esta entrega es el micrositio público de lectura. No incluye todavía autenticación, formularios institucionales ni mantenimiento; esos se desarrollarán después, como solicitaste. Los formularios de colaboración actuales siguen siendo una ficha local para descargar/copiar y no envían datos a Supabase.

## 7. Nota importante

El HTML original incluía un editor offline que se retiró de esta versión para que la primera publicación sea de solo lectura y use Supabase como fuente de datos. El diseño, secciones y comportamiento de exploración se mantienen a partir del template y renderizador originales. Revisa el sitio publicado con los datos reales de tu proyecto antes de anunciarlo públicamente.
