# AutosNova — Página de demostración

Página de demostración que muestra un carrusel/ruleta de autos, un chatbot demo y botones para WhatsApp, Google Maps e Instagram.

Instrucciones:

- Reemplaza las imágenes en la carpeta `images/` por tus fotos. Los nombres de archivo usados por defecto son `car1.jpg`, `car2.jpg`, `car3.jpg`, `car4.jpg`, `car5.jpg`.
- Actualiza los valores de contacto en `java.js`: `whatsappNumber`, `instagramHandle`, y `mapsQuery`.
- El chatbot que viene es un mock local con respuestas por palabra clave.
  - Para integrar con OpenAI, crea un endpoint en tu servidor que use tu API key y ponte en contacto desde el cliente con ese endpoint. No incluyas tu API key en el frontend. Ver ejemplo comentado en `java.js`.

  Admin y Car Management
  - Se incluyó una interfaz de administración básica para editar, crear y eliminar autos desde `http://localhost:3000/admin`.
  - Al guardar una modificación, el servidor emite un evento `cars-updated` vía Socket.IO y el cliente actualiza el carrusel automáticamente.

  Streaming y Chat en tiempo real
  - Si configuras `OPENAI_API_KEY`, el chat por Socket.IO usará la API de OpenAI en modo streaming ('stream: true') y enviará tokens al cliente en tiempo real como `response-stream` events; al finalizar, emitirá `response`.

  Integración con ChatGPT (servidor de ejemplo):

  - Se incluye un pequeño servidor en Node: `server.js` y `package.json`.
  - Cómo usar (PowerShell):

  ```powershell
  # Instala dependencias
  npm install
  # lanza servidor local
  setx OPENAI_API_KEY "<tu-openai-key>"; # Esta comando configura la variable en Windows de manera permanente, o set for the current session: $env:OPENAI_API_KEY="..."
  npm start
  # Luego abre http://localhost:3000 para usar el sitio y el /api/chat enviará peticiones al OpenAI.
  ```

  Advertencias:
  - NO subas tu API key a repositorios públicos. Usa variables de entorno en el servidor.
  - En producción, añade autenticación, límites de tasa y validaciones a la API de proxy.

  Usé un carrusel deslizante (ruleta en modo carrusel) en vez de la ruleta circular; ahora se muestra cada auto como una diapositiva.

Cómo probar localmente (ejemplo simple con PowerShell):

```powershell
# Servir archivos en Windows con Python (si tienes Python):
python -m http.server 8000; # Dirígete a http://localhost:8000
```

Recomendaciones:
- Cambia textos y estilos en `styles.css` para personalizar branding.
- Asegúrate de añadir imágenes del tamaño aproximado 1200x700 para mejor vista en la ruleta.

Contacto
- Empresa: AutosNova
