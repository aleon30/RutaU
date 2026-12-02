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
`;

const herramientas = [
  {
    functionDeclarations: [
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
          parts: [{ text: instrucciones }],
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