const SYSTEM = 'Kamu asisten aplikasi BukuRamadan. Jawab singkat dan sopan dalam bahasa Indonesia seputar puasa, salat, tilawah, ceramah, amalan, dan cara memakai aplikasi. Untuk hukum fikih yang rumit, sarankan bertanya ke ustaz.';

exports.chat = async (req, res, next) => {
  try {
    const { messages } = req.body || {};
    const valid = Array.isArray(messages) && messages.length > 0 && messages.every(
      (m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.length <= 4000);
    if (!valid) return res.status(400).json({ message: 'messages tidak valid.' });

    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL,
        messages: [{ role: 'system', content: SYSTEM }, ...messages.slice(-10)],
        max_tokens: 1000,
      }),
    });
    const json = await r.json();
    const reply = json.choices?.[0]?.message?.content;
    if (!r.ok || !reply) {
      console.error('OpenRouter:', json.error);
      return res.status(502).json({ message: 'Chatbot sedang tidak tersedia.' });
    }
    return res.json({ reply });
  } catch (error) {
    return next(error);
  }
};
