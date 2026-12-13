// Vercel function. Needs two environment variables: ANTHROPIC_API_KEY and APP_CODE
module.exports = async (req, res) => {
  const { ANTHROPIC_API_KEY: key, APP_CODE: code } = process.env;
  if (req.method === 'GET') return res.status(200).json({ ok: Boolean(key && code) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!key || !code) return res.status(503).json({ error: 'not configured' });
  const { prompt, code: given } = req.body || {};
  if (given !== code) return res.status(401).json({ error: 'code' });
  if (typeof prompt !== 'string' || prompt.length > 3000) return res.status(400).json({ error: 'prompt' });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content: prompt }] }),
  });
  const d = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: d.error?.message || 'api' });
  const text = d.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  res.status(200).json({ text, truncated: d.stop_reason === 'max_tokens' });
};
