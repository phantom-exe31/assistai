import { useEffect, useRef, useState } from 'react'
import { call } from '../api.js'
import { read, write, remove } from '../store.js'

export default function Chat() {
  const [convId, setConvId] = useState(() => read('assistai_conv'))
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState(null)
  const [form, setForm] = useState(null) // null | {name, contact} | 'sent'
  const [formErr, setFormErr] = useState('')
  const end = useRef(null)

  useEffect(() => {
    call('/api/health').then(setInfo).catch((e) => setErr(e.message))
    if (convId) call(`/api/conversations/${convId}`).then((c) => { setMsgs(c.messages); if (c.escalated) setForm('sent') }).catch(() => { remove('assistai_conv'); setConvId(null) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs, busy])

  async function send(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    setErr(''); setBusy(true); setInput('')
    setMsgs((m) => [...m, { role: 'user', content: text }])
    try {
      const r = await call('/api/chat', { method: 'POST', body: { conversationId: convId, message: text } })
      setConvId(r.conversationId); write('assistai_conv', r.conversationId)
      setMsgs((m) => [...m, { role: 'assistant', content: r.reply, sources: r.sources, escalate: r.escalate }])
      if (r.escalate && !form) setForm({ name: '', contact: '' })
    } catch (e2) { setErr(e2.message); setMsgs((m) => m.slice(0, -1)); setInput(text) }
    setBusy(false)
  }

  async function escalate(e) {
    e.preventDefault(); setFormErr('')
    try { await call('/api/escalate', { method: 'POST', body: { conversationId: convId, ...form } }); setForm('sent') } catch (e2) { setFormErr(e2.message) }
  }
  const fresh = () => { remove('assistai_conv'); setConvId(null); setMsgs([]); setForm(null); setErr('') }
  const inp = 'w-full rounded-lg border border-white/10 bg-midnight px-3 py-2 text-sm'

  return (
    <div>
      {info?.mode === 'mock' && <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">Demo mode: no AI model is connected, so answers are copied from the knowledge base.</p>}
      <div className="flex h-[60vh] flex-col rounded-xl border border-white/5 bg-slate">
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {msgs.length === 0 && <p className="text-sm text-muted">Hi! Ask me about {info?.business || 'our business'}: opening hours, delivery, returns, payments and more.</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-electric text-white' : 'bg-midnight'}`}>
                {m.content}
                {m.sources?.length > 0 && <p className="mt-2 text-xs text-muted">Source: {m.sources.join(', ')}</p>}
              </div>
            </div>
          ))}
          {busy && <p className="text-sm text-muted">Thinking…</p>}
          <div ref={end} />
        </div>
        {err && <p className="px-4 pb-2 text-sm text-red-300" role="alert">{err}</p>}
        <form onSubmit={send} className="flex gap-2 border-t border-white/5 p-3">
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} placeholder="Type your question" aria-label="Your message" className={inp} />
          <button disabled={busy || !input.trim()} className="rounded-lg bg-electric px-5 text-sm font-medium text-white disabled:opacity-40">Send</button>
        </form>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        {form === null && convId && <button onClick={() => setForm({ name: '', contact: '' })} className="text-ice hover:underline">Talk to a human</button>}
        {msgs.length > 0 && <button onClick={fresh} className="text-muted hover:text-cloud">New conversation</button>}
      </div>

      {form === 'sent' && <p className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">Your request has been recorded for the support team, who can see this conversation.</p>}
      {form && form !== 'sent' && (
        <form onSubmit={escalate} className="mt-4 space-y-3 rounded-xl border border-white/10 bg-slate p-4">
          <p className="text-sm">Leave your details and a team member can follow up.</p>
          <input className={inp} placeholder="Your name" aria-label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
          <input className={inp} placeholder="Phone number or email" aria-label="Phone number or email" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
          {formErr && <p className="text-sm text-red-300" role="alert">{formErr}</p>}
          <div className="flex gap-3"><button className="rounded-lg bg-electric px-4 py-2 text-sm font-medium text-white">Send to support team</button><button type="button" onClick={() => setForm(null)} className="text-sm text-muted">Cancel</button></div>
        </form>
      )}
    </div>
  )
}
