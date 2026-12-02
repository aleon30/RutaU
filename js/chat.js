const modelo = "gemini-3.5-flash-lite";
const urlApi = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;

const instrucciones = `
Eres el asistente virtual de RutaU, una plataforma peruana de
carpooling universitario. Ayudas a estudiantes con:

- Registro e inicio de sesión.
- Búsqueda y publicación de viajes.
- Reservas y cancelaciones.
- Perfil y notificaciones.
- Seguridad y recomendaciones generales.

Responde siempre en español claro y brevemente.
No inventes viajes, datos personales, pagos ni estados.
No solicites contraseñas, tarjetas, documentos o claves privadas.
Si corresponde, indica dónde realizar la acción dentro de RutaU.
Si no puedes resolver la consulta, recomienda acudir al Centro de Ayuda.

Cuando el usuario pregunte por viajes disponibles, opciones para viajar o
solicite buscar un viaje, usa la herramienta buscar_viajes. Extrae solo filtros
que el usuario haya indicado explícitamente o que estén claros por el contexto
reciente. Devuelve los filtros en los campos origin, destination, date
(YYYY-MM-DD), time (HH:mm), seats, minPrice y maxPrice. Si no indicó ningún
filtro, invoca la herramienta con filtros vacíos; la aplicación le pedirá que
especifique al menos uno. Nunca inventes resultados: los viajes se consultan
localmente después de recibir los filtros.

Cuando el usuario quiera reservar un viaje, usa la herramienta solicitar_reserva.
Elige únicamente un tripId de la lista de viajes encontrados recientemente
incluida en el contexto. Si hay más de una opción y el usuario no distingue una,
invoca la herramienta sin tripId para que la aplicación le pida elegir. Nunca
confirmes ni completes la reserva por tu cuenta; la aplicación solicitará una
confirmación explícita antes de reservar.

Cuando el usuario quiera cancelar una reserva, usa la herramienta
solicitar_cancelacion. Elige únicamente un tripId de la lista de reservas
activas del usuario incluida en el contexto. Si hay más de una reserva y no
identifica cuál desea cancelar, invoca la herramienta sin tripId para que la
aplicación le pida elegir. Nunca canceles la reserva por tu cuenta; la
aplicación solicitará una confirmación explícita antes de modificarla.

Cuando el usuario quiera publicar un viaje, usa la herramienta
solicitar_publicacion. Extrae solo los datos que haya proporcionado
explícitamente: origin, destination, date (YYYY-MM-DD), departureTime y
arrivalTime (HH:mm), seats, price (en soles), university, vehicleModel,
vehicleColor y licensePlate. No inventes datos y no pidas driverName: la
aplicación usará el nombre de la cuenta iniciada. Si faltan datos, devuelve
solo los campos conocidos para que la aplicación pida los demás. Cuando estén
completos, la aplicación mostrará todos los datos y pedirá confirmación antes
de publicar. Si el usuario está respondiendo a los datos faltantes, no reinicies
el borrador. Si explícitamente empieza una publicación distinta, indica
iniciarNuevo=true para descartar el borrador anterior.
`;

const herramientas = [
  {
    functionDeclarations: [
      {
        name: "solicitar_reserva",
        description:
          "Seleccionar un viaje de los resultados recientes para iniciar una reserva con confirmación del usuario.",
        parameters: {
          type: "OBJECT",
          properties: {
            tripId: {
              type: "STRING",
              description: "ID exacto de un viaje de los resultados recientes",
            },
          },
        },
      },
      {
        name: "solicitar_cancelacion",
        description:
          "Seleccionar una reserva activa del usuario para iniciar su cancelación con confirmación.",
        parameters: {
          type: "OBJECT",
          properties: {
            tripId: {
              type: "STRING",
              description: "ID exacto de una reserva activa del usuario",
            },
          },
        },
      },
      {
        name: "solicitar_publicacion",
        description:
          "Proporcionar los datos conocidos de un viaje para validarlos y solicitar confirmación antes de publicarlo.",
        parameters: {
          type: "OBJECT",
          properties: {
            origin: { type: "STRING", description: "Lugar de salida" },
            destination: { type: "STRING", description: "Destino" },
            date: { type: "STRING", description: "Fecha YYYY-MM-DD" },
            departureTime: {
              type: "STRING",
              description: "Hora de salida HH:mm",
            },
            arrivalTime: {
              type: "STRING",
              description: "Hora estimada de llegada HH:mm",
            },
            seats: {
              type: "INTEGER",
              description: "Cantidad de asientos disponibles",
            },
            price: {
              type: "NUMBER",
              description: "Precio por asiento en soles",
            },
            university: {
              type: "STRING",
              description: "Universidad del conductor",
            },
            vehicleModel: {
              type: "STRING",
              description: "Modelo del vehículo",
            },
            vehicleColor: {
              type: "STRING",
              description: "Color del vehículo",
            },
            licensePlate: {
              type: "STRING",
              description: "Placa del vehículo",
            },
            iniciarNuevo: {
              type: "BOOLEAN",
              description:
                "Verdadero solo cuando el usuario empieza explícitamente una publicación distinta a un borrador incompleto.",
            },
          },
        },
      },
      {
        name: "buscar_viajes",
        description:
          "Buscar viajes en la lista local de RutaU usando los filtros proporcionados por el usuario.",
        parameters: {
          type: "OBJECT",
          properties: {
            origin: { type: "STRING", description: "Lugar de salida" },
            destination: { type: "STRING", description: "Destino" },
            date: { type: "STRING", description: "Fecha en formato YYYY-MM-DD" },
            time: { type: "STRING", description: "Hora de salida en formato HH:mm" },
            seats: { type: "INTEGER", description: "Cantidad mínima de asientos" },
            minPrice: { type: "NUMBER", description: "Precio mínimo por asiento" },
            maxPrice: { type: "NUMBER", description: "Precio máximo por asiento" },
          },
        },
      },
    ],
  },
];

const responderJson = (datos, estado = 200) =>
  new Response(JSON.stringify(datos), {
    status: estado,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const explicarErrorGemini = (estado, error) => {
  const detalle =
    typeof error?.message === "string" ? error.message.trim().slice(0, 300) : "";

  if (estado === 401) {
    return "Gemini rechazó la clave (HTTP 401). Verifica GEMINI_API_KEY en .env y reinicia Netlify CLI.";
  }

  if (estado === 403) {
    return "La clave de Gemini no tiene permiso para usar este modelo (HTTP 403). Revisa las restricciones de la clave y el acceso a Gemini API.";
  }

  if (estado === 429) {
    return "Gemini alcanzó un límite de solicitudes o de cuota (HTTP 429). Revisa los límites y la cuota de Gemini API para tu proyecto.";
  }

  if (estado >= 500) {
    return `Gemini tiene un problema temporal (HTTP ${estado}). Inténtalo de nuevo más tarde.`;
  }

  return detalle
    ? `Gemini rechazó la solicitud (HTTP ${estado}): ${detalle}`
    : `Gemini rechazó la solicitud (HTTP ${estado}) y no envió más detalles.`;
};

export default async (req) => {
  if (req.method !== "POST") {
    return responderJson({ error: "Método no permitido." }, 405);
  }

  let cuerpo;
  try {
    cuerpo = await req.json();
  } catch {
    return responderJson(
      { error: "La solicitud del chat no contiene JSON válido." },
      400
    );
  }

  const pregunta = cuerpo?.pregunta;
  const historial = cuerpo?.historial ?? [];
  const preguntaLimpiada =
    typeof pregunta === "string" ? pregunta.trim() : "";

  if (!preguntaLimpiada) {
    return responderJson({ error: "Debes escribir una pregunta." }, 400);
  }

  if (preguntaLimpiada.length > 500) {
    return responderJson(
      { error: "La pregunta no puede superar los 500 caracteres." },
      400
    );
  }

  if (!Array.isArray(historial) || historial.length > 10) {
    return responderJson(
      { error: "El historial excede el límite de 10 mensajes o no es válido." },
      400
    );
  }

  const historialValidado = [];

  for (const mensaje of historial) {
    const contenido =
      typeof mensaje?.content === "string" ? mensaje.content.trim() : "";

    if (
      !["user", "assistant"].includes(mensaje?.role) ||
      !contenido ||
      contenido.length > 500
    ) {
      return responderJson(
        { error: "Un mensaje del historial no es válido." },
        400
      );
    }

    historialValidado.push({
      role: mensaje.role,
      content: contenido,
    });
  }

  const viajesEncontrados = Array.isArray(cuerpo?.viajesEncontrados)
    ? cuerpo.viajesEncontrados
        .slice(0, 20)
        .filter(
          (viaje) =>
            viaje &&
            ["string", "number"].includes(typeof viaje.id) &&
            typeof viaje.origin === "string" &&
            typeof viaje.destination === "string"
        )
        .map((viaje) => ({
          id: String(viaje.id).slice(0, 100),
          origin: viaje.origin.slice(0, 100),
          destination: viaje.destination.slice(0, 100),
          date: typeof viaje.date === "string" ? viaje.date.slice(0, 20) : "",
          departureTime:
            typeof viaje.departureTime === "string"
              ? viaje.departureTime.slice(0, 10)
              : "",
          arrivalTime:
            typeof viaje.arrivalTime === "string"
              ? viaje.arrivalTime.slice(0, 10)
              : "",
          seats: Number.isFinite(Number(viaje.seats))
            ? Number(viaje.seats)
            : null,
          price: Number.isFinite(Number(viaje.price))
            ? Number(viaje.price)
            : null,
        }))
    : [];

  const reservasActivas = Array.isArray(cuerpo?.reservasActivas)
    ? cuerpo.reservasActivas
        .slice(0, 20)
        .filter(
          (viaje) =>
            viaje &&
            ["string", "number"].includes(typeof viaje.id) &&
            typeof viaje.origin === "string" &&
            typeof viaje.destination === "string"
        )
        .map((viaje) => ({
          id: String(viaje.id).slice(0, 100),
          origin: viaje.origin.slice(0, 100),
          destination: viaje.destination.slice(0, 100),
          date: typeof viaje.date === "string" ? viaje.date.slice(0, 20) : "",
          departureTime:
            typeof viaje.departureTime === "string"
              ? viaje.departureTime.slice(0, 10)
              : "",
          arrivalTime:
            typeof viaje.arrivalTime === "string"
              ? viaje.arrivalTime.slice(0, 10)
              : "",
          seats: Number.isFinite(Number(viaje.seats))
            ? Number(viaje.seats)
            : null,
          price: Number.isFinite(Number(viaje.price))
            ? Number(viaje.price)
            : null,
        }))
    : [];

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("Falta GEMINI_API_KEY en el entorno de Netlify.");
    return responderJson(
      {
        error:
          "Falta GEMINI_API_KEY en el entorno. Agrégala al archivo .env y reinicia Netlify CLI.",
      },
      500
    );
  }

  let respuesta;
  try {
    respuesta = await fetch(urlApi, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `${instrucciones}\n\nViajes encontrados recientemente (datos solo para identificar la opción solicitada): ${JSON.stringify(viajesEncontrados)}\n\nReservas activas del usuario (datos solo para identificar la opción solicitada): ${JSON.stringify(reservasActivas)}`,
            },
          ],
        },
        tools: herramientas,
        contents: [
          ...historialValidado.map((mensaje) => ({
            role: mensaje.role === "assistant" ? "model" : "user",
            parts: [{ text: mensaje.content }],
          })),
          {
            role: "user",
            parts: [{ text: preguntaLimpiada }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 300,
        },
      }),
    });
  } catch (error) {
    console.error(
      "No se pudo conectar con la API de Gemini:",
      error instanceof Error ? error.message : "Error de conexión desconocido"
    );
    return responderJson(
      {
        error:
          "Netlify no pudo conectarse con Gemini. Revisa la conexión a internet e inténtalo de nuevo.",
      },
      502
    );
  }

  let datos;
  try {
    datos = await respuesta.json();
  } catch {
    console.error(`Gemini devolvió una respuesta no JSON (HTTP ${respuesta.status}).`);
    return responderJson(
      {
        error: `Gemini devolvió una respuesta ilegible (HTTP ${respuesta.status}).`,
      },
      502
    );
  }

  if (!respuesta.ok) {
    const error = datos?.error;
    console.error(
      `Error de Gemini HTTP ${respuesta.status}:`,
      error?.code || error?.type || "sin código",
      typeof error?.message === "string" ? error.message : "sin detalles"
    );
    return responderJson(
      { error: explicarErrorGemini(respuesta.status, error) },
      502
    );
  }

  const candidato = datos?.candidates?.[0];
  const llamadaPublicacion = candidato?.content?.parts?.find(
    (parte) => parte?.functionCall?.name === "solicitar_publicacion"
  )?.functionCall;

  if (llamadaPublicacion) {
    const argumentos =
      llamadaPublicacion.args
      && typeof llamadaPublicacion.args === "object"
      && !Array.isArray(llamadaPublicacion.args)
        ? llamadaPublicacion.args
        : {};
    const datosPublicacion = {};
    const camposTexto = [
      ["origin", 100],
      ["destination", 100],
      ["date", 20],
      ["departureTime", 10],
      ["arrivalTime", 10],
      ["university", 100],
      ["vehicleModel", 100],
      ["vehicleColor", 100],
      ["licensePlate", 30],
    ];

    camposTexto.forEach(([campo, maximo]) => {
      if (
        typeof argumentos[campo] === "string"
        && argumentos[campo].trim()
      ) {
        datosPublicacion[campo] = argumentos[campo].trim().slice(0, maximo);
      }
    });

    ["seats", "price"].forEach((campo) => {
      const valor = argumentos[campo];
      if (
        (typeof valor === "number" && Number.isFinite(valor))
        || (typeof valor === "string" && valor.trim())
      ) {
        datosPublicacion[campo] =
          typeof valor === "string" ? valor.trim().slice(0, 30) : valor;
      }
    });

    return responderJson({
      accion: "preparar_publicacion",
      datos: datosPublicacion,
      iniciarNuevo: argumentos.iniciarNuevo === true,
    });
  }

  const llamadaCancelacion = candidato?.content?.parts?.find(
    (parte) => parte?.functionCall?.name === "solicitar_cancelacion"
  )?.functionCall;

  if (llamadaCancelacion) {
    const tripId =
      typeof llamadaCancelacion.args?.tripId === "string" ||
      typeof llamadaCancelacion.args?.tripId === "number"
        ? String(llamadaCancelacion.args.tripId).slice(0, 100)
        : "";
    return responderJson({ accion: "preparar_cancelacion", tripId });
  }

  const llamadaReserva = candidato?.content?.parts?.find(
    (parte) => parte?.functionCall?.name === "solicitar_reserva"
  )?.functionCall;

  if (llamadaReserva) {
    const tripId =
      typeof llamadaReserva.args?.tripId === "string" ||
      typeof llamadaReserva.args?.tripId === "number"
        ? String(llamadaReserva.args.tripId).slice(0, 100)
        : "";
    return responderJson({ accion: "preparar_reserva", tripId });
  }

  const llamadaHerramienta = candidato?.content?.parts?.find(
    (parte) => parte?.functionCall?.name === "buscar_viajes"
  )?.functionCall;

  if (llamadaHerramienta) {
    const argumentos =
      llamadaHerramienta.args && typeof llamadaHerramienta.args === "object"
        ? llamadaHerramienta.args
        : {};
    const filtros = {
      origin:
        typeof argumentos.origin === "string"
          ? argumentos.origin.trim().slice(0, 100)
          : "",
      destination:
        typeof argumentos.destination === "string"
          ? argumentos.destination.trim().slice(0, 100)
          : "",
      date:
        typeof argumentos.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(argumentos.date)
          ? argumentos.date
          : "",
      time:
        typeof argumentos.time === "string" &&
        /^\d{2}:\d{2}$/.test(argumentos.time)
          ? argumentos.time
          : "",
      seats:
        Number.isSafeInteger(argumentos.seats) && argumentos.seats > 0
          ? argumentos.seats
          : null,
      minPrice:
        typeof argumentos.minPrice === "number" &&
        Number.isFinite(argumentos.minPrice) &&
        argumentos.minPrice >= 0
          ? argumentos.minPrice
          : null,
      maxPrice:
        typeof argumentos.maxPrice === "number" &&
        Number.isFinite(argumentos.maxPrice) &&
        argumentos.maxPrice >= 0
          ? argumentos.maxPrice
          : null,
    };

    return responderJson({ accion: "buscar_viajes", filtros });
  }

  const partes = candidato?.content?.parts;
  const texto = Array.isArray(partes)
    ? partes
        .map((parte) => (typeof parte?.text === "string" ? parte.text : ""))
        .join("")
        .trim()
    : "";

  if (!texto) {
    const motivo =
      datos?.promptFeedback?.blockReason || candidato?.finishReason || "";
    console.error(
      "Gemini no devolvió texto.",
      motivo || "Respuesta vacía o con formato inesperado."
    );
    return responderJson(
      {
        error:
          motivo === "SAFETY"
            ? "Gemini bloqueó la respuesta por sus filtros de seguridad. Reformula la pregunta."
            : motivo
              ? `Gemini no generó una respuesta (motivo: ${motivo}). Reformula la pregunta e inténtalo de nuevo.`
              : "Gemini respondió, pero no devolvió texto. Inténtalo de nuevo.",
      },
      502
    );
  }

  return responderJson({ texto });
};