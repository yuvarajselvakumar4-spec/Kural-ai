module.exports = async function handler(req, res) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY missing in Vercel' });
  }

  try {
    const body = req.method === 'POST' ? (req.body || {}) : {};
    const message = body.message || 'Say "Gemini Connected!" in 3 words.';
    const language = body.language || 'en-US';
    const agentName = body.agentName || 'KuralAI Assistant';
    const systemPrompt = body.systemPrompt || 'Help the customer politely.';

    const promptText = req.method === 'POST'
      ? `You are ${agentName}. Respond naturally and concisely in ${language}.\n${systemPrompt}\n\nCustomer: ${message}`
      : message;

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
    const errors = [];

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 300 }
        })
      });

      const data = await response.json();
      if (response.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return res.status(200).json({ ok: true, model, reply: data.candidates[0].content.parts[0].text });
      }
      errors.push({ model, status: response.status, error: data?.error?.message || 'Unknown error' });
    }

    return res.status(500).json({ ok: false, errors });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Server error' });
  }
};
