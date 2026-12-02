(() => {
  if (!document.querySelector(".assistant-widget")) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <details class="assistant-widget">
          <summary class="assistant-launcher">
            <span class="assistant-launcher-open">Asistente RutaU</span>
            <span class="assistant-launcher-close">Cerrar asistente</span>
          </summary>
          <section class="assistant-panel" aria-labelledby="assistant-title">
            <header class="assistant-panel-header">
              <div>
                <h2 id="assistant-title">Asistente RutaU</h2>
                <p>Ayuda con viajes, publicaciones, reservas y seguridad</p>
              </div>
            </header>
            <div class="assistant-messages" role="log" aria-live="polite" aria-relevant="additions">
              <p class="assistant-message assistant-message--bot">
                ¡Hola! Soy el asistente virtual de RutaU. ¿En qué puedo ayudarte con tu viaje?
              </p>
            </div>
            <p class="assistant-connection-status" id="assistant-status" role="status">
              Puedes buscar o publicar viajes, gestionar reservas y consultar seguridad.
            </p>
            <form class="assistant-form">
              <label class="visually-hidden" for="assistant-question">
                Escribe tu pregunta
              </label>
              <textarea
                id="assistant-question"
                name="pregunta"
                rows="2"
                maxlength="500"
                required
                placeholder="Escribe tu pregunta..."
              ></textarea>
              <button
                type="button"
                id="assistant-voice"
                class="assistant-voice-btn"
                aria-label="Dictar pregunta por voz"
                aria-pressed="false"
                title="Dictar pregunta por voz"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="9" y="2" width="6" height="12" rx="3"></rect>
                  <path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"></path>
                </svg>
                <span class="assistant-voice-label">Hablar</span>
              </button>
              <button type="submit">Enviar</button>
            </form>
          </section>
        </details>
      `
    );
  }

  const widget = document.querySelector(".assistant-widget");

  if (!widget) return;

  const form = widget.querySelector(".assistant-form");
  const preguntaInput = widget.querySelector("#assistant-question");
  const mensajes = widget.querySelector(".assistant-messages");
  const estado = widget.querySelector(".assistant-connection-status");
  const botonEnviar = form?.querySelector('button[type="submit"]');
  const botonVoz = form?.querySelector("#assistant-voice");
  const etiquetaVoz = botonVoz?.querySelector(".assistant-voice-label");

  if (!form || !preguntaInput || !mensajes || !estado || !botonEnviar) return;

  const historial = [];
  let ultimosViajesEncontrados = [];
  let ultimasReservasActivas = [];
  let reservaPendiente = null;
  let cancelacionPendiente = null;
  let datosPublicacionPendientes = {};
  let publicacionPendiente = null;
  const SpeechRecognitionAPI =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  let vozDisponible = false;

  const mostrarEstado = (texto, esError = false) => {
    estado.textContent = texto;
    estado.classList.toggle("is-error", esError);
  };

  const actualizarBotonVoz = (escuchando) => {
    if (!botonVoz || !etiquetaVoz) return;

    const texto = escuchando ? "Detener" : "Hablar";
    const etiqueta = escuchando
      ? "Detener dictado por voz"
      : "Dictar pregunta por voz";

    etiquetaVoz.textContent = texto;
    botonVoz.setAttribute("aria-label", etiqueta);
    botonVoz.setAttribute("title", etiqueta);
    botonVoz.setAttribute("aria-pressed", String(escuchando));
  };

  if (botonVoz && etiquetaVoz) {
    if (!SpeechRecognitionAPI) {
      botonVoz.disabled = true;
      botonVoz.title = "El dictado por voz no es compatible con este navegador.";
      mostrarEstado(
        "El dictado por voz no es compatible con este navegador.",
        true
      );
    } else {
      const recognition = new SpeechRecognitionAPI();
      let escuchando = false;
      let inicioSolicitado = false;
      let detenerSolicitado = false;
      let errorVoz = false;
      let transcripcionRecibida = false;

      recognition.lang = "es-PE";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      vozDisponible = true;

      recognition.addEventListener("start", () => {
        escuchando = true;
        inicioSolicitado = false;
        detenerSolicitado = false;
        errorVoz = false;
        transcripcionRecibida = false;
        actualizarBotonVoz(true);
        mostrarEstado("Escuchando... habla ahora.");
      });

      recognition.addEventListener("result", (evento) => {
        const resultado = evento.results[evento.resultIndex];
        const transcripcion = resultado?.[0]?.transcript?.trim();

        if (!transcripcion) {
          errorVoz = true;
          mostrarEstado("No se reconoció voz. Inténtalo de nuevo.", true);
          return;
        }

        transcripcionRecibida = true;
        preguntaInput.value = transcripcion;
        form.requestSubmit();
      });

      recognition.addEventListener("error", (evento) => {
        inicioSolicitado = false;

        if (evento.error === "aborted" && detenerSolicitado) return;

        errorVoz = true;

        const mensajesError = {
          "not-allowed":
            "Permite el acceso al micrófono en la configuración del navegador.",
          "service-not-allowed":
            "El navegador no permite usar el reconocimiento de voz.",
          "no-speech": "No se detectó voz. Inténtalo de nuevo.",
          "audio-capture":
            "No se encontró un micrófono disponible. Comprueba el dispositivo.",
          network:
            "No se pudo conectar con el servicio de reconocimiento de voz.",
        };

        mostrarEstado(
          mensajesError[evento.error] ||
            "No se pudo usar el micrófono. Revisa los permisos del navegador.",
          true
        );
      });

      recognition.addEventListener("end", () => {
        escuchando = false;
        inicioSolicitado = false;
        actualizarBotonVoz(false);

        if (errorVoz || transcripcionRecibida) return;

        mostrarEstado(
          detenerSolicitado
            ? "Dictado detenido."
            : "No se detectó voz. Inténtalo de nuevo.",
          !detenerSolicitado
        );
      });

      botonVoz.addEventListener("click", () => {
        if (escuchando) {
          detenerSolicitado = true;
          recognition.stop();
          return;
        }

        if (inicioSolicitado) return;

        inicioSolicitado = true;
        detenerSolicitado = false;
        errorVoz = false;
        transcripcionRecibida = false;

        try {
          recognition.start();
        } catch (error) {
          inicioSolicitado = false;
          errorVoz = true;
          console.error("Error al iniciar el dictado por voz:", error);
          mostrarEstado(
            "No se pudo iniciar el dictado. Revisa los permisos del micrófono.",
            true
          );
        }
      });
    }
  }

  const agregarMensaje = (texto, tipo) => {
    const mensaje = document.createElement(tipo === "bot" ? "div" : "p");
    mensaje.className = `assistant-message assistant-message--${tipo}`;

    const agregarFormatoInline = (contenedor, contenido) => {
      const negrita = /\*\*(.+?)\*\*/g;
      let inicio = 0;
      let coincidencia;

      while ((coincidencia = negrita.exec(contenido)) !== null) {
        contenedor.append(
          document.createTextNode(contenido.slice(inicio, coincidencia.index))
        );

        const contenidoNegrita = document.createElement("strong");
        contenidoNegrita.textContent = coincidencia[1];
        contenedor.append(contenidoNegrita);
        inicio = negrita.lastIndex;
      }

      contenedor.append(document.createTextNode(contenido.slice(inicio)));
    };

    if (tipo !== "bot") {
      mensaje.textContent = texto;
    } else {
      let lista;
      let lineaAnteriorFueLista = false;

      texto.split(/\r?\n/).forEach((linea, indice) => {
        const elementoLista = linea.match(/^\s*[*+-]\s+(.+)$/);

        if (elementoLista) {
          if (!lista) {
            lista = document.createElement("ul");
            mensaje.append(lista);
          }

          const item = document.createElement("li");
          agregarFormatoInline(item, elementoLista[1]);
          lista.append(item);
          lineaAnteriorFueLista = true;
          return;
        }

        lista = null;

        if (indice > 0 && !lineaAnteriorFueLista) {
          mensaje.append(document.createElement("br"));
        }

        agregarFormatoInline(mensaje, linea);
        lineaAnteriorFueLista = false;
      });
    }

    mensajes.append(mensaje);
    mensajes.scrollTop = mensajes.scrollHeight;
    return mensaje;
  };

  const agregarResultadosViajes = (
    viajes,
    tituloTexto = `Encontré ${viajes.length} viaje${viajes.length === 1 ? "" : "s"} que coincide${viajes.length === 1 ? "" : "n"} con tus filtros:`
  ) => {
    const mensaje = document.createElement("div");
    mensaje.className = "assistant-message assistant-message--bot";

    const titulo = document.createElement("p");
    titulo.textContent = tituloTexto;
    mensaje.append(titulo);

    const formatearFecha = (fecha) => {
      if (!fecha) return "fecha no indicada";
      const valor = new Date(`${fecha}T00:00:00`);
      return Number.isNaN(valor.getTime())
        ? fecha
        : valor.toLocaleDateString("es-PE", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
    };

    const lista = document.createElement("ul");
    const paginaActual = window.location.pathname;
    const inicioPaginas = paginaActual.indexOf("/pages/");
    const rutaBase =
      inicioPaginas >= 0
        ? paginaActual.slice(0, inicioPaginas + 1)
        : paginaActual.slice(0, paginaActual.lastIndexOf("/") + 1);
    const urlDetalle = new URL(
      `${rutaBase}pages/viajes/detalles_viaje.html`,
      window.location.origin
    );

    viajes.forEach((viaje) => {
      const item = document.createElement("li");
      const enlace = document.createElement("a");
      const urlViaje = new URL(urlDetalle);
      urlViaje.searchParams.set("id", String(viaje.id));
      enlace.href = urlViaje.href;
      enlace.textContent = `${viaje.origin} → ${viaje.destination}`;

      const detalles = document.createElement("span");
      detalles.textContent = ` | ${formatearFecha(viaje.date)} | ${viaje.departureTime || "hora no indicada"} | ${viaje.seats} asiento${Number(viaje.seats) === 1 ? "" : "s"} disponible${Number(viaje.seats) === 1 ? "" : "s"} | S/ ${Number(viaje.price).toFixed(2)} por asiento`;

      item.append(enlace, detalles);
      lista.append(item);
    });

    mensaje.append(lista);
    mensajes.append(mensaje);
    mensajes.scrollTop = mensajes.scrollHeight;
  };

  const crearUrlBusquedaViajes = () => {
    const paginaActual = window.location.pathname;
    const inicioPaginas = paginaActual.indexOf("/pages/");
    const rutaBase =
      inicioPaginas >= 0
        ? paginaActual.slice(0, inicioPaginas + 1)
        : paginaActual.slice(0, paginaActual.lastIndexOf("/") + 1);
    return new URL(
      `${rutaBase}pages/viajes/buscar_viaje.html`,
      window.location.origin
    );
  };

  const agregarConfirmacionReserva = (
    viaje,
    nombrePasajero,
    datosActualizados = false
  ) => {
    const mensaje = document.createElement("div");
    mensaje.className = "assistant-message assistant-message--bot";

    const titulo = document.createElement("p");
    titulo.textContent = datosActualizados
      ? "Los datos del viaje cambiaron. Revisa la información actualizada y confirma:"
      : "Confirma que deseas reservar este viaje:";
    mensaje.append(titulo);

    const detallesViaje = [
      ["Ruta", `${viaje.origin} → ${viaje.destination}`],
      ["Fecha", viaje.date],
      ["Hora de salida", viaje.departureTime],
      ["Hora estimada de llegada", viaje.arrivalTime],
      ["Asientos disponibles", String(viaje.seats)],
      ["Precio por asiento", `S/ ${Number(viaje.price).toFixed(2)}`],
      ["Conductor", viaje.driverName],
      ["Universidad", viaje.university],
      ["Viajes realizados", String(viaje.driverTrips ?? "No indicado")],
      ["Calificación", String(viaje.driverRating ?? "No indicada")],
      ["Vehículo", viaje.vehicleModel],
      ["Color", viaje.vehicleColor],
      ["Placa", viaje.licensePlate],
      ["Reserva a nombre de", nombrePasajero],
    ];
    const lista = document.createElement("ul");

    detallesViaje.forEach(([etiqueta, valor]) => {
      const item = document.createElement("li");
      item.textContent = `${etiqueta}: ${valor || "No indicado"}`;
      lista.append(item);
    });

    const pregunta = document.createElement("p");
    pregunta.textContent =
      "Responde «Sí, confirmar» para reservar o «No» para cancelar.";
    mensaje.append(lista, pregunta);
    mensajes.append(mensaje);
    mensajes.scrollTop = mensajes.scrollHeight;
  };

  const agregarConfirmacionCancelacion = (
    viaje,
    nombrePasajero,
    datosActualizados = false
  ) => {
    const mensaje = document.createElement("div");
    mensaje.className = "assistant-message assistant-message--bot";

    const titulo = document.createElement("p");
    titulo.textContent = datosActualizados
      ? "Los datos del viaje cambiaron. Revisa la información actualizada antes de cancelar:"
      : "Confirma que deseas cancelar tu reserva para este viaje:";
    mensaje.append(titulo);

    const detallesViaje = [
      ["Ruta", `${viaje.origin} → ${viaje.destination}`],
      ["Fecha", viaje.date],
      ["Hora de salida", viaje.departureTime],
      ["Hora estimada de llegada", viaje.arrivalTime],
      ["Asientos disponibles", String(viaje.seats)],
      ["Precio por asiento", `S/ ${Number(viaje.price).toFixed(2)}`],
      ["Conductor", viaje.driverName],
      ["Universidad", viaje.university],
      ["Vehículo", viaje.vehicleModel],
      ["Color", viaje.vehicleColor],
      ["Placa", viaje.licensePlate],
      ["Reserva a nombre de", nombrePasajero],
    ];
    const lista = document.createElement("ul");

    detallesViaje.forEach(([etiqueta, valor]) => {
      const item = document.createElement("li");
      item.textContent = `${etiqueta}: ${valor || "No indicado"}`;
      lista.append(item);
    });

    const pregunta = document.createElement("p");
    pregunta.textContent =
      "Responde «Sí, confirmar» para cancelar y liberar el asiento, o «No» para mantener la reserva.";
    mensaje.append(lista, pregunta);
    mensajes.append(mensaje);
    mensajes.scrollTop = mensajes.scrollHeight;
  };

  const agregarConfirmacionPublicacion = (
    viaje,
    nombreConductor,
    datosActualizados = false
  ) => {
    const mensaje = document.createElement("div");
    mensaje.className = "assistant-message assistant-message--bot";

    const titulo = document.createElement("p");
    titulo.textContent = datosActualizados
      ? "Actualicé los datos del viaje. Revísalos antes de publicarlo:"
      : "Confirma que deseas publicar este viaje:";
    mensaje.append(titulo);

    const detallesViaje = [
      ["Ruta", `${viaje.origin} → ${viaje.destination}`],
      ["Fecha", viaje.date],
      ["Hora de salida", viaje.departureTime],
      ["Hora estimada de llegada", viaje.arrivalTime],
      ["Asientos disponibles", String(viaje.seats)],
      ["Precio por asiento", `S/ ${Number(viaje.price).toFixed(2)}`],
      ["Conductor", nombreConductor],
      ["Universidad", viaje.university],
      ["Vehículo", viaje.vehicleModel],
      ["Color", viaje.vehicleColor],
      ["Placa", viaje.licensePlate],
    ];
    const lista = document.createElement("ul");

    detallesViaje.forEach(([etiqueta, valor]) => {
      const item = document.createElement("li");
      item.textContent = `${etiqueta}: ${valor || "No indicado"}`;
      lista.append(item);
    });

    const pregunta = document.createElement("p");
    pregunta.textContent =
      "Responde «Sí, confirmar» para publicar o «No» para descartarlo.";
    mensaje.append(lista, pregunta);
    mensajes.append(mensaje);
    mensajes.scrollTop = mensajes.scrollHeight;
  };

  const describirErrorReserva = (codigo) => {
    const errores = {
      login_required: "Inicia sesión para poder reservar un viaje.",
      session_changed:
        "La cuenta cambió después de la confirmación. Vuelve a solicitar la reserva con la cuenta correcta.",
      not_found: "Ese viaje ya no está disponible en la lista de viajes.",
      own_trip: "No puedes reservar un asiento en un viaje que publicaste tú.",
      already_reserved: "Ya tienes una reserva activa para ese viaje.",
      no_seats: "Lo siento, ese viaje ya no tiene asientos disponibles.",
      invalid_confirmation:
        "No pude validar la confirmación. Vuelve a seleccionar el viaje.",
    };

    return errores[codigo] || "No se pudo preparar la reserva. Inténtalo de nuevo.";
  };

  const solicitarConfirmacionReserva = (tripId) => {
    reservaPendiente = null;
    cancelacionPendiente = null;
    publicacionPendiente = null;
    datosPublicacionPendientes = {};

    if (!ultimosViajesEncontrados.length) {
      return {
        texto:
          "Primero busca los viajes disponibles y luego dime cuál quieres reservar.",
      };
    }

    const candidato = tripId
      ? ultimosViajesEncontrados.find(
          (viaje) => String(viaje.id) === String(tripId)
        )
      : ultimosViajesEncontrados.length === 1
        ? ultimosViajesEncontrados[0]
        : null;

    if (!candidato) {
      return {
        texto:
          "Encontré varias opciones. Indícame la ruta y hora del viaje que quieres reservar para evitar confusiones.",
        viajes: ultimosViajesEncontrados,
      };
    }

    if (typeof window.RutaU?.prepararReservaViaje !== "function") {
      throw new Error(
        "La reserva de viajes no está disponible. Recarga la página y vuelve a intentarlo."
      );
    }

    const resultado = window.RutaU.prepararReservaViaje(candidato.id);
    if (!resultado.ok) {
      return { texto: describirErrorReserva(resultado.codigo) };
    }

    reservaPendiente = {
      id: candidato.id,
      viaje: resultado.viaje,
      nombrePasajero: resultado.nombrePasajero,
      correoPasajero: resultado.correoPasajero,
    };

    return {
      viaje: resultado.viaje,
      nombrePasajero: resultado.nombrePasajero,
    };
  };

  const describirErrorCancelacion = (codigo) => {
    const errores = {
      login_required: "Inicia sesión para cancelar una reserva.",
      session_changed:
        "La cuenta cambió después de la confirmación. Vuelve a solicitar la cancelación con la cuenta correcta.",
      not_found: "Ese viaje ya no está disponible en la lista de viajes.",
      no_active_reservation:
        "No tienes una reserva activa para ese viaje. Puede que ya se haya cancelado.",
      seat_limit:
        "No se pudo liberar el asiento porque el viaje ya alcanzó su capacidad. Actualiza la página e inténtalo nuevamente.",
      invalid_confirmation:
        "No pude validar la confirmación. Vuelve a seleccionar la reserva.",
    };

    return errores[codigo] || "No se pudo preparar la cancelación. Inténtalo de nuevo.";
  };

  const solicitarConfirmacionCancelacion = (tripId) => {
    cancelacionPendiente = null;
    reservaPendiente = null;
    publicacionPendiente = null;
    datosPublicacionPendientes = {};

    if (typeof window.RutaU?.listarReservasActivasUsuario !== "function") {
      throw new Error(
        "No se pudieron consultar tus reservas. Recarga la página y vuelve a intentarlo."
      );
    }

    ultimasReservasActivas = window.RutaU
      .listarReservasActivasUsuario()
      .slice(0, 20);

    if (!ultimasReservasActivas.length) {
      return {
        texto:
          "No encontré reservas activas en tu cuenta. Inicia sesión con la cuenta con la que reservaste el viaje e inténtalo nuevamente.",
      };
    }

    const candidato = tripId
      ? ultimasReservasActivas.find(
          (viaje) => String(viaje.id) === String(tripId)
        )
      : ultimasReservasActivas.length === 1
        ? ultimasReservasActivas[0]
        : null;

    if (!candidato) {
      return tripId
        ? {
            texto:
              "No pude identificar esa reserva entre tus reservas activas. Indica cuál de las opciones quieres cancelar.",
            viajes: ultimasReservasActivas,
          }
        : {
            texto:
              "Tienes varias reservas activas. Indica cuál deseas cancelar:",
            viajes: ultimasReservasActivas,
          };
    }

    if (typeof window.RutaU?.prepararCancelacionReservaViaje !== "function") {
      throw new Error(
        "La cancelación de reservas no está disponible. Recarga la página y vuelve a intentarlo."
      );
    }

    const resultado = window.RutaU.prepararCancelacionReservaViaje(candidato.id);
    if (!resultado.ok) {
      return { texto: describirErrorCancelacion(resultado.codigo) };
    }

    cancelacionPendiente = {
      id: candidato.id,
      viaje: resultado.viaje,
      nombrePasajero: resultado.nombrePasajero,
      correoPasajero: resultado.correoPasajero,
    };

    return {
      viaje: resultado.viaje,
      nombrePasajero: resultado.nombrePasajero,
    };
  };

  const camposPublicacion = [
    ["origin", "lugar de salida"],
    ["destination", "destino"],
    ["date", "fecha (AAAA-MM-DD)"],
    ["departureTime", "hora de salida (HH:mm)"],
    ["arrivalTime", "hora estimada de llegada (HH:mm)"],
    ["seats", "cantidad de asientos disponibles"],
    ["price", "precio por asiento en soles"],
    ["university", "universidad"],
    ["vehicleModel", "modelo del vehículo"],
    ["vehicleColor", "color del vehículo"],
    ["licensePlate", "placa del vehículo"],
  ];

  const solicitarConfirmacionPublicacion = (datos, iniciarNuevo = false) => {
    publicacionPendiente = null;
    reservaPendiente = null;
    cancelacionPendiente = null;
    if (iniciarNuevo) datosPublicacionPendientes = {};

    if (datos && typeof datos === "object" && !Array.isArray(datos)) {
      camposPublicacion.forEach(([campo]) => {
        const valor = datos[campo];
        if (
          (typeof valor === "string" && valor.trim())
          || (typeof valor === "number" && Number.isFinite(valor))
        ) {
          datosPublicacionPendientes[campo] =
            typeof valor === "string" ? valor.trim() : valor;
        }
      });
    }

    const camposFaltantes = camposPublicacion
      .filter(([campo]) => {
        const valor = datosPublicacionPendientes[campo];
        return valor === undefined || valor === null || String(valor).trim() === "";
      })
      .map(([, etiqueta]) => etiqueta);

    if (camposFaltantes.length) {
      const listaFaltante = camposFaltantes
        .map((campo) => `- ${campo}`)
        .join("\n");
      const texto =
        `Para preparar el viaje necesito estos datos:\n${listaFaltante}\nEl nombre del conductor se tomará de tu cuenta.`;
      return { texto, contenidoHistorial: texto };
    }

    if (typeof window.RutaU?.prepararPublicacionViaje !== "function") {
      throw new Error(
        "La publicación de viajes no está disponible. Recarga la página y vuelve a intentarlo."
      );
    }

    const resultado = window.RutaU.prepararPublicacionViaje(
      datosPublicacionPendientes
    );
    if (!resultado.ok) {
      const errores = {
        login_required:
          "Inicia sesión con tu cuenta antes de publicar un viaje.",
        missing_driver_name:
          "Completa tu nombre en el perfil antes de publicar un viaje.",
        invalid_date:
          "La fecha no es válida. Indícala con el formato AAAA-MM-DD.",
        invalid_time:
          "Una de las horas no es válida. Usa el formato de 24 horas HH:mm.",
        invalid_seats:
          "La cantidad de asientos debe ser un número entero mayor que cero.",
        invalid_price:
          "El precio por asiento debe ser un número mayor que cero.",
        invalid_data:
          "No pude validar los datos del viaje. Vuelve a indicarlos.",
      };
      const faltantes = resultado.camposFaltantes
        ?.map(
          (campo) =>
            camposPublicacion.find(([nombre]) => nombre === campo)?.[1] ||
            campo
        )
        .join(", ");

      return {
        texto: faltantes
          ? `Falta indicar: ${faltantes}.`
          : errores[resultado.codigo] ||
            "No se pudo validar el viaje. Revisa los datos e inténtalo nuevamente.",
      };
    }

    const viaje = {
      ...resultado.datos,
      driverName: resultado.nombreConductor,
    };
    datosPublicacionPendientes = { ...resultado.datos };
    publicacionPendiente = {
      datos: resultado.datos,
      viaje,
      nombreConductor: resultado.nombreConductor,
      correoConductor: resultado.correoConductor,
    };

    return {
      datos: resultado.datos,
      viaje,
      nombreConductor: resultado.nombreConductor,
    };
  };

  const esConfirmacionPositiva = (texto) => {
    const respuesta = texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[.!?]+$/, "");

    return /^(?:si(?:,?\s*(?:confirmo(?: la reserva)?|confirmar|reserva|reservar|reservalo|hazlo|por favor|de acuerdo))?|confirmo(?: la reserva)?|confirmar|de acuerdo|acepto|hazlo|reservalo|reservar)(?:[.!])?$/.test(
      respuesta
    );
  };

  const esConfirmacionNegativa = (texto) =>
    /^(no|cancelar|mejor no|no confirmo)(?:\b|[,!.])/iu.test(texto.trim());

  const responderBusquedaViajes = (filtros) => {
    const tieneFiltros = Object.entries(filtros).some(
      ([campo, valor]) =>
        (typeof valor === "string" && valor.trim()) ||
        (typeof valor === "number" &&
          (campo === "seats" ? valor > 0 : valor >= 0))
    );

    if (!tieneFiltros) {
      const preguntaFiltros =
        "¿Qué filtro quieres usar para buscar? Indica el lugar de salida, destino, fecha, hora, cantidad de asientos o rango de precio.";
      return {
        texto: preguntaFiltros,
        contenidoHistorial: preguntaFiltros,
      };
    }

    if (typeof window.RutaU?.buscarViajes !== "function") {
      throw new Error(
        "La búsqueda local no está disponible. Recarga la página y vuelve a intentarlo."
      );
    }

    const viajes = window.RutaU.buscarViajes(filtros);

    return {
      viajes,
      texto:
        "No encontré viajes que coincidan con esos filtros. Puedes probar con otro lugar, fecha, hora o rango de precio.",
      contenidoHistorial: `Búsqueda local de viajes con filtros ${JSON.stringify(
        filtros
      )}: ${viajes.length} resultado${viajes.length === 1 ? "" : "s"}.`,
    };
  };

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const pregunta = preguntaInput.value.trim();

    if (!pregunta) {
      mostrarEstado("Escribe una pregunta antes de enviar.", true);
      preguntaInput.focus();
      return;
    }

    const mensajeUsuario = agregarMensaje(pregunta, "user");
    preguntaInput.disabled = true;
    botonEnviar.disabled = true;
    if (botonVoz) botonVoz.disabled = true;
    mostrarEstado("Consultando al asistente…");

    try {
      const reservasActivas =
        typeof window.RutaU?.listarReservasActivasUsuario === "function"
          ? window.RutaU.listarReservasActivasUsuario().slice(0, 20)
          : [];
      ultimasReservasActivas = reservasActivas;

      if (publicacionPendiente && esConfirmacionPositiva(pregunta)) {
        if (typeof window.RutaU?.confirmarPublicacionViaje !== "function") {
          throw new Error(
            "La publicación de viajes no está disponible. Recarga la página y vuelve a intentarlo."
          );
        }

        const resultado = window.RutaU.confirmarPublicacionViaje(
          publicacionPendiente.datos,
          publicacionPendiente.correoConductor,
          publicacionPendiente.nombreConductor
        );
        let respuestaConfirmacion;

        if (resultado.ok) {
          publicacionPendiente = null;
          datosPublicacionPendientes = {};
          respuestaConfirmacion =
            `¡Viaje publicado a nombre de ${resultado.nombreConductor}! Abriré la búsqueda de viajes para que veas su tarjeta.`;
        } else {
          publicacionPendiente = null;
          const errores = {
            login_required:
              "Inicia sesión con tu cuenta antes de publicar un viaje.",
            missing_driver_name:
              "Completa tu nombre en el perfil antes de publicar un viaje.",
            session_changed:
              "La cuenta cambió después de la confirmación. Vuelve a solicitar la publicación con la cuenta correcta.",
            invalid_date:
              "La fecha dejó de ser válida. Vuelve a indicar el viaje con formato AAAA-MM-DD.",
            invalid_time:
              "Una de las horas no es válida. Usa el formato de 24 horas HH:mm.",
            invalid_seats:
              "La cantidad de asientos debe ser un número entero mayor que cero.",
            invalid_price:
              "El precio por asiento debe ser un número mayor que cero.",
          };
          respuestaConfirmacion =
            errores[resultado.codigo] ||
            "No se pudo publicar el viaje. Revisa los datos e inténtalo nuevamente.";
        }

        agregarMensaje(respuestaConfirmacion, "bot");
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion.slice(0, 500) }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado(
          resultado.ok
            ? "Viaje publicado. Abriendo la búsqueda..."
            : "Puedes hacer otra pregunta."
        );
        if (resultado.ok) {
          window.location.href = crearUrlBusquedaViajes().href;
        }
        return;
      }

      if (
        (publicacionPendiente || Object.keys(datosPublicacionPendientes).length)
        && esConfirmacionNegativa(pregunta)
      ) {
        publicacionPendiente = null;
        datosPublicacionPendientes = {};
        const respuestaConfirmacion =
          "De acuerdo, no publicaré el viaje.";
        agregarMensaje(respuestaConfirmacion, "bot");
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado("Puedes hacer otra pregunta.");
        return;
      }

      if (cancelacionPendiente && esConfirmacionPositiva(pregunta)) {
        const cancelacion = cancelacionPendiente;
        if (
          typeof window.RutaU?.confirmarCancelacionReservaViaje !== "function"
        ) {
          throw new Error(
            "La cancelación de reservas no está disponible. Recarga la página y vuelve a intentarlo."
          );
        }

        const resultado = window.RutaU.confirmarCancelacionReservaViaje(
          cancelacion.id,
          cancelacion.viaje,
          cancelacion.correoPasajero,
          cancelacion.nombrePasajero
        );
        let respuestaConfirmacion;

        if (resultado.ok) {
          cancelacionPendiente = null;
          respuestaConfirmacion = `Cancelé tu reserva para ${resultado.viaje.origin} → ${resultado.viaje.destination}. Se liberó el asiento y ahora quedan ${resultado.viaje.seats} asiento${resultado.viaje.seats === 1 ? "" : "s"} disponible${resultado.viaje.seats === 1 ? "" : "s"}.`;
        } else if (resultado.codigo === "trip_changed" && resultado.viaje) {
          cancelacionPendiente = {
            id: cancelacion.id,
            viaje: resultado.viaje,
            nombrePasajero: cancelacion.nombrePasajero,
            correoPasajero: cancelacion.correoPasajero,
          };
          agregarConfirmacionCancelacion(
            resultado.viaje,
            cancelacion.nombrePasajero,
            true
          );
          respuestaConfirmacion =
            "Los datos del viaje cambiaron desde que pedí tu confirmación. Revisa los datos actualizados y vuelve a confirmar la cancelación.";
        } else {
          cancelacionPendiente = null;
          respuestaConfirmacion = describirErrorCancelacion(resultado.codigo);
        }

        if (resultado.codigo !== "trip_changed") {
          agregarMensaje(respuestaConfirmacion, "bot");
        }
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion.slice(0, 500) }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado("Puedes hacer otra pregunta.");
        return;
      }

      if (cancelacionPendiente && esConfirmacionNegativa(pregunta)) {
        cancelacionPendiente = null;
        const respuestaConfirmacion =
          "De acuerdo, mantuve activa la reserva. Puedes pedir cancelar otra cuando quieras.";
        agregarMensaje(respuestaConfirmacion, "bot");
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado("Puedes hacer otra pregunta.");
        return;
      }

      if (reservaPendiente && esConfirmacionPositiva(pregunta)) {
        const reserva = reservaPendiente;
        if (typeof window.RutaU?.confirmarReservaViaje !== "function") {
          throw new Error(
            "La reserva de viajes no está disponible. Recarga la página y vuelve a intentarlo."
          );
        }

        const resultado = window.RutaU.confirmarReservaViaje(
          reserva.id,
          reserva.viaje,
          reserva.correoPasajero,
          reserva.nombrePasajero
        );
        let respuestaConfirmacion;

        if (resultado.ok) {
          reservaPendiente = null;
          respuestaConfirmacion = `¡Reserva confirmada! Se reservó un asiento en ${resultado.viaje.origin} → ${resultado.viaje.destination} a nombre de ${resultado.nombrePasajero}. Quedan ${resultado.viaje.seats} asiento${resultado.viaje.seats === 1 ? "" : "s"} disponible${resultado.viaje.seats === 1 ? "" : "s"}.`;
        } else if (resultado.codigo === "trip_changed" && resultado.viaje) {
          reservaPendiente = {
            id: reserva.id,
            viaje: resultado.viaje,
            nombrePasajero: reserva.nombrePasajero,
            correoPasajero: reserva.correoPasajero,
          };
          agregarConfirmacionReserva(
            resultado.viaje,
            reserva.nombrePasajero,
            true
          );
          respuestaConfirmacion =
            "Los datos del viaje cambiaron desde que pedí tu confirmación. Revisa los datos actualizados y vuelve a confirmar.";
        } else {
          reservaPendiente = null;
          respuestaConfirmacion = describirErrorReserva(resultado.codigo);
        }

        if (resultado.codigo !== "trip_changed") {
          agregarMensaje(respuestaConfirmacion, "bot");
        }
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion.slice(0, 500) }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado("Puedes hacer otra pregunta.");
        return;
      }

      if (reservaPendiente && esConfirmacionNegativa(pregunta)) {
        reservaPendiente = null;
        const respuestaConfirmacion =
          "De acuerdo, no reservé el viaje. Puedes buscar otro cuando quieras.";
        agregarMensaje(respuestaConfirmacion, "bot");
        historial.push(
          { role: "user", content: pregunta },
          { role: "assistant", content: respuestaConfirmacion }
        );
        if (historial.length > 10) {
          historial.splice(0, historial.length - 10);
        }
        preguntaInput.value = "";
        mostrarEstado("Puedes hacer otra pregunta.");
        return;
      }

      const respuesta = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pregunta,
          historial,
          viajesEncontrados: ultimosViajesEncontrados.slice(0, 20).map(
            (viaje) => ({
              id: viaje.id,
              origin: viaje.origin,
              destination: viaje.destination,
              date: viaje.date,
              departureTime: viaje.departureTime,
              arrivalTime: viaje.arrivalTime,
              seats: viaje.seats,
              price: viaje.price,
            })
          ),
          reservasActivas: reservasActivas.map((viaje) => ({
            id: viaje.id,
            origin: viaje.origin,
            destination: viaje.destination,
            date: viaje.date,
            departureTime: viaje.departureTime,
            arrivalTime: viaje.arrivalTime,
            seats: viaje.seats,
            price: viaje.price,
          })),
        }),
      });

      let datos;

      try {
        datos = await respuesta.json();
      } catch {
        throw new Error(
          respuesta.status === 404
            ? "No se encontró la función del chat. Confirma que abriste el sitio desde la URL de netlify dev y que la función está en ejecución."
            : `El servidor del asistente devolvió una respuesta inválida (HTTP ${respuesta.status}). Revisa la terminal de Netlify CLI.`
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          respuesta.status === 404
            ? "No se encontró la función del chat. Confirma que abriste el sitio desde la URL de netlify dev y que la función está en ejecución."
            : typeof datos.error === "string"
            ? datos.error
            : `El servidor del asistente respondió con HTTP ${respuesta.status}. Revisa la terminal de Netlify CLI.`
        );
      }

      let textoRespuesta;
      let contenidoHistorial;
      let viajesEncontrados;
      let opcionesReserva;
      let confirmacionReserva;
      let opcionesCancelacion;
      let confirmacionCancelacion;
      let confirmacionPublicacion;

      if (datos.accion === "buscar_viajes") {
        const respuestaBusqueda = responderBusquedaViajes(datos.filtros || {});
        textoRespuesta = respuestaBusqueda.texto;
        contenidoHistorial = respuestaBusqueda.contenidoHistorial;
        viajesEncontrados = respuestaBusqueda.viajes;
        ultimosViajesEncontrados = viajesEncontrados || [];
        reservaPendiente = null;
        cancelacionPendiente = null;
        publicacionPendiente = null;
        datosPublicacionPendientes = {};
      } else if (datos.accion === "preparar_reserva") {
        const resultadoReserva = solicitarConfirmacionReserva(datos.tripId);
        textoRespuesta =
          resultadoReserva.texto ||
          "Revisa los datos del viaje antes de confirmar la reserva.";
        contenidoHistorial =
          resultadoReserva.contenidoHistorial ||
          textoRespuesta.slice(0, 500);
        opcionesReserva = resultadoReserva.viajes;
        confirmacionReserva = resultadoReserva.viaje
          ? resultadoReserva
          : null;
      } else if (datos.accion === "preparar_cancelacion") {
        const resultadoCancelacion = solicitarConfirmacionCancelacion(
          datos.tripId
        );
        textoRespuesta =
          resultadoCancelacion.texto ||
          "Revisa los datos del viaje antes de confirmar la cancelación.";
        contenidoHistorial =
          resultadoCancelacion.contenidoHistorial ||
          textoRespuesta.slice(0, 500);
        opcionesCancelacion = resultadoCancelacion.viajes;
        confirmacionCancelacion = resultadoCancelacion.viaje
          ? resultadoCancelacion
          : null;
      } else if (datos.accion === "preparar_publicacion") {
        const resultadoPublicacion = solicitarConfirmacionPublicacion(
          datos.datos,
          datos.iniciarNuevo === true
        );
        textoRespuesta =
          resultadoPublicacion.texto ||
          "Revisa los datos antes de confirmar la publicación.";
        contenidoHistorial =
          resultadoPublicacion.contenidoHistorial ||
          textoRespuesta.slice(0, 500);
        confirmacionPublicacion = resultadoPublicacion.viaje
          ? resultadoPublicacion
          : null;
      } else if (typeof datos.texto === "string" && datos.texto.trim()) {
        textoRespuesta = datos.texto.trim();
        contenidoHistorial = textoRespuesta.slice(0, 500);
      } else {
        throw new Error("No se recibió una respuesta válida del asistente.");
      }

      if (viajesEncontrados?.length) {
        agregarResultadosViajes(viajesEncontrados);
      } else if (confirmacionReserva) {
        agregarConfirmacionReserva(
          confirmacionReserva.viaje,
          confirmacionReserva.nombrePasajero
        );
      } else if (confirmacionCancelacion) {
        agregarConfirmacionCancelacion(
          confirmacionCancelacion.viaje,
          confirmacionCancelacion.nombrePasajero
        );
      } else if (confirmacionPublicacion) {
        agregarConfirmacionPublicacion(
          confirmacionPublicacion.viaje,
          confirmacionPublicacion.nombreConductor
        );
      } else if (opcionesReserva?.length) {
        agregarMensaje(textoRespuesta, "bot");
        agregarResultadosViajes(opcionesReserva);
      } else if (opcionesCancelacion?.length) {
        agregarMensaje(textoRespuesta, "bot");
        agregarResultadosViajes(
          opcionesCancelacion,
          "Estas son tus reservas activas:"
        );
      } else {
        agregarMensaje(textoRespuesta, "bot");
      }
      historial.push(
        { role: "user", content: pregunta },
        { role: "assistant", content: contenidoHistorial.slice(0, 500) }
      );

      if (historial.length > 10) {
        historial.splice(0, historial.length - 10);
      }

      preguntaInput.value = "";
      mostrarEstado("Puedes hacer otra pregunta.");
    } catch (error) {
      mensajeUsuario.remove();
      console.error("Error al consultar al asistente:", error);
      mostrarEstado(
        error instanceof TypeError
          ? "No se pudo conectar con el servidor del chat. Confirma que netlify dev siga ejecutándose y abre la URL que muestra en la terminal."
          : error instanceof Error
            ? error.message
            : "No se pudo consultar al asistente.",
        true
      );
    } finally {
      preguntaInput.disabled = false;
      botonEnviar.disabled = false;
      if (botonVoz) botonVoz.disabled = !vozDisponible;
      preguntaInput.focus();
    }
  });
})();
