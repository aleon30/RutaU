(() => {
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
      const respuesta = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pregunta, historial }),
      });

      let datos;

      try {
        datos = await respuesta.json();
      } catch {
        throw new Error("El asistente devolvió una respuesta inválida.");
      }

      if (!respuesta.ok) {
        throw new Error(
          typeof datos.error === "string"
            ? datos.error
            : "No se pudo consultar al asistente."
        );
      }

      if (typeof datos.texto !== "string" || !datos.texto.trim()) {
        throw new Error("No se recibió una respuesta válida del asistente.");
      }

      const textoRespuesta = datos.texto.trim();
      agregarMensaje(textoRespuesta, "bot");
      historial.push(
        { role: "user", content: pregunta },
        { role: "assistant", content: textoRespuesta }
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
          ? "No se pudo conectar con el asistente. Revisa tu conexión e inténtalo otra vez."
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
