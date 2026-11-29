const urlApi = "https://api.groq.com/openai/v1/chat/completions";
const modelo = "qwen/qwen3.8-27b";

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
`;

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Método no permitido." }),
      {
        status: 405,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    const cuerpo = await req.json();
    const pregunta = cuerpo?.pregunta;
    const historial = cuerpo?.historial ?? [];
    const preguntaLimpiada =
      typeof pregunta === "string" ? pregunta.trim() : "";

    if (!preguntaLimpiada) {
      return new Response(
        JSON.stringify({ error: "Debes escribir una pregunta." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (preguntaLimpiada.length > 500) {
      return new Response(
        JSON.stringify({
          error: "La pregunta no puede superar los 500 caracteres.",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (!Array.isArray(historial) || historial.length > 10) {
      return new Response(
        JSON.stringify({ error: "El historial de conversación no es válido." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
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
        return new Response(
          JSON.stringify({ error: "El historial de conversación no es válido." }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      historialValidado.push({
        role: mensaje.role,
        content: contenido,
      });
    }

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      console.error("GROQ_API_KEY no está configurada.");

      return new Response(
        JSON.stringify({ error: "El asistente no está configurado." }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const respuesta = await fetch(urlApi, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelo,
        messages: [
          { role: "system", content: instrucciones },
          ...historialValidado,
          { role: "user", content: preguntaLimpiada },
        ],
        temperature: 0.7,
        max_tokens: 300,
      }),
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      console.error("Error de Groq:", datos);

      return new Response(
        JSON.stringify({
          error: "No se pudo consultar al asistente.",
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const texto =
      datos.choices?.[0]?.message?.content?.trim() ||
      "No se recibió respuesta del asistente.";

    return new Response(JSON.stringify({ texto }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error en el proxy de Groq:", error);

    return new Response(
      JSON.stringify({
        error: "No se pudo consultar al asistente.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};