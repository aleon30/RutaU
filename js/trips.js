const CLAVE_VIAJES = "rutau_lista_viajes";
const CLAVE_NOTIFICACIONES = "rutau_lista_notificaciones";
const formularioPublicacion = document.querySelector("#trip-publish-form");
const resultadosViajes = document.querySelector("#search-results");
const formularioFiltros = document.querySelector("#trip-filters");
const detalleViaje = document.querySelector("#details-layout");
const controlesReserva = document.querySelector("#reservation-controls");
const estadoReserva = document.querySelector("#reservation-status");
const botonReservarViaje = document.querySelector("#reserve-button");
const botonCancelarReserva = document.querySelector("#cancel-reservation-button");
const dialogoCancelarReserva = document.querySelector("#cancel-reservation-dialog");
const botonMantenerReserva = document.querySelector("#keep-reservation-button");
const botonConfirmarCancelacion = document.querySelector("#confirm-cancel-reservation");
const botonCancelarViaje = document.querySelector("#cancel-trip-button");
const dialogoCancelarViaje = document.querySelector("#cancel-trip-dialog");
const botonMantenerViaje = document.querySelector("#keep-trip-button");
const botonConfirmarCancelacionViaje = document.querySelector("#confirm-cancel-trip");
const dialogoExpulsionPasajero = document.querySelector("#remove-passenger-dialog");
const botonMantenerPasajero = document.querySelector("#keep-passenger-button");
const botonConfirmarExpulsion = document.querySelector("#confirm-remove-passenger");
const estadoPublicacion = document.querySelector("#trip-publish-status");
let idViajeDetalle = null;
let usuarioReservaActual = null;
let correoPasajeroPendiente = null;

const viajesIniciales = [
    {
        id: 1,
        origin: "UPC Monterrico",
        destination: "UPC Villa",
        date: "2026-02-08",
        departureTime: "10:45",
        arrivalTime: "11:30",
        seats: 2,
        totalSeats: 5,
        price: 34,
        driverName: "Luciana Vargas Paredes",
        university: "UPC",
        driverTrips: 27,
        driverRating: "4.95",
        vehicleModel: "Toyota Corolla",
        vehicleColor: "Blanco",
        licensePlate: "ANX-766",
    },
    {
        id: 2,
        origin: "UNMSM",
        destination: "UNI",
        date: "2026-01-09",
        departureTime: "16:00",
        arrivalTime: "16:45",
        seats: 4,
        totalSeats: 5,
        price: 67,
        driverName: "Valeria Fernandez Salazar",
        university: "UNMSM",
        driverTrips: 18,
        driverRating: "4.88",
        vehicleModel: "Kia Sportage",
        vehicleColor: "Gris",
        licensePlate: "XYZ-789",
    },
    {
        id: 3,
        origin: "PUCP",
        destination: "UNMSM",
        date: "2025-12-17",
        departureTime: "00:10",
        arrivalTime: "00:50",
        seats: 3,
        totalSeats: 5,
        price: 14,
        driverName: "Nicolas Torres Rojas",
        university: "PUCP",
        driverTrips: 12,
        driverRating: "4.76",
        vehicleModel: "Hyundai Elantra",
        vehicleColor: "Negro",
        licensePlate: "DEF-456",
    },
    {
        id: 4,
        origin: "UNMSM",
        destination: "ULIMA",
        date: "2026-09-08",
        departureTime: "11:30",
        arrivalTime: "12:15",
        seats: 1,
        totalSeats: 5,
        price: 39,
        driverName: "Camila Rojas Mendoza",
        university: "UNMSM",
        driverTrips: 21,
        driverRating: "4.91",
        vehicleModel: "Mazda 3",
        vehicleColor: "Rojo",
        licensePlate: "GHT-321",
    },
    {
        id: 5,
        origin: "UTP",
        destination: "UCV",
        date: "2026-09-20",
        departureTime: "09:00",
        arrivalTime: "10:00",
        seats: 4,
        totalSeats: 8,
        price: 24,
        driverName: "Diego Martinez Vargas",
        university: "UTP",
        driverTrips: 27,
        driverRating: "4.95",
        vehicleModel: "Toyota Yaris",
        vehicleColor: "Plata",
        licensePlate: "JKS-654",
    },
    {
        id: 6,
        origin: "UPC San Isidro",
        destination: "UPC San Miguel",
        date: "2026-02-17",
        departureTime: "15:30",
        arrivalTime: "16:20",
        seats: 3,
        totalSeats: 8,
        price: 26,
        driverName: "Sofia Navarro Campos",
        university: "UPC",
        driverTrips: 15,
        driverRating: "4.83",
        vehicleModel: "Honda Civic",
        vehicleColor: "Azul",
        licensePlate: "LMN-987",
    },
];

const obtenerViajes = () => {
    const viajesGuardados = localStorage.getItem(CLAVE_VIAJES);
    const viajes = viajesGuardados === null
        ? viajesIniciales.map((viaje) => ({ ...viaje }))
        : leerDatos(CLAVE_VIAJES, []);

    if (!Array.isArray(viajes)) {
        throw new TypeError("La lista guardada de viajes no es válida.");
    }

    if (viajesGuardados === null) {
        guardarDatos(CLAVE_VIAJES, viajes);
    }

    return viajes;
};

const normalizarTexto = (valor) => valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const formatearFecha = (fecha) => {
    const valor = new Date(`${fecha}T00:00:00`);
    return Number.isNaN(valor.getTime())
        ? fecha
        : valor.toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });
};

const formatearHora = (hora) => {
    const [horas, minutos] = hora.split(":").map(Number);
    const valor = new Date(2000, 0, 1, horas, minutos);

    return Number.isNaN(valor.getTime())
        ? hora
        : valor.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
        });
};

const crearElemento = (etiqueta, clase, texto) => {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
};

const crearIcono = (ruta) => {
    const imagen = document.createElement("img");
    imagen.src = ruta;
    imagen.alt = "";
    return imagen;
};

const textoAsientos = (viaje) => {
    if (viaje.totalSeats) {
        return `${viaje.seats} de ${viaje.totalSeats} disponibles`;
    }

    return `${viaje.seats} asiento${Number(viaje.seats) === 1 ? "" : "s"} disponibles`;
};

const formatearPrecio = (precio) => Number(precio).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

const crearTarjetaViaje = (viaje) => {
    const tarjeta = crearElemento("article", "trip-card card");
    tarjeta.dataset.origin = viaje.origin;
    tarjeta.dataset.destination = viaje.destination;
    tarjeta.dataset.date = viaje.date;
    tarjeta.dataset.time = viaje.departureTime;
    tarjeta.dataset.seats = String(viaje.seats);
    tarjeta.dataset.price = String(viaje.price);

    const ruta = crearElemento("h2", "card-title", `${viaje.origin} → ${viaje.destination}`);
    const detalles = crearElemento("div", "trip-details");
    const fecha = crearElemento("span", "trip-date");
    fecha.append(
        crearElemento("span", "", formatearFecha(viaje.date)),
        crearIcono("../../img/trip-calendar.svg")
    );

    const hora = crearElemento("span", "trip-time");
    hora.append(
        crearElemento("span", "", formatearHora(viaje.departureTime)),
        crearIcono("../../img/trip-clock-a.svg")
    );

    const detallesLink = crearElemento("a", "trip-link", "Ver detalles del viaje");
    detallesLink.href = `detalles_viaje.html?id=${encodeURIComponent(viaje.id)}`;

    detalles.append(
        fecha,
        hora,
        crearElemento("span", "", textoAsientos(viaje)),
        crearElemento("span", "", `Precio: S/ ${formatearPrecio(viaje.price)}`),
        detallesLink
    );
    tarjeta.append(ruta, detalles);

    return tarjeta;
};

const obtenerRangoPrecio = (valor) => {
    const cantidades = valor.match(/\d+(?:[.,]\d+)?/g);
    if (!cantidades) return null;

    const precios = cantidades.map((cantidad) => Number(cantidad.replace(",", ".")));
    return precios.length > 1
        ? { minimo: Math.min(...precios), maximo: Math.max(...precios) }
        : { minimo: precios[0], maximo: precios[0] };
};

const coincideConFiltrosViaje = (viaje, filtros) => {
    const origen = normalizarTexto(
        typeof filtros.origin === "string" ? filtros.origin : ""
    );
    const destino = normalizarTexto(
        typeof filtros.destination === "string" ? filtros.destination : ""
    );
    const fecha = filtros.date || "";
    const hora = filtros.time || "";
    const asientos = Number(filtros.seats) || 0;
    const precioMinimo = filtros.minPrice;
    const precioMaximo = filtros.maxPrice;
    const precio = Number(viaje.price);

    return normalizarTexto(typeof viaje.origin === "string" ? viaje.origin : "").includes(origen)
        && normalizarTexto(typeof viaje.destination === "string" ? viaje.destination : "").includes(destino)
        && (!fecha || viaje.date === fecha)
        && (!hora || (viaje.departureTime || "").startsWith(hora))
        && (!asientos || Number(viaje.seats) >= asientos)
        && (precioMinimo == null || precio >= precioMinimo)
        && (precioMaximo == null || precio <= precioMaximo);
};

const obtenerIdentidadReserva = () => {
    const sesion = leerDatos("rutau_sesion_actual", null);
    if (!sesion) return null;

    if (typeof sesion.correo === "string" && sesion.correo.trim()) {
        return {
            correo: sesion.correo.trim().toLowerCase(),
            nombre: [sesion.nombre, sesion.apellido]
                .filter((parte) => typeof parte === "string" && parte.trim())
                .join(" "),
        };
    }

    if (typeof sesion.nombre !== "string" || !sesion.nombre.trim()) {
        return null;
    }

    const usuarios = leerDatos("rutau_lista_usuarios", []);
    if (!Array.isArray(usuarios)) {
        throw new TypeError("La lista guardada de usuarios no es válida.");
    }

    const coincidencias = usuarios.filter((usuario) =>
        typeof usuario.nombre === "string"
        && typeof usuario.correo === "string"
        && usuario.correo.trim()
        && normalizarTexto(usuario.nombre) === normalizarTexto(sesion.nombre)
    );

    if (coincidencias.length !== 1) return null;

    const usuario = coincidencias[0];
    const sesionCompleta = {
        ...sesion,
        correo: usuario.correo,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
    };
    guardarDatos("rutau_sesion_actual", sesionCompleta);

    return {
        correo: usuario.correo.trim().toLowerCase(),
        nombre: [usuario.nombre, usuario.apellido]
            .filter((parte) => typeof parte === "string" && parte.trim())
            .join(" "),
    };
};

const esCreadorDelViaje = (viaje, usuario = usuarioReservaActual) => Boolean(
    usuario
    && typeof viaje.driverEmail === "string"
    && viaje.driverEmail.trim().toLowerCase() === usuario.correo
);

const guardarNotificacion = (correo, titulo, mensaje, idViaje) => {
    const notificaciones = leerDatos(CLAVE_NOTIFICACIONES, []);
    if (!Array.isArray(notificaciones)) {
        throw new TypeError("La lista guardada de notificaciones no es válida.");
    }

    notificaciones.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        recipientEmail: correo.trim().toLowerCase(),
        title: titulo,
        message: mensaje,
        createdAt: new Date().toISOString(),
        tripId: String(idViaje),
    });
    guardarDatos(CLAVE_NOTIFICACIONES, notificaciones);
};

const obtenerReservasDeViaje = (viaje) => {
    if (viaje.reservations === undefined) return [];
    if (!Array.isArray(viaje.reservations)) {
        throw new TypeError("Las reservas guardadas para el viaje no son válidas.");
    }

    return viaje.reservations;
};

const mostrarMensajeReserva = (mensaje, estado) => {
    if (!controlesReserva || !estadoReserva) return;

    controlesReserva.classList.remove("is-reserved", "is-cancelled", "is-error");
    if (estado === "success") {
        controlesReserva.classList.add("is-reserved");
    } else if (estado === "cancelled" || estado === "error") {
        controlesReserva.classList.add(`is-${estado}`);
    }

    estadoReserva.className = "reservation-status";
    if (estado) estadoReserva.classList.add(`is-${estado}`);
    estadoReserva.textContent = mensaje;
    estadoReserva.hidden = !mensaje;
};

const actualizarControlesReserva = (viaje) => {
    if (!controlesReserva
        || !estadoReserva
        || !botonReservarViaje
        || !botonCancelarReserva
        || !botonCancelarViaje
    ) {
        return;
    }

    controlesReserva.classList.remove("is-reserved", "is-cancelled", "is-error");
    mostrarMensajeReserva("", "");
    botonReservarViaje.hidden = false;
    botonReservarViaje.disabled = false;
    botonReservarViaje.textContent = "Reservar viaje";
    botonCancelarReserva.hidden = true;
    botonCancelarViaje.hidden = true;

    if (!usuarioReservaActual) {
        botonReservarViaje.hidden = true;
        mostrarMensajeReserva(
            "No pudimos identificar tu cuenta. Inicia sesión nuevamente.",
            "error"
        );
        return;
    }

    if (esCreadorDelViaje(viaje)) {
        botonReservarViaje.hidden = true;
        botonCancelarViaje.hidden = false;
        mostrarMensajeReserva("No puedes reservar un asiento en tu propio viaje.", "");
        return;
    }

    const reservas = obtenerReservasDeViaje(viaje);
    const reservaPropia = reservas.find((reserva) =>
        reserva
        && typeof reserva.email === "string"
        && reserva.email.trim().toLowerCase() === usuarioReservaActual.correo
    );
    const asientosDisponibles = Number(viaje.seats);
    const quedanAsientos = Number.isFinite(asientosDisponibles) && asientosDisponibles > 0;

    if (reservaPropia?.active) {
        controlesReserva.classList.add("is-reserved");
        botonReservarViaje.hidden = true;
        botonCancelarReserva.hidden = false;
        mostrarMensajeReserva("¡Viaje reservado exitosamente!", "success");
        return;
    }

    if (reservaPropia && !reservaPropia.active) {
        controlesReserva.classList.add("is-cancelled");
        botonReservarViaje.hidden = !quedanAsientos;
        if (quedanAsientos) botonReservarViaje.textContent = "Reservar nuevamente";
        mostrarMensajeReserva(
            quedanAsientos
                ? "Viaje cancelado."
                : "Viaje cancelado. No quedan asientos disponibles.",
            "cancelled"
        );
        return;
    }

    if (!quedanAsientos) {
        botonReservarViaje.hidden = true;
        mostrarMensajeReserva("No hay asientos disponibles para este viaje.", "error");
    }
};

const mostrarPasajeros = (viaje) => {
    const pasajeros = document.querySelector("#passenger-list");
    const reservasActivas = obtenerReservasDeViaje(viaje)
        .filter((reserva) => reserva?.active);

    if (reservasActivas.length === 0) {
        pasajeros.replaceChildren(crearElemento("li", "", "Aún no hay pasajeros."));
        return;
    }

    pasajeros.replaceChildren(...reservasActivas.map((reserva) => {
        const pasajero = crearElemento("li");
        const nombre = reserva.name || reserva.email;
        pasajero.append(crearElemento("span", "", nombre));

        if (esCreadorDelViaje(viaje)
            && typeof reserva.email === "string"
            && reserva.email.trim()
            && reserva.email.trim().toLowerCase() !== usuarioReservaActual.correo
        ) {
            const botonExpulsar = crearElemento(
                "button",
                "passenger-remove-button",
                "Expulsar pasajero"
            );
            botonExpulsar.type = "button";
            botonExpulsar.setAttribute("aria-label", `Expulsar a ${nombre} del viaje`);
            botonExpulsar.addEventListener("click", () =>
                solicitarExpulsionPasajero(reserva.email)
            );
            pasajero.append(botonExpulsar);
        }

        return pasajero;
    }));
};

const aplicarFiltros = () => {
    const rangoPrecio = obtenerRangoPrecio(document.querySelector("#filter-price").value);
    const filtros = {
        origin: document.querySelector("#filter-origin").value,
        destination: document.querySelector("#filter-destination").value,
        date: document.querySelector("#filter-date").value,
        time: document.querySelector("#filter-time").value,
        seats: Number(document.querySelector("#filter-seats").value || 0),
        minPrice: rangoPrecio?.minimo ?? null,
        maxPrice: rangoPrecio?.maximo ?? null,
    };
    const tarjetas = [...resultadosViajes.querySelectorAll(".trip-card")];
    let visibles = 0;

    tarjetas.forEach((tarjeta) => {
        const coincide = coincideConFiltrosViaje({
            origin: tarjeta.dataset.origin,
            destination: tarjeta.dataset.destination,
            date: tarjeta.dataset.date,
            departureTime: tarjeta.dataset.time,
            seats: Number(tarjeta.dataset.seats),
            price: Number(tarjeta.dataset.price),
        }, filtros);

        tarjeta.hidden = !coincide;
        if (coincide) visibles += 1;
    });

    const estadoVacio = document.querySelector("#search-empty-state");
    if (estadoVacio) estadoVacio.hidden = visibles > 0;

    const estadoFiltros = formularioFiltros.querySelector(".filter-status");
    const hayFiltros = Boolean(
        filtros.origin
        || filtros.destination
        || filtros.date
        || filtros.time
        || filtros.seats
        || rangoPrecio
    );
    if (estadoFiltros) {
        estadoFiltros.hidden = !hayFiltros;
        estadoFiltros.textContent = `${visibles} viaje${visibles === 1 ? "" : "s"} encontrado${visibles === 1 ? "" : "s"}.`;
    }
};

window.RutaU = window.RutaU || {};
window.RutaU.buscarViajes = (filtros = {}) => {
    if (!filtros || typeof filtros !== "object" || Array.isArray(filtros)) {
        throw new TypeError("Los filtros de búsqueda no son válidos.");
    }

    const filtrosValidos = {
        origin:
            typeof filtros.origin === "string" ? filtros.origin.trim() : "",
        destination:
            typeof filtros.destination === "string" ? filtros.destination.trim() : "",
        date: typeof filtros.date === "string" ? filtros.date.trim() : "",
        time: typeof filtros.time === "string" ? filtros.time.trim() : "",
        seats: Number.isFinite(Number(filtros.seats)) ? Number(filtros.seats) : 0,
        minPrice: Number.isFinite(Number(filtros.minPrice)) ? Number(filtros.minPrice) : null,
        maxPrice: Number.isFinite(Number(filtros.maxPrice)) ? Number(filtros.maxPrice) : null,
    };

    if (filtros.minPrice == null) filtrosValidos.minPrice = null;
    if (filtros.maxPrice == null) filtrosValidos.maxPrice = null;

    return obtenerViajes().filter((viaje) =>
        coincideConFiltrosViaje(viaje, filtrosValidos)
    );
};

const inicializarBusqueda = () => {
    obtenerViajes().forEach((viaje) => resultadosViajes.append(crearTarjetaViaje(viaje)));

    const parametros = new URLSearchParams(location.search);
    const valoresIniciales = {
        "filter-origin": parametros.get("desde") || parametros.get("origin"),
        "filter-destination": parametros.get("hacia") || parametros.get("destination"),
        "filter-date": parametros.get("fecha") || parametros.get("date"),
    };

    Object.entries(valoresIniciales).forEach(([id, valor]) => {
        if (valor) document.getElementById(id).value = valor;
    });

    const botonFiltros = document.querySelector("#filter-toggle");
    botonFiltros.addEventListener("click", () => {
        const expandido = botonFiltros.getAttribute("aria-expanded") === "true";
        botonFiltros.setAttribute("aria-expanded", String(!expandido));
        formularioFiltros.hidden = expandido;
    });

    formularioFiltros.addEventListener("submit", (evento) => {
        evento.preventDefault();
        aplicarFiltros();
    });

    aplicarFiltros();
};

const publicarViaje = (evento) => {
    evento.preventDefault();
    if (!formularioPublicacion.reportValidity()) return;

    const identidadConductor = obtenerIdentidadReserva();
    if (!identidadConductor) {
        if (estadoPublicacion) {
            estadoPublicacion.textContent =
                "No se pudo identificar tu cuenta. Inicia sesión nuevamente antes de publicar un viaje.";
            estadoPublicacion.classList.add("is-error");
            estadoPublicacion.hidden = false;
        }
        console.error("No se pudo identificar al usuario que publica el viaje.");
        return;
    }

    if (estadoPublicacion) {
        estadoPublicacion.textContent = "";
        estadoPublicacion.classList.remove("is-error");
        estadoPublicacion.hidden = true;
    }

    const viajes = obtenerViajes();
    const ids = viajes.map((viaje) => Number(viaje.id)).filter(Number.isSafeInteger);
    const viaje = {
        id: Math.max(0, ...ids) + 1,
        origin: document.querySelector("#trip-origin").value.trim(),
        destination: document.querySelector("#trip-destination").value.trim(),
        date: document.querySelector("#trip-date").value,
        departureTime: document.querySelector("#trip-departure-time").value,
        arrivalTime: document.querySelector("#trip-arrival-time").value,
        seats: Number(document.querySelector("#trip-seats").value),
        totalSeats: Number(document.querySelector("#trip-seats").value),
        price: Number(document.querySelector("#trip-price").value),
        driverName: document.querySelector("#trip-driver-name").value.trim(),
        driverEmail: identidadConductor.correo,
        university: document.querySelector("#trip-university").value.trim(),
        vehicleModel: document.querySelector("#trip-vehicle-model").value.trim(),
        vehicleColor: document.querySelector("#trip-vehicle-color").value.trim(),
        licensePlate: document.querySelector("#trip-license-plate").value.trim(),
    };

    viajes.push(viaje);
    guardarDatos(CLAVE_VIAJES, viajes);
    location.href = "buscar_viaje.html";
};

const validarDatosPublicacionViaje = (datos) => {
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
        return { ok: false, codigo: "invalid_data" };
    }

    const camposTexto = [
        "origin",
        "destination",
        "date",
        "departureTime",
        "arrivalTime",
        "university",
        "vehicleModel",
        "vehicleColor",
        "licensePlate",
    ];
    const datosNormalizados = Object.fromEntries(
        camposTexto.map((campo) => [
            campo,
            typeof datos[campo] === "string" ? datos[campo].trim() : "",
        ])
    );
    const camposFaltantes = camposTexto.filter(
        (campo) => !datosNormalizados[campo]
    );

    if (camposFaltantes.length) {
        return {
            ok: false,
            codigo: "missing_fields",
            camposFaltantes,
        };
    }

    const fecha = datosNormalizados.date;
    const fechaValida =
        /^\d{4}-\d{2}-\d{2}$/.test(fecha)
        && !Number.isNaN(new Date(`${fecha}T00:00:00.000Z`).getTime())
        && new Date(`${fecha}T00:00:00.000Z`).toISOString().slice(0, 10) === fecha;
    if (!fechaValida) {
        return { ok: false, codigo: "invalid_date" };
    }

    const horaValida = (hora) =>
        /^\d{2}:\d{2}$/.test(hora)
        && Number(hora.slice(0, 2)) <= 23
        && Number(hora.slice(3, 5)) <= 59;
    if (
        !horaValida(datosNormalizados.departureTime)
        || !horaValida(datosNormalizados.arrivalTime)
    ) {
        return { ok: false, codigo: "invalid_time" };
    }

    const asientos = Number(datos.seats);
    if (!Number.isSafeInteger(asientos) || asientos < 1) {
        return { ok: false, codigo: "invalid_seats" };
    }

    const precio = Number(datos.price);
    if (!Number.isFinite(precio) || precio <= 0) {
        return { ok: false, codigo: "invalid_price" };
    }

    return {
        ok: true,
        datos: {
            ...datosNormalizados,
            seats: asientos,
            price: precio,
        },
    };
};

const prepararPublicacionViaje = (datos) => {
    const resultado = validarDatosPublicacionViaje(datos);
    if (!resultado.ok) return resultado;

    const usuario = obtenerIdentidadReserva();
    if (!usuario) return { ok: false, codigo: "login_required" };
    if (!usuario.nombre.trim()) {
        return { ok: false, codigo: "missing_driver_name" };
    }

    return {
        ok: true,
        datos: resultado.datos,
        nombreConductor: usuario.nombre,
        correoConductor: usuario.correo,
    };
};

const confirmarPublicacionViaje = (
    datos,
    correoConfirmado,
    nombreConfirmado
) => {
    const usuario = obtenerIdentidadReserva();
    if (!usuario) return { ok: false, codigo: "login_required" };
    if (!usuario.nombre.trim()) {
        return { ok: false, codigo: "missing_driver_name" };
    }
    if (
        (correoConfirmado && correoConfirmado !== usuario.correo)
        || (nombreConfirmado && nombreConfirmado !== usuario.nombre)
    ) {
        return { ok: false, codigo: "session_changed" };
    }

    const resultado = validarDatosPublicacionViaje(datos);
    if (!resultado.ok) return resultado;

    const viajes = obtenerViajes();
    const ids = viajes
        .map((viaje) => Number(viaje?.id))
        .filter((id) => Number.isSafeInteger(id) && id >= 0);
    let id = Math.max(0, ...ids) + 1;
    while (viajes.some((viaje) => String(viaje?.id) === String(id))) {
        id += 1;
    }

    const viaje = {
        id,
        ...resultado.datos,
        totalSeats: resultado.datos.seats,
        driverName: usuario.nombre,
        driverEmail: usuario.correo,
    };
    viajes.push(viaje);
    guardarDatos(CLAVE_VIAJES, viajes);

    return {
        ok: true,
        viaje,
        nombreConductor: usuario.nombre,
    };
};

window.RutaU.prepararPublicacionViaje = (datos) =>
    prepararPublicacionViaje(datos);
window.RutaU.confirmarPublicacionViaje = (
    datos,
    correoConfirmado,
    nombreConfirmado
) => confirmarPublicacionViaje(datos, correoConfirmado, nombreConfirmado);

const mostrarDetalleViaje = () => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) {
        if (controlesReserva) controlesReserva.hidden = true;
        return;
    }

    idViajeDetalle = id;
    usuarioReservaActual = obtenerIdentidadReserva();
    if (controlesReserva) controlesReserva.hidden = false;

    const viajes = obtenerViajes();
    const viaje = viajes.find((elemento) => String(elemento.id) === id);
    if (!viaje) {
        document.querySelector("#trip-detail-status").hidden = false;
        detalleViaje.hidden = true;
        return;
    }
    detalleViaje.hidden = false;

    const asignarTexto = (selector, texto) => {
        document.querySelector(selector).textContent = texto;
    };

    asignarTexto("#detail-driver-name", viaje.driverName);
    asignarTexto("#detail-driver-university", viaje.university);
    const viajesDelConductor = viajes
        .filter((item) => item.driverName === viaje.driverName).length;
    asignarTexto("#detail-driver-trips", String(viaje.driverTrips ?? viajesDelConductor));
    asignarTexto("#detail-driver-rating", viaje.driverRating || "Sin calificación");
    document.querySelector("#driver-photo").alt = viaje.driverName;

    asignarTexto("#detail-route", `${viaje.origin} → ${viaje.destination}`);
    asignarTexto("#detail-date", formatearFecha(viaje.date));
    asignarTexto("#detail-departure-time", formatearHora(viaje.departureTime));
    asignarTexto("#detail-arrival-time", formatearHora(viaje.arrivalTime));
    asignarTexto("#detail-seats", textoAsientos(viaje));
    asignarTexto("#detail-price", `S/ ${formatearPrecio(viaje.price)}`);
    asignarTexto("#detail-vehicle-model", viaje.vehicleModel);
    asignarTexto("#detail-vehicle-color", viaje.vehicleColor);
    asignarTexto("#detail-license-plate", viaje.licensePlate);

    actualizarControlesReserva(viaje);
    mostrarPasajeros(viaje);
};

const obtenerDetalleViajeGuardado = () => {
    const viajes = obtenerViajes();
    const indice = viajes.findIndex((viaje) => String(viaje.id) === idViajeDetalle);
    if (indice === -1) return null;

    return { viajes, indice, viaje: viajes[indice] };
};

const obtenerDatosPublicosViaje = (viaje) => ({
    id: String(viaje.id),
    origin: viaje.origin,
    destination: viaje.destination,
    date: viaje.date,
    departureTime: viaje.departureTime,
    arrivalTime: viaje.arrivalTime,
    seats: Number(viaje.seats),
    price: Number(viaje.price),
    driverName: viaje.driverName,
    university: viaje.university,
    driverTrips: viaje.driverTrips,
    driverRating: viaje.driverRating,
    vehicleModel: viaje.vehicleModel,
    vehicleColor: viaje.vehicleColor,
    licensePlate: viaje.licensePlate,
});

const verificarReservaPorId = (id) => {
    const usuario = obtenerIdentidadReserva();
    if (!usuario) return { ok: false, codigo: "login_required" };

    const viajes = obtenerViajes();
    const indice = viajes.findIndex((viaje) => String(viaje.id) === String(id));
    if (indice === -1) return { ok: false, codigo: "not_found" };

    const viaje = viajes[indice];
    if (esCreadorDelViaje(viaje, usuario)) {
        return { ok: false, codigo: "own_trip", viaje };
    }

    const reservas = obtenerReservasDeViaje(viaje);
    const reservaPropia = reservas.find((reserva) =>
        reserva
        && typeof reserva.email === "string"
        && reserva.email.trim().toLowerCase() === usuario.correo
    );
    if (reservaPropia?.active) {
        return { ok: false, codigo: "already_reserved", viaje };
    }

    const asientosDisponibles = Number(viaje.seats);
    if (!Number.isFinite(asientosDisponibles) || asientosDisponibles <= 0) {
        return { ok: false, codigo: "no_seats", viaje };
    }

    return {
        ok: true,
        usuario,
        viajes,
        indice,
        viaje,
        reservas,
        reservaPropia,
    };
};

const prepararReservaPorId = (id) => {
    const resultado = verificarReservaPorId(id);
    if (!resultado.ok) {
        return {
            ok: false,
            codigo: resultado.codigo,
            ...(resultado.viaje
                ? { viaje: obtenerDatosPublicosViaje(resultado.viaje) }
                : {}),
        };
    }

    return {
        ok: true,
        viaje: obtenerDatosPublicosViaje(resultado.viaje),
        nombrePasajero: resultado.usuario.nombre,
        correoPasajero: resultado.usuario.correo,
    };
};

const reservarViajePorId = (
    id,
    viajeConfirmado,
    correoConfirmado,
    nombreConfirmado
) => {
    const resultado = verificarReservaPorId(id);
    if (!resultado.ok) {
        return {
            ok: false,
            codigo: resultado.codigo,
            ...(resultado.viaje
                ? { viaje: obtenerDatosPublicosViaje(resultado.viaje) }
                : {}),
        };
    }

    if (
        (correoConfirmado && correoConfirmado !== resultado.usuario.correo)
        || (nombreConfirmado && nombreConfirmado !== resultado.usuario.nombre)
    ) {
        return { ok: false, codigo: "session_changed" };
    }

    const { usuario, viajes, indice, viaje, reservas, reservaPropia } = resultado;
    const viajeActual = obtenerDatosPublicosViaje(viaje);
    const camposConfirmacion = [
        "origin",
        "destination",
        "date",
        "departureTime",
        "arrivalTime",
        "seats",
        "price",
        "driverName",
        "university",
        "driverTrips",
        "driverRating",
        "vehicleModel",
        "vehicleColor",
        "licensePlate",
    ];
    const cambioDesdeConfirmacion = viajeConfirmado
        && camposConfirmacion.some(
            (campo) => viajeConfirmado[campo] !== viajeActual[campo]
        );

    if (cambioDesdeConfirmacion) {
        return {
            ok: false,
            codigo: "trip_changed",
            viaje: viajeActual,
        };
    }

    viaje.seats = Number(viaje.seats) - 1;
    viaje.reservations = reservas;
    if (reservaPropia) {
        reservaPropia.name = usuario.nombre;
        reservaPropia.active = true;
    } else {
        reservas.push({
            email: usuario.correo,
            name: usuario.nombre,
            active: true,
        });
    }

    viajes[indice] = viaje;
    guardarDatos(CLAVE_VIAJES, viajes);
    if (typeof viaje.driverEmail === "string" && viaje.driverEmail.trim()) {
        guardarNotificacion(
            viaje.driverEmail,
            "Nuevo pasajero",
            `${usuario.nombre || usuario.correo} reservó un asiento en tu viaje: ${viaje.origin} → ${viaje.destination}.`,
            viaje.id
        );
    }

    return {
        ok: true,
        viaje: obtenerDatosPublicosViaje(viaje),
        nombrePasajero: usuario.nombre,
        correoPasajero: usuario.correo,
    };
};

window.RutaU.prepararReservaViaje = (id) => prepararReservaPorId(id);
window.RutaU.confirmarReservaViaje = (
    id,
    viajeConfirmado,
    correoConfirmado,
    nombreConfirmado
) => {
    if (!viajeConfirmado || typeof viajeConfirmado !== "object") {
        return { ok: false, codigo: "invalid_confirmation" };
    }

    return reservarViajePorId(
        id,
        viajeConfirmado,
        correoConfirmado,
        nombreConfirmado
    );
};

const verificarCancelacionReservaPorId = (id) => {
    const usuario = obtenerIdentidadReserva();
    if (!usuario) return { ok: false, codigo: "login_required" };

    const viajes = obtenerViajes();
    const indice = viajes.findIndex((viaje) => String(viaje.id) === String(id));
    if (indice === -1) return { ok: false, codigo: "not_found" };

    const viaje = viajes[indice];
    const reservas = obtenerReservasDeViaje(viaje);
    const reservaPropia = reservas.find((reserva) =>
        reserva
        && typeof reserva.email === "string"
        && reserva.email.trim().toLowerCase() === usuario.correo
    );
    if (!reservaPropia?.active) {
        return { ok: false, codigo: "no_active_reservation", viaje };
    }

    const asientosDisponibles = Number(viaje.seats);
    const asientosTotales = Number(viaje.totalSeats);
    if (!Number.isFinite(asientosDisponibles)
        || asientosDisponibles < 0
        || (Number.isFinite(asientosTotales) && asientosDisponibles >= asientosTotales)
    ) {
        return { ok: false, codigo: "seat_limit", viaje };
    }

    return {
        ok: true,
        usuario,
        viajes,
        indice,
        viaje,
        reservaPropia,
    };
};

const listarReservasActivasUsuario = () => {
    const usuario = obtenerIdentidadReserva();
    if (!usuario) return [];

    return obtenerViajes()
        .filter((viaje) =>
            obtenerReservasDeViaje(viaje).some((reserva) =>
                reserva?.active
                && typeof reserva.email === "string"
                && reserva.email.trim().toLowerCase() === usuario.correo
            )
        )
        .map(obtenerDatosPublicosViaje);
};

const prepararCancelacionReservaPorId = (id) => {
    const resultado = verificarCancelacionReservaPorId(id);
    if (!resultado.ok) {
        return {
            ok: false,
            codigo: resultado.codigo,
            ...(resultado.viaje
                ? { viaje: obtenerDatosPublicosViaje(resultado.viaje) }
                : {}),
        };
    }

    return {
        ok: true,
        viaje: obtenerDatosPublicosViaje(resultado.viaje),
        nombrePasajero: resultado.usuario.nombre,
        correoPasajero: resultado.usuario.correo,
    };
};

const cancelarReservaPorId = (
    id,
    viajeConfirmado,
    correoConfirmado,
    nombreConfirmado
) => {
    const resultado = verificarCancelacionReservaPorId(id);
    if (!resultado.ok) {
        return {
            ok: false,
            codigo: resultado.codigo,
            ...(resultado.viaje
                ? { viaje: obtenerDatosPublicosViaje(resultado.viaje) }
                : {}),
        };
    }

    if (
        (correoConfirmado && correoConfirmado !== resultado.usuario.correo)
        || (nombreConfirmado && nombreConfirmado !== resultado.usuario.nombre)
    ) {
        return { ok: false, codigo: "session_changed" };
    }

    const viajeActual = obtenerDatosPublicosViaje(resultado.viaje);
    const camposConfirmacion = [
        "origin",
        "destination",
        "date",
        "departureTime",
        "arrivalTime",
        "seats",
        "price",
        "driverName",
        "university",
        "driverTrips",
        "driverRating",
        "vehicleModel",
        "vehicleColor",
        "licensePlate",
    ];
    const cambioDesdeConfirmacion = viajeConfirmado
        && camposConfirmacion.some(
            (campo) => viajeConfirmado[campo] !== viajeActual[campo]
        );

    if (cambioDesdeConfirmacion) {
        return {
            ok: false,
            codigo: "trip_changed",
            viaje: viajeActual,
        };
    }

    resultado.viaje.seats = Number(resultado.viaje.seats) + 1;
    resultado.reservaPropia.active = false;
    resultado.viajes[resultado.indice] = resultado.viaje;
    guardarDatos(CLAVE_VIAJES, resultado.viajes);

    return {
        ok: true,
        viaje: obtenerDatosPublicosViaje(resultado.viaje),
        nombrePasajero: resultado.usuario.nombre,
    };
};

window.RutaU.listarReservasActivasUsuario = listarReservasActivasUsuario;
window.RutaU.prepararCancelacionReservaViaje = (id) =>
    prepararCancelacionReservaPorId(id);
window.RutaU.confirmarCancelacionReservaViaje = (
    id,
    viajeConfirmado,
    correoConfirmado,
    nombreConfirmado
) => {
    if (!viajeConfirmado || typeof viajeConfirmado !== "object") {
        return { ok: false, codigo: "invalid_confirmation" };
    }

    return cancelarReservaPorId(
        id,
        viajeConfirmado,
        correoConfirmado,
        nombreConfirmado
    );
};

const reservarAsiento = () => {
    if (!idViajeDetalle || !usuarioReservaActual) {
        mostrarMensajeReserva(
            "No pudimos identificar tu cuenta. Inicia sesión nuevamente.",
            "error"
        );
        return;
    }

    const resultado = reservarViajePorId(idViajeDetalle);
    if (!resultado.ok && resultado.codigo === "own_trip") {
        const viaje = obtenerViajes().find(
            (elemento) => String(elemento.id) === String(idViajeDetalle)
        );
        if (viaje) actualizarControlesReserva(viaje);
        return;
    }

    mostrarDetalleViaje();
};

const solicitarCancelacionReserva = () => {
    const detalle = obtenerDetalleViajeGuardado();
    if (!detalle || !usuarioReservaActual) {
        mostrarDetalleViaje();
        return;
    }

    const reservaActiva = obtenerReservasDeViaje(detalle.viaje).some((reserva) =>
        reserva?.active
        && typeof reserva.email === "string"
        && reserva.email.trim().toLowerCase() === usuarioReservaActual.correo
    );
    if (reservaActiva) dialogoCancelarReserva.showModal();
    else mostrarDetalleViaje();
};

const confirmarCancelacionReserva = () => {
    if (dialogoCancelarReserva.open) dialogoCancelarReserva.close();

    if (!idViajeDetalle || !usuarioReservaActual) {
        mostrarDetalleViaje();
        return;
    }

    const resultado = cancelarReservaPorId(
        idViajeDetalle,
        undefined,
        usuarioReservaActual.correo,
        usuarioReservaActual.nombre
    );
    if (!resultado.ok && resultado.codigo === "no_active_reservation") {
        mostrarDetalleViaje();
        return;
    }

    if (!resultado.ok) {
        mostrarMensajeReserva(
            resultado.codigo === "seat_limit"
                ? "No se pudo liberar el asiento porque el viaje ya alcanzó su capacidad. Actualiza la página e inténtalo nuevamente."
                : "No se pudo cancelar la reserva. Actualiza la página e inténtalo nuevamente.",
            "error"
        );
        return;
    }

    mostrarDetalleViaje();
};

const solicitarCancelacionViaje = () => {
    const detalle = obtenerDetalleViajeGuardado();
    if (!detalle || !esCreadorDelViaje(detalle.viaje)) {
        mostrarDetalleViaje();
        return;
    }

    dialogoCancelarViaje.showModal();
};

const confirmarCancelacionViaje = () => {
    if (dialogoCancelarViaje.open) dialogoCancelarViaje.close();

    const detalle = obtenerDetalleViajeGuardado();
    if (!detalle || !esCreadorDelViaje(detalle.viaje)) {
        mostrarDetalleViaje();
        return;
    }

    const viajesActualizados = detalle.viajes.filter(
        (_, indice) => indice !== detalle.indice
    );
    guardarDatos(CLAVE_VIAJES, viajesActualizados);
    location.href = "buscar_viaje.html";
};

const solicitarExpulsionPasajero = (correoPasajero) => {
    const detalle = obtenerDetalleViajeGuardado();
    const correoNormalizado = typeof correoPasajero === "string"
        ? correoPasajero.trim().toLowerCase()
        : "";
    if (!detalle
        || !esCreadorDelViaje(detalle.viaje)
        || !correoNormalizado
    ) {
        mostrarDetalleViaje();
        return;
    }

    const reserva = obtenerReservasDeViaje(detalle.viaje).find((elemento) =>
        elemento?.active
        && typeof elemento.email === "string"
        && elemento.email.trim().toLowerCase() === correoNormalizado
    );
    if (!reserva) {
        mostrarDetalleViaje();
        return;
    }

    correoPasajeroPendiente = correoNormalizado;
    document.querySelector("#remove-passenger-name").textContent =
        reserva.name || reserva.email;
    dialogoExpulsionPasajero.showModal();
};

const confirmarExpulsionPasajero = () => {
    if (dialogoExpulsionPasajero.open) dialogoExpulsionPasajero.close();

    const correoPasajero = correoPasajeroPendiente;
    correoPasajeroPendiente = null;
    const detalle = obtenerDetalleViajeGuardado();
    if (!detalle
        || !esCreadorDelViaje(detalle.viaje)
        || !correoPasajero
    ) {
        mostrarDetalleViaje();
        return;
    }

    const { viajes, indice, viaje } = detalle;
    const reservas = obtenerReservasDeViaje(viaje);
    const reserva = reservas.find((elemento) =>
        elemento?.active
        && typeof elemento.email === "string"
        && elemento.email.trim().toLowerCase() === correoPasajero
    );
    if (!reserva) {
        mostrarDetalleViaje();
        return;
    }

    const asientosDisponibles = Number(viaje.seats);
    const asientosTotales = Number(viaje.totalSeats);
    if (!Number.isFinite(asientosDisponibles)
        || (Number.isFinite(asientosTotales) && asientosDisponibles >= asientosTotales)
    ) {
        mostrarMensajeReserva(
            "No se pudo retirar al pasajero. Actualiza la página e inténtalo nuevamente.",
            "error"
        );
        return;
    }

    viaje.seats = asientosDisponibles + 1;
    reserva.active = false;
    viajes[indice] = viaje;
    guardarDatos(CLAVE_VIAJES, viajes);
    guardarNotificacion(
        reserva.email,
        "Te retiraron de un viaje",
        `El conductor te retiró del viaje ${viaje.origin} → ${viaje.destination}.`,
        viaje.id
    );
    mostrarDetalleViaje();
};

// ==== PERFIL: ACTIVIDAD Y VIAJES RECIENTES ====
const listaViajesPerfil = document.querySelector("#profile-trip-list");
const cantidadViajesRecientesPerfil = 3;

const normalizarCorreoViaje = (correo) => (
    typeof correo === "string" ? correo.trim().toLowerCase() : ""
);

const obtenerInicioDeViaje = (viaje) => {
    if (typeof viaje.date !== "string" || typeof viaje.departureTime !== "string") {
        return null;
    }

    const inicio = new Date(`${viaje.date}T${viaje.departureTime}`);
    return Number.isNaN(inicio.getTime()) ? null : inicio;
};

// Los viajes no guardan un estado: se considera completado cuando ya pasó su hora de llegada.
const obtenerFinDeViaje = (viaje) => {
    const inicio = obtenerInicioDeViaje(viaje);
    if (!inicio || typeof viaje.arrivalTime !== "string") return inicio;

    const fin = new Date(`${viaje.date}T${viaje.arrivalTime}`);
    if (Number.isNaN(fin.getTime())) return inicio;
    if (fin < inicio) fin.setDate(fin.getDate() + 1);

    return fin;
};

// Un viaje cuenta si el usuario es su conductor (driverEmail) o tiene una reserva activa.
const obtenerParticipacionesDelUsuario = (correo, ahora = new Date()) => {
    const participaciones = new Map();

    obtenerViajes().forEach((viaje) => {
        if (!viaje || typeof viaje !== "object") return;

        const id = String(viaje.id);
        const inicio = obtenerInicioDeViaje(viaje);
        if (participaciones.has(id) || !inicio) return;

        const pasajeros = new Set(
            obtenerReservasDeViaje(viaje)
                .filter((reserva) => reserva?.active)
                .map((reserva) => normalizarCorreoViaje(reserva.email))
                .filter(Boolean)
        );
        const esConductor = normalizarCorreoViaje(viaje.driverEmail) === correo;
        const esPasajero = !esConductor && pasajeros.has(correo);
        if (!esConductor && !esPasajero) return;

        pasajeros.delete(correo);
        participaciones.set(id, {
            origen: viaje.origin,
            destino: viaje.destination,
            inicio,
            rol: esConductor ? "Conductor" : "Pasajero",
            completado: obtenerFinDeViaje(viaje) <= ahora,
            pasajeros: esConductor ? pasajeros.size : 0,
        });
    });

    return [...participaciones.values()]
        .sort((a, b) => b.inicio.getTime() - a.inicio.getTime());
};

const calcularActividadPerfil = (participaciones) => {
    const completadas = participaciones.filter((viaje) => viaje.completado);

    return {
        viajesRealizados: completadas.length,
        pasajerosTransportados: completadas
            .reduce((total, viaje) => total + viaje.pasajeros, 0),
    };
};

const crearViajeRecientePerfil = (participacion) => {
    const viaje = crearElemento("li", "profile-trip card");
    const detalles = crearElemento("div", "profile-trip-details");
    const fecha = crearElemento("time", "", participacion.inicio.toLocaleDateString("es-PE", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }));
    const descripcion = crearElemento("p");
    const claseEstado = participacion.completado
        ? "profile-trip-status"
        : "profile-trip-status profile-trip-status--upcoming";

    fecha.dateTime = participacion.inicio.toISOString();
    descripcion.append(fecha, ` - ${participacion.rol}`);
    detalles.append(
        crearElemento("h2", "card-title", `${participacion.origen} → ${participacion.destino}`),
        descripcion
    );
    viaje.append(
        detalles,
        crearElemento("span", claseEstado, participacion.completado ? "Completado" : "Próximo")
    );

    return viaje;
};

const mostrarEstadoVacioPerfil = (mensaje) => {
    const estado = crearElemento("li", "profile-trip profile-trip--empty card");
    estado.append(crearElemento("p", "", mensaje));
    listaViajesPerfil.replaceChildren(estado);
};

const asignarTextoPerfil = (id, texto) => {
    const elemento = document.getElementById(id);
    if (elemento) elemento.textContent = texto;
};

const mostrarFechaRegistroPerfil = (correo) => {
    const elemento = document.getElementById("profile-member-since");
    if (!elemento) return;

    const usuario = obtenerUsuarios().find((item) =>
        normalizarCorreoViaje(item?.correo) === correo
    );
    const registro = new Date(
        typeof usuario?.fechaRegistro === "string" ? usuario.fechaRegistro : NaN
    );

    if (Number.isNaN(registro.getTime())) {
        elemento.textContent = "No disponible";
        return;
    }

    elemento.textContent = String(registro.getFullYear());
    elemento.dateTime = registro.toISOString();
};

const mostrarActividadPerfil = () => {
    const identidad = obtenerIdentidadReserva();
    if (!identidad) {
        mostrarEstadoVacioPerfil("No pudimos identificar tu cuenta. Inicia sesión nuevamente.");
        return;
    }

    try {
        mostrarFechaRegistroPerfil(identidad.correo);

        const participaciones = obtenerParticipacionesDelUsuario(identidad.correo);
        const actividad = calcularActividadPerfil(participaciones);

        asignarTextoPerfil("profile-trips-count", String(actividad.viajesRealizados));
        asignarTextoPerfil(
            "profile-passengers-count",
            String(actividad.pasajerosTransportados)
        );

        if (participaciones.length === 0) {
            mostrarEstadoVacioPerfil("Aún no tienes viajes recientes.");
            return;
        }

        listaViajesPerfil.replaceChildren(
            ...participaciones
                .slice(0, cantidadViajesRecientesPerfil)
                .map(crearViajeRecientePerfil)
        );
    } catch (error) {
        console.error("No se pudo cargar la actividad del perfil.", error);
        mostrarEstadoVacioPerfil("No pudimos cargar tus viajes. Inténtalo nuevamente.");
    }
};

if (detalleViaje
    && botonReservarViaje
    && botonCancelarReserva
    && dialogoCancelarReserva
    && botonMantenerReserva
    && botonConfirmarCancelacion
    && botonCancelarViaje
    && dialogoCancelarViaje
    && botonMantenerViaje
    && botonConfirmarCancelacionViaje
    && dialogoExpulsionPasajero
    && botonMantenerPasajero
    && botonConfirmarExpulsion
) {
    botonReservarViaje.addEventListener("click", reservarAsiento);
    botonCancelarReserva.addEventListener("click", solicitarCancelacionReserva);
    botonMantenerReserva.addEventListener("click", () => dialogoCancelarReserva.close());
    botonConfirmarCancelacion.addEventListener("click", confirmarCancelacionReserva);
    botonCancelarViaje.addEventListener("click", solicitarCancelacionViaje);
    botonMantenerViaje.addEventListener("click", () => dialogoCancelarViaje.close());
    botonConfirmarCancelacionViaje.addEventListener("click", confirmarCancelacionViaje);
    botonMantenerPasajero.addEventListener("click", () => {
        correoPasajeroPendiente = null;
        dialogoExpulsionPasajero.close();
    });
    botonConfirmarExpulsion.addEventListener("click", confirmarExpulsionPasajero);
}

if (formularioPublicacion) {
    const sesion = leerDatos("rutau_sesion_actual", null);
    const conductor = document.querySelector("#trip-driver-name");
    if (sesion?.nombre) conductor.value = sesion.nombre;
    formularioPublicacion.addEventListener("submit", publicarViaje);
}

if (resultadosViajes && formularioFiltros) {
    inicializarBusqueda();
}

if (detalleViaje) {
    mostrarDetalleViaje();
}

if (listaViajesPerfil) {
    mostrarActividadPerfil();
}
