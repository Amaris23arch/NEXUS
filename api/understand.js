export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const {
      text,
      language = "auto",
      now,
      timezone
    } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({
        error: "Missing text"
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "OPENAI_API_KEY is not configured."
      });
    }

    const userText = String(text).trim();

    const languageNames = {
      en: "English",
      ja: "Japanese",
      id: "Indonesian",
      fil: "Filipino",
      auto: "the user's detected language"
    };

    const selectedLanguage =
      languageNames[language] || languageNames.auto;

    const prompt = `
You are NEXUS, Sam's private personal life assistant.

Your job is to understand what Sam actually means and respond naturally.

IMPORTANT:

1. Understand the user's actual message below.
2. Preserve the user's intended meaning.
3. Fix obvious spelling, grammar, typing and speech-recognition mistakes when the intended meaning is clear.
4. If the user writes casually, understand the casual wording.
5. If the user mixes languages, preserve the natural mixed-language meaning.
6. Support English, Japanese, Indonesian and Filipino.
7. Prefer the language the user is naturally using.
8. If the user asks you to make something professional, rewrite it professionally.
9. Do NOT change the meaning.
10. Do NOT invent information.
11. Be concise unless the user asks for an explanation.
12. If the user is simply asking a question, answer the question.
13. If the user asks for a rewrite, provide the improved version.
14. If the user gives an instruction, understand the instruction.
15. Do not create a task or reminder unless the user asks for one.

Selected language:
${selectedLanguage}

Current date/time:
${now || new Date().toISOString()}

User timezone:
${timezone || "unknown"}

Return ONLY valid JSON in this exact structure:

{
  "understood": "what NEXUS understood the user to mean",
  "corrected": "the cleaned-up version of the user's message",
  "answer": "NEXUS's natural response to the user"
}

USER MESSAGE:
${userText}
`;

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": Bearer ${apiKey},
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-5.6-luna",
          input: prompt,
          max_output_tokens: 800
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);

      return res.status(response.status).json({
        error:
          data?.error?.message ||
          "AI request failed."
      });
    }

    const output =
      data?.output_text ||
      data?.output
        ?.flatMap(item => item.content || [])
        ?.map(item => item.text || "")
        ?.join("") ||
      "";

    if (!output.trim()) {
      return res.status(500).json({
        error: "NEXUS received an empty AI response."
      });
    }

    let result;

    try {
      result = JSON.parse(output);
    } catch {
      /*
        Sometimes the model may wrap JSON in markdown.
        Try to recover it safely.
      */

      const match = output.match(
        /\{[\s\S]*\}/
      );

      if (!match) {
        return res.status(500).json({
          error: "NEXUS received an invalid response."
        });
      }

      try {
        result = JSON.parse(match[0]);
      } catch {
        return res.status(500).json({
          error: "NEXUS could not read the AI response."
        });
      }
    }

    return res.status(200).json({
      understood: result.understood || "",
      corrected: result.corrected || userText,
      answer: result.answer || ""
    });

  } catch (error) {
    console.error("NEXUS understand error:", error);

    return res.status(500).json({
      error:
        error?.message ||
        "Unable to understand input."
    });
  }
}
