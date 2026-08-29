function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  try {
    const {
      audio,
      mimeType = "audio/webm",
      language = ""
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
          "NEXUS voice is not configured yet. Add GEMINI_API_KEY in Vercel → Settings → Environment Variables."
      });
    }

    // Accept either:
    // 1. data:audio/webm;base64,AAAA...
    // 2. raw base64
    let base64Audio = audio;
    let detectedMimeType = mimeType;

    const match = audio.match(/^data:([^;]+);base64,(.+)$/s);

    if (match) {
      detectedMimeType = match[1] || mimeType;
      base64Audio = match[2];
    }

    if (!base64Audio) {
      return json(res, 400, {
        error: "The audio recording is empty."
      });
    }

    /*
     * NEXUS voice transcription
     *
     * SMART mode:
     * - removes filler words
     * - removes stuttering/repetitions
     * - fixes spoken self-corrections
     * - improves punctuation and grammar
     * - formats dates, numbers and lists naturally
     *
     * Gemini automatically detects the spoken language when
     * no language is supplied.
     */

    const transcriptionConfig = {
      mode: "SMART"
    };

    /*
     * Only send a language hint when the frontend provides one.
     * Otherwise Gemini automatically detects the language.
     */
    if (
      language &&
      language !== "auto" &&
      language !== "automatic"
    ) {
      transcriptionConfig.languageCodes = [language];
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-transcribe:generateContent",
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
                  inlineData: {
                    mimeType: detectedMimeType,
                    data: base64Audio
                  }
                }
              ]
            }
          ],
          generationConfig: {
            audioTranscriptionConfig: transcriptionConfig
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini transcription error:", data);

      return json(res, response.status, {
        error:
          data?.error?.message ||
          "NEXUS voice transcription failed."
      });
    }

    /*
     * Gemini's REST response normally contains the cleaned
     * transcription in candidates[0].content.parts[*].text.
     */
    const transcript =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || "")
        .join("")
        .trim() || "";

    if (!transcript) {
      return json(res, 422, {
        error:
          "NEXUS could not understand the recording. Please try again."
      });
    }

    return json(res, 200, {
      transcript,
      language:
        language && language !== "auto"
          ? language
          : "auto"
    });
  } catch (err) {
    console.error("NEXUS voice transcription failed:", err);

    return json(res, 500, {
      error: "Voice transcription failed. Please try again."
    });
  }
}
