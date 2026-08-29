export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { text, now, timezone } = req.body || {};
    if (!text || !String(text).trim()) return res.status(400).json({ error: 'Missing text' });

    const prompt = `You are the NEXUS personal life assistant. Understand the user's natural-language input and turn it into ONE professional, actionable item.\n\nCurrent date/time: ${now || new Date().toISOString()}\nUser timezone: ${timezone || 'Asia/Tokyo'}\nUser input: ${JSON.stringify(String(text).trim())}\n\nReturn JSON only with these keys:\ntype: one of appointment, task, reminder, note\ntitle: concise professional title\ndescription: short polished description\ndate: YYYY-MM-DD or null\ntime: HH:MM or null\npriority: one of high, normal, low\nconfidence: number 0 to 1\n\nRules: Resolve relative dates using the current date. Do not invent a time. If the user clearly asks to schedule/create/add something, make it actionable. For appointments, use a professional title such as 'Dental Appointment'. Keep the user's meaning, but do not copy the raw sentence as the title.`;

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5.6-luna',
        input: prompt,
        max_output_tokens: 350
      })
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'AI request failed' });
    const output = data.output_text || data.output?.flatMap(x => x.content || []).map(x => x.text || '').join('') || '';
    const match = output.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('AI returned invalid JSON');
    const item = JSON.parse(match[0]);
    return res.status(200).json(item);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || 'Unable to understand input' });
  }
}
