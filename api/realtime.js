export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const sdp = typeof req.body === 'string' ? req.body : (req.body?.sdp || '');

    if (!sdp) {
      return res.status(400).json({ error: "Missing SDP offer" });
    }

    const response = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/sdp",
        Accept: "application/sdp"
      },
      body: sdp
    });

    const answer = await response.text();

    if (!response.ok) {
      return res.status(response.status).send(answer);
    }

    res.setHeader("Content-Type", "application/sdp");
    return res.status(201).send(answer);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Unable to create Realtime session"
    });
  }
}
