function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, {
      error: "Method not allowed"
    });
  }

  try {
    const {
      audio,
      mimeType = "audio/webm",
      language = "auto"
    } = req.body || {};

    if (!audio || typeof audio !== "string") {
      return json(res, 400, {
        error: "Missing audio recording."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return json(res, 500, {
        error:
          "NEXUS voice is not configured. Add GEMINI_API_KEY in Vercel Environment Variables."
      });
    }

    /*
     * Accept:
     * 1. data:audio/webm;base64,AAAA...
     * 2. raw base64
     */

    let base64Audio = audio;
    let detectedMimeType = mimeType;

    const dataUrlMatch = audio.match(
      /^data:([^;]+);base64,(.+)$/s
    );

    if (dataUrlMatch) {
      detectedMimeType = dataUrlMatch[1] || mimeType;
      base64Audio = dataUrlMatch[2];
    }

    if (!base64Audio) {
      return json(res, 400, {
        error: "The audio recording is empty."
      });
    }

    /*
     * NEXUS SMART VOICE
     *
     * Gemini automatically understands the spoken language.
     * When a language is explicitly supplied, give Gemini a hint.
     */

    const languageHint =
      language &&
      language !== "auto" &&
      language !== "automatic"
        ? The spoken language is probably ${language}.
        : "Automatically detect the spoken language.";

    const prompt = `
You are NEXUS, a private personal life assistant.

Transcribe the user's speech accurately.

${languageHint}

SMART TRANSCRIPTION RULES:
- Keep the user's meaning exactly the same.
- Remove obvious filler words such as "um", "uh", "like", and unnecessary hesitation.
- Remove accidental repeated words and stuttering.
- Keep intentional repetition.
- Fix obvious spoken self-corrections naturally.
- Add natural punctuation.
- Format dates, times, numbers, and lists clearly.
- Do not summarize.
- Do not add information.
- Do not answer the user.
- Return ONLY the cleaned transcription text.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                },
                {
                  inlineData: {
                    mimeType: detectedMimeType,
                    data: base64Audio
                  }
                }
              ]
            }
          ],
          generationConfig: {
  maxOutputTokens: 1000
}
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini voice error:", data);

      return json(res, response.status, {
        error:
          data?.error?.message ||
          "Gemini voice transcription failed."
      });
    }

    const transcript =
      data?.candidates?.[0]?.content?.parts
        ?.map(part => part?.text || "")
        .join("")
        .trim() || "";

    if (!transcript) {
      console.error(
        "Gemini returned no transcription:",
        data
      );

      return json(res, 422, {
        error:
          "NEXUS could not understand the recording. Please try again."
      });
    }

    return json(res, 200, {
      transcript,
      language:
        language &&
        language !== "auto" &&
        language !== "automatic"
          ? language
          : "auto"
    });

  } catch (error) {
    console.error("NEXUS voice transcription failed:", error);

    return json(res, 500, {
      error:
        error?.message ||
        "Voice transcription failed. Please try again."
    });
  }
}
