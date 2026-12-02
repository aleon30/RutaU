# 🚘 RutaU: carpooling universitario

<p align="center">
  <img src="img/ruta-u-logo.png" alt="Logo de RutaU">
</p>

RutaU es una plataforma web responsive de carpooling diseñada para conectar a estudiantes de Lima Metropolitana que comparten rutas, horarios y destino universitario. El proyecto combina una interfaz HTML/CSS con JavaScript para los flujos funcionales y una función de Netlify que integra el asistente virtual con Gemini.

Diseño oficial en Figma: https://www.figma.com/design/MSs2wWWnPmxHptLHo3lsGn/RutaU

## 💻 Funcionalidades

- Registro e inicio de sesión con datos guardados en el navegador.
- Protección de navegación: las páginas privadas requieren una sesión iniciada.
- Edición del perfil y cierre de sesión.
- Catálogo de viajes iniciales persistido en `localStorage`.
- Publicación de viajes con origen, destino, fecha, horarios, asientos, precio y datos del vehículo.
- Búsqueda y filtrado por origen, destino, fecha, hora, asientos disponibles y rango de precio.
- Consulta del detalle de cada viaje y información del conductor.
- Reserva y cancelación de asientos, con control de cupos; los conductores no pueden reservar sus propios viajes y pueden cancelarlos con confirmación.
- Notificaciones por nuevos pasajeros y cuando el conductor retira a un pasajero del viaje.
- El conductor puede expulsar pasajeros desde el detalle de su viaje, con confirmación.
- Visualización de pasajeros asociados a una reserva activa.
- Centro de ayuda y pantalla de notificaciones.
- Asistente virtual con respuestas de Gemini y dictado por voz en navegadores compatibles.
- Búsqueda de viajes desde el asistente con filtros interpretados por Gemini y resultados consultados en `localStorage` mediante `trips.js`.
- Reserva desde el asistente con selección del viaje, revisión de sus datos y confirmación explícita antes de descontar un asiento.
- Cancelación desde el asistente de reservas activas del usuario, con revisión del viaje y confirmación explícita antes de liberar el asiento.
- Publicación desde el asistente, que solicita los campos faltantes, atribuye el viaje a la cuenta iniciada y lo muestra en la búsqueda tras confirmarlo.
- Interfaz responsive basada en el prototipo de Figma.

## 💾 Tecnologías

- HTML5 semántico.
- CSS3, Flexbox y Grid.
- JavaScript en el navegador.
- `localStorage` para usuarios, sesión, viajes y reservas.
- Netlify Functions para comunicar al frontend con Gemini.
- Gemini API para el asistente RutaU.
- Git y GitHub.

## 📂 Estructura del proyecto

```text
RutaU/
├── index.html                         # Landing page
├── README.md
├── SPEC.md                            # Reglas y alcance del proyecto
├── netlify.toml                       # Configuración de publicación y funciones
├── .env.example                       # Variable requerida por el asistente
├── css/
│   ├── styles.css                     # Estilos compartidos y componentes principales
│   └── tokens.css                     # Variables y valores base compartidos
├── js/
│   ├── agent.js                       # Widget y envío de mensajes del asistente
│   ├── auth.js                        # Registro, login, sesión y perfil
│   ├── chat.js                        # Integración con la API de Gemini desde la función
│   ├── localstorage.js                # Lectura y escritura segura de datos locales
│   ├── notifications.js               # Notificaciones por cuenta
│   └── trips.js                       # Viajes, búsqueda, publicación y reservas
├── netlify/
│   └── functions/
│       └── chat.js                    # Proxy seguro de la API de Gemini
├── img/                               # Logos, iconos e imágenes de interfaz
├── mockups/                           # Capturas del diseño de Figma
└── pages/
    ├── auth/
    │   ├── login.html
    │   └── registro.html
    ├── help/
    │   └── ayuda.html
    ├── user/
    │   ├── notificaciones.html
    │   └── perfil.html
    ├── viajes/
    │   ├── buscar_viaje.html
    │   ├── detalles_viaje.html
    │   ├── publicar_viaje.html
    │   └── viajes_planeados.html
    └── menu.html                     # Menú principal
```

<p align="center">
  <img src="img/diagrama_flujo.png" alt="Diagrama de Flujo del Proyecto">
</p>

Las rutas internas son relativas y respetan la organización anterior: las páginas dentro de `pages/` cargan los recursos desde `../../`, mientras que la landing carga los recursos desde la raíz.

## 📊 Datos locales

El prototipo utiliza las siguientes claves de `localStorage`:

| Clave | Contenido |
| --- | --- |
| `rutau_lista_usuarios` | Usuarios registrados |
| `rutau_sesion_actual` | Datos de la sesión activa |
| `rutau_lista_viajes` | Viajes iniciales, publicados y reservas |
| `rutau_lista_notificaciones` | Avisos asociados al correo de cada cuenta |

Los datos son demostrativos y se conservan únicamente en el navegador actual. No existe una base de datos ni autenticación real en el MVP.

## 🤖 Asistente RutaU

El asistente se comunica con Gemini a través de `/.netlify/functions/chat`. La clave nunca debe colocarse en el JavaScript del navegador.

1. Copia `.env.example` como `.env`:

   ```powersshell
   Copy-Item .env.example .env
   ```

2. Define tu clave en `.env`:

   ```text
   GEMINI_API_KEY=tu_clave_aqui
   ```

3. Ejecuta el proyecto con Netlify CLI:

   ```powershell
   netlify dev
   ```

4. Abre la URL local que muestra Netlify CLI.

En Netlify, configura `GEMINI_API_KEY` como variable de entorno del sitio.

### Flujo del agente

1. `js/agent.js` agrega el widget en las páginas donde se incluye. El usuario escribe una pregunta o la dicta si el navegador es compatible con Web Speech API y tiene permiso para usar el micrófono.
2. El cliente valida que la pregunta no esté vacía y envía un `POST` JSON a `/.netlify/functions/chat` con `pregunta`, hasta 10 mensajes recientes y el contexto limitado de viajes o reservas activas necesario para seleccionar una opción.
3. La función de Netlify, definida en `netlify/functions/chat.js`, delega la solicitud a `js/chat.js`. Allí se valida el método HTTP, el formato del mensaje y los límites: 500 caracteres por pregunta o mensaje y hasta 10 mensajes de historial.
4. `js/chat.js` añade las instrucciones de RutaU y envía la conversación al modelo `gemini-3.5-flash-lite`. La clave `GEMINI_API_KEY` se lee en el entorno del servidor y no se expone al navegador.
5. La función devuelve la respuesta como JSON. El cliente ejecuta localmente la búsqueda, publicación, reserva o cancelación autorizada, muestra la respuesta en el chat y conserva el historial en memoria durante la sesión de la página. Los errores de validación, conexión o respuesta se muestran en el estado del asistente.

El asistente brinda orientación sobre viajes, reservas, perfil y seguridad. La búsqueda, publicación, reserva y cancelación de viajes se validan y ejecutan localmente desde `trips.js`; en el flujo del asistente, la publicación, reserva o cancelación requiere que el usuario revise los datos y confirme explícitamente. Al publicar desde el asistente, se usa el nombre y correo de la sesión activa para atribuir el viaje al conductor.

## 💻 Despliegue en Netlify

El proyecto es un sitio estático, sin paso de compilación. [netlify.toml](netlify.toml) configura la raíz del repositorio (`.`) como directorio publicado y `netlify/functions` como directorio de funciones.

### Publicación conectando GitHub

1. Sube el repositorio a GitHub y crea un sitio nuevo en Netlify con **Add new site → Import an existing project**.
2. Autoriza GitHub y selecciona el repositorio de RutaU. Usa la raíz del repositorio como directorio base. Deja vacío el comando de compilación y el directorio de publicación si Netlify los solicita, para que se aplique `netlify.toml`.
3. Agrega `GEMINI_API_KEY` en la configuración del sitio, en **Environment variables**. No la agregues a los archivos HTML o JavaScript ni al repositorio.
4. Inicia el despliegue. Netlify publicará los archivos estáticos y detectará la función `chat` en `netlify/functions`.
5. Abre la URL asignada por Netlify y verifica la navegación, las páginas, el registro y la búsqueda. Prueba también el asistente, que depende de la variable de entorno y de la función desplegada.

Una vez conectado el repositorio, los nuevos despliegues se activan con los cambios enviados a la rama de producción; las demás ramas o pull requests pueden generar deploy previews según la configuración del sitio. Si agregas o cambias `GEMINI_API_KEY` después del primer despliegue, vuelve a desplegar para que la función use la configuración actualizada.

### Publicación con Netlify CLI

También puedes vincular el repositorio al sitio desde la CLI y publicar manualmente:

```powershell
netlify login
netlify link
netlify deploy
```

`netlify deploy` crea un deploy de prueba y muestra su URL. Cuando esté verificado, publícalo en producción:

```powershell
netlify deploy --prod
```

Para desarrollo local con la función y las variables configuradas, usa `netlify dev` como se describe arriba.

## 🖱️ Ejecución sin Netlify CLI

Las páginas HTML y el flujo de datos local pueden abrirse mediante un servidor estático. Por ejemplo:

```powershell
python -m http.server 5500
```

Luego abre `http://localhost:5500`. El asistente requerirá `netlify dev` porque su función no estará disponible con el servidor estático.

## ❗ Flujo principal

1. El usuario se registra o inicia sesión.
2. Puede buscar viajes existentes y aplicar filtros.
3. Puede abrir el detalle, consultar cupos y reservar un asiento.
4. Puede cancelar una reserva activa.
5. Puede publicar un viaje y, desde su detalle, cancelarlo tras confirmar la acción.
6. El conductor recibe avisos por nuevas reservas y puede retirar pasajeros desde el detalle del viaje.
7. El pasajero recibe una notificación si el conductor lo retira del viaje.
8. Puede editar su perfil y consultar el centro de ayuda o las notificaciones.

## 📝 Informe del proyecto

https://docs.google.com/document/d/1hn2dCoQcDkXkMCyznTd8IQAnJhfXsNnR/edit
