const CLAVE_NOTIFICACIONES = "rutau_lista_notificaciones";
const listaNotificaciones = document.querySelector("#notifications-list");
const botonMasNotificaciones = document.querySelector("#notifications-more");
const estadoNotificaciones = document.querySelector("#notifications-status");
const cantidadPorPagina = 5;

const normalizarCorreo = (correo) => correo.trim().toLowerCase();

const obtenerCorreoSesion = () => {
    const sesion = leerDatos("rutau_sesion_actual", null);
    if (!sesion) return "";

    if (typeof sesion.correo === "string" && sesion.correo.trim()) {
        return normalizarCorreo(sesion.correo);
    }

    if (typeof sesion.nombre !== "string" || !sesion.nombre.trim()) {
        return "";
    }

    const usuarios = leerDatos("rutau_lista_usuarios", []);
    if (!Array.isArray(usuarios)) {
        throw new TypeError("La lista guardada de usuarios no es válida.");
    }

    const normalizarNombre = (nombre) => nombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
    const coincidencias = usuarios.filter((usuario) =>
        typeof usuario.nombre === "string"
        && typeof usuario.correo === "string"
        && usuario.correo.trim()
        && normalizarNombre(usuario.nombre) === normalizarNombre(sesion.nombre)
    );

    return coincidencias.length === 1
        ? normalizarCorreo(coincidencias[0].correo)
        : "";
};

const crearElemento = (etiqueta, clase, texto) => {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto) elemento.textContent = texto;
    return elemento;
};

const crearElementoNotificacion = (notificacion) => {
    const elemento = crearElemento("li", "notification-item card");
    const contenido = crearElemento("div", "notification-copy");
    const titulo = crearElemento("h2", "card-title", notificacion.title);
    const mensaje = crearElemento("p", "notification-message", notificacion.message);
    const fecha = new Date(notificacion.createdAt);
    const hora = crearElemento("time", "", new Intl.DateTimeFormat("es-PE", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(fecha));
    hora.dateTime = notificacion.createdAt;

    contenido.append(titulo, mensaje, hora);
    elemento.append(contenido);

    const enlace = crearElemento("a", "notification-trip-link", "Ir al viaje");
    enlace.href = `../viajes/detalles_viaje.html?id=${encodeURIComponent(notificacion.tripId)}`;
    elemento.append(enlace);

    return elemento;
};

if (listaNotificaciones && botonMasNotificaciones && estadoNotificaciones) {
    const correoSesion = obtenerCorreoSesion();

    if (!correoSesion) {
        estadoNotificaciones.textContent =
            "No se pudo identificar tu cuenta para cargar las notificaciones.";
        estadoNotificaciones.hidden = false;
        botonMasNotificaciones.hidden = true;
    } else {
        const notificacionesGuardadas = leerDatos(CLAVE_NOTIFICACIONES, []);
        if (!Array.isArray(notificacionesGuardadas)) {
            throw new TypeError("La lista guardada de notificaciones no es válida.");
        }

        const notificaciones = notificacionesGuardadas
            .filter((notificacion) => {
                if (!notificacion
                    || typeof notificacion.recipientEmail !== "string"
                    || typeof notificacion.title !== "string"
                    || typeof notificacion.message !== "string"
                    || typeof notificacion.createdAt !== "string"
                    || (typeof notificacion.tripId !== "string"
                        && typeof notificacion.tripId !== "number")
                ) {
                    throw new TypeError("Una notificación guardada no tiene un formato válido.");
                }

                if (Number.isNaN(new Date(notificacion.createdAt).getTime())) {
                    throw new TypeError("Una notificación guardada tiene una fecha inválida.");
                }

                return normalizarCorreo(notificacion.recipientEmail) === correoSesion;
            })
            .sort((a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );

        let cantidadVisible = cantidadPorPagina;
        const mostrarNotificaciones = () => {
            const visibles = notificaciones.slice(0, cantidadVisible);
            listaNotificaciones.replaceChildren(
                ...visibles.map(crearElementoNotificacion)
            );
            estadoNotificaciones.textContent = notificaciones.length
                ? ""
                : "Aún no tienes notificaciones.";
            estadoNotificaciones.hidden = notificaciones.length > 0;
            botonMasNotificaciones.hidden = cantidadVisible >= notificaciones.length;
        };

        botonMasNotificaciones.addEventListener("click", () => {
            cantidadVisible += cantidadPorPagina;
            mostrarNotificaciones();
        });

        mostrarNotificaciones();
    }
}
