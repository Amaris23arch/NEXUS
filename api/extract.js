export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { image, now, timezone } = req.body || {};
    if (!image) return res.status(400).json({ error: 'Missing image' });

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5.6-luna',
        input: [{
          role: 'user',
          content: [
            { type: 'input_text', text: `You are NEXUS document intelligence. Read this document image and identify only actionable information for the user. Current date/time: ${now || new Date().toISOString()}. User timezone: ${timezone || 'Asia/Tokyo'}. Return JSON only: {\"document_title\":string,\"summary\":string,\"items\":[{\"type\":\"appointment\"|\"task\"|\"reminder\",\"title\":string,\"description\":string,\"date\":\"YYYY-MM-DD\"|null,\"time\":\"HH:MM\"|null,\"amount\":string|null,\"priority\":\"high\"|\"normal\"|\"low\"}]}. Resolve explicit and relative dates when possible. Do not invent missing dates, amounts, or times. Rewrite extracted actions professionally.` },
            { type: 'input_image', image_url: image }
          ]
        }],
        max_output_tokens: 1200
      })
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'AI request failed' });
    const output = data.output_text || data.output?.flatMap(x => x.content || []).map(x => x.text || '').join('') || '';
    const match = output.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('AI returned invalid JSON');
    return res.status(200).json(JSON.parse(match[0]));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || 'Unable to scan document' });
  }
}
