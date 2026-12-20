import { cfg } from './config.js'

async function post(url, headers, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) })
  const text = await r.text()
  if (!r.ok) { console.error('AI provider error', r.status, text.slice(0, 300)); throw new Error('The AI service returned an error. Please try again.') }
  return JSON.parse(text)
}

// messages: [{role: 'user'|'assistant', content}] ending with the new user message.
export async function complete({ system, messages }) {
  if (cfg.provider === 'anthropic') {
    const d = await post(`${cfg.baseUrl || 'https://api.anthropic.com'}/v1/messages`, { 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01' },
      { model: cfg.model, max_tokens: 600, system, messages })
    return d.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
  }
  if (cfg.provider === 'openai') {
    const d = await post(`${cfg.baseUrl}/chat/completions`, { Authorization: `Bearer ${cfg.apiKey}` },
      { model: cfg.model, max_tokens: 600, messages: [{ role: 'system', content: system }, ...messages] })
    return d.choices?.[0]?.message?.content || ''
  }
  throw new Error('No AI provider configured.')
}

// Demo mode: no model, just returns the best-matching knowledge-base entry.
export function mockReply(hits) {
  if (hits.length) return `Here is what I found about "${hits[0].title}":\n\n${hits[0].content}\n\n(Demo mode: this answer is copied from the knowledge base, not written by an AI model.)`
  return "I don't have information about that yet. Would you like to talk to a human? [[ESCALATE]]"
}
