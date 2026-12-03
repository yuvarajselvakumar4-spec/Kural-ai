module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY missing in Vercel' });
  }

  try {
    const { message, systemPrompt, language, agentName } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    const promptText = [
      `You are ${agentName || 'KuralAI Assistant'}.`,
      `Respond naturally and concisely in language: ${language || 'en-US'}.`,
      systemPrompt || 'Help the customer politely.',
      `Customer says: ${message}`
    ].join('\n\n');

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let lastError = 'Gemini API error';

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
        return res.status(200).json({ reply: data.candidates[0].content.parts[0].text });
      }
      lastError = data?.error?.message || lastError;
    }

    return res.status(500).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
};
