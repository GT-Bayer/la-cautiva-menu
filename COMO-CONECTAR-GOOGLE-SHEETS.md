# Cómo conectar Google Sheets para actualizar precios al instante (Gratis)

El menú digital de **La Cautiva** ya funciona al 100% sin configurar nada (tiene todos los precios cargados localmente como respaldo para que la página **nunca** se caiga ni tarde en abrir).

Cuando los dueños te digan que sí (¡y te paguen las milanesas!), podés dejarles una planilla de **Google Sheets** para que cambien los precios solos en 3 pasos:

## Paso 1: Subir la planilla base a Google Sheets
1. Con el proyecto corriendo (o ya subido a Vercel), descargá el archivo `/plantilla-precios-la-cautiva.csv` (por ejemplo entrando a `http://localhost:4321/plantilla-precios-la-cautiva.csv`).
2. Abrí [Google Sheets](https://sheets.google.com), creá una hoja en blanco y andá a **Archivo → Importar → Subir**, eligiendo ese `.csv`.
3. Vas a ver estas columnas súper claras:
   - `id`: Código interno (no tocar).
   - `categoria` y `producto`: Para que ellos ubiquen rápido cada pizza o promo.
   - `precio_unico`: Para promos, empanadas, milanesas, sándwiches, pastas, postres y bebidas.
   - `precio_chica` y `precio_grande`: Para pizzas, fugazzetas y calzones.
   - `disponible`: Si algún día se quedan sin *Pollo al Spiedo* o *Budín de Pan*, cambian `SI` por `NO` y en la web aparece automáticamente como **Sin stock hoy**.

## Paso 2: Publicar la hoja como CSV
1. En Google Sheets, andá a **Archivo → Compartir → Publicar en la web**.
2. Donde dice *Documento completo*, elegí la pestaña de precios, y donde dice *Página web*, cambialo a **Valores separados por comas (.csv)**.
3. Tocá **Publicar** y copiá el enlace que te da Google.

## Paso 3: Pegar el enlace en Vercel
1. En tu proyecto de **Vercel**, andá a **Settings → Environment Variables**.
2. Creá una variable llamada:
   - **Name:** `PUBLIC_GOOGLE_SHEET_CSV_URL`
   - **Value:** *(pegá el enlace CSV de Google Sheets)*
3. Hacé un Redeploy una sola vez. ¡Listo! A partir de ahí, cada vez que ellos cambien un número en la planilla desde el celular o la compu, la web muestra el precio nuevo automáticamente sin volver a desplegar nada.

> **Tip para la demo en el local:** También podés probar cualquier planilla en vivo sin tocar Vercel agregando `?sheet=URL_DEL_CSV` al final de la dirección web.
