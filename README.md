# 🚗 RutaU — Carpooling Universitario

<p align="center" style="background-color: white">
  <img src="img/ruta-u-logo.png">
</p>

Plataforma web de carpooling eficiente, accesible y segura diseñada para conectar a la comunidad universitaria de Lima Metropolitana mediante un modelo de economía colaborativa y conectividad inteligente.

---

## 📌 Contexto y Problemática

Moverse por Lima Metropolitana representa un reto diario para la comunidad universitaria debido a la alta congestión vehicular, los largos tiempos de viaje y las deficiencias del transporte público en términos de comodidad y seguridad. 
- **Estudiantes sin vehículo:** Enfrentan trayectos largos y aglomeraciones en transporte público o deben asumir altos costos en taxis por aplicación.
- **Estudiantes con vehículo:** Realizan recorridos diarios con asientos vacíos, asumiendo en solitario el costo completo del combustible y mantenimiento.

**RutaU** soluciona esta problemática automatizando el *matching* entre estudiantes que comparten rutas y horarios compatibles, garantizando la identidad mediante validación de correo institucional y reduciendo drásticamente los gastos de transporte.

---

## 🎯 Propuesta de Valor

* **Para el Pasajero:** Un traslado más cómodo y seguro que el transporte público, significativamente más económico que un taxi privado, viajando exclusivamente con miembros verificados de su comunidad universitaria.
* **Para el Conductor:** Una alternativa sencilla para monetizar los asientos libres de su vehículo, dividiendo y reduciendo los gastos de combustible y mantenimiento habituales.

---

## 🛠️ Stack Tecnológico y Diseño

* **Frontend:** HTML y CSS.
* **Diseño UI/UX:** Mockframes y Mockups oficiales diseñados en [Figma de RutaU](https://www.figma.com/design/MSs2wWWnPmxHptLHo3lsGn/RutaU?node-id=41-500&m=dev&t=Ugnw5NFw4MgDYzqP-1).
* **Control de Versiones:** Git y GitHub.

---

### Asistente RutaU

El asistente usa una función de Netlify como proxy para Gemini. Configura
`GEMINI_API_KEY` en el archivo `.env` local y como variable de entorno del sitio
en Netlify. No incluyas la clave en archivos del frontend: `agent.js` llama al
proxy y `js/chat.js` lee la clave únicamente en el servidor. Para probarlo
localmente, ejecuta `netlify dev` desde la raíz del proyecto.

## 📂 Estructura del Repositorio

La organización del proyecto separa la interfaz estática, las hojas de estilo, los scripts y la documentación del MVP. Los estilos están repartidos entre una hoja base, una hoja de variables y hojas específicas por pantalla o grupo; todavía no están unificados en un único archivo:

```text
├── index.html                       # Landing, con su propia cabecera y pie
├── css/
│   ├── styles.css                   # Estilos base, cabecera global y estilos de la portada y otros componentes
│   ├── tokens.css                   # Variables compartidas y algunos valores base del documento
│   ├── help.css                     # Centro de ayuda y reglas de cabecera usadas por varias páginas
│   ├── login.css                    # Estilos específicos de acceso
│   ├── register.css                 # Estilos específicos de registro
│   ├── menu.css                     # Estilos del menú desplegable
│   ├── search-trips.css             # Búsqueda de viajes
│   ├── trip-details.css             # Detalle de viaje
│   ├── publish-trip.css             # Publicación de viaje
│   ├── planned-trips.css            # Viajes planeados
│   ├── profile.css                  # Perfil
│   └── notifications.css            # Notificaciones
├── js/                              # Scripts del proyecto
├── img/                             # Imágenes del sitio
└── pages/
    ├── auth/                        # Grupo de acceso (se nombra por su función)
    │   ├── login.html
    │   └── registro.html
    ├── help/
    │   └── ayuda.html
    ├── user/
    │   ├── menu_desplegable.html
    │   ├── notificaciones.html
    │   └── perfil.html
    └── viajes/
        ├── buscar_viaje.html
        ├── detalles_viaje.html
        ├── publicar_viaje.html
        └── viajes_planeados.html
```

## 📝 Informe del proyecto

https://docs.google.com/document/d/1hn2dCoQcDkXkMCyznTd8IQAnJhfXsNnR/edit
