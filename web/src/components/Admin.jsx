import { useCallback, useEffect, useState } from 'react'
import { call } from '../api.js'

const blank = { type: 'faq', title: '', content: '' }

function Kb({ token }) {
  const [rows, setRows] = useState([])
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const load = useCallback(() => call('/api/admin/kb', { token }).then(setRows).catch((e) => setErr(e.message)), [token])
  useEffect(() => { load() }, [load])
  const inp = 'mt-1 w-full rounded-lg border border-white/10 bg-midnight px-3 py-2 text-sm'

  async function save(e) {
    e.preventDefault(); setErr('')
    try { await call('/api/admin/kb', { method: 'POST', token, body: f }); setF(null); load() } catch (e2) { setErr(e2.message) }
  }
  return (
    <div>
      {err && <p className="mb-3 text-sm text-red-300" role="alert">{err}</p>}
      {f ? (
        <form onSubmit={save} className="mb-5 space-y-3 rounded-xl border border-white/10 bg-slate p-4">
          <label className="block text-sm text-muted">Type<select className={inp} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="faq">FAQ</option><option value="doc">Document / policy</option></select></label>
          <label className="block text-sm text-muted">Title (or question)<input className={inp} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="block text-sm text-muted">Content (or answer)<textarea rows="5" className={inp} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></label>
          <div className="flex gap-3"><button className="rounded-lg bg-electric px-4 py-2 text-sm font-medium text-white">Save</button><button type="button" onClick={() => setF(null)} className="text-sm text-muted">Cancel</button></div>
        </form>
      ) : <button onClick={() => setF(blank)} className="mb-5 rounded-lg bg-electric px-4 py-2 text-sm font-medium text-white">Add entry</button>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-xl border border-white/5 bg-slate p-4">
            <div className="flex items-start justify-between gap-3"><div><span className="mr-2 rounded bg-electric/15 px-2 py-0.5 text-xs text-ice">{r.type}</span><span className="font-medium">{r.title}</span></div>
              <div className="whitespace-nowrap text-sm"><button onClick={() => setF(r)} className="mr-3 text-ice hover:underline">Edit</button>
                <button onClick={async () => { if (window.confirm(`Delete "${r.title}"?`)) { try { await call(`/api/admin/kb/${r.id}`, { method: 'DELETE', token }); load() } catch (e) { setErr(e.message) } } }} className="text-red-300 hover:underline">Delete</button></div></div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{r.content}</p>
          </li>
        ))}
        {rows.length === 0 && <p className="text-sm text-muted">No entries yet. Add FAQs and policies for the assistant to use.</p>}
      </ul>
    </div>
  )
}

function Conversations({ token }) {
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(null)
  const [only, setOnly] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { call('/api/admin/conversations', { token }).then(setRows).catch((e) => setErr(e.message)) }, [token])
  const shown = rows.filter((r) => !only || r.escalated)

  if (open) return (
    <div>
      <button onClick={() => setOpen(null)} className="mb-4 text-sm text-ice hover:underline">← All conversations</button>
      {open.escalated && <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">Needs a human: {open.contact?.name} · {open.contact?.contact}</p>}
      <div className="space-y-3">{open.messages.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}><div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-electric text-white' : 'bg-slate'}`}>{m.content}</div></div>)}</div>
    </div>
  )
  return (
    <div>
      {err && <p className="mb-3 text-sm text-red-300" role="alert">{err}</p>}
      <label className="mb-4 flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />Needs a human only</label>
      <ul className="space-y-2">
        {shown.map((r) => (
          <li key={r.id}><button onClick={async () => { try { setOpen(await call(`/api/admin/conversations/${r.id}`, { token })) } catch (e) { setErr(e.message) } }} className="w-full rounded-xl border border-white/5 bg-slate p-4 text-left hover:border-electric">
            <div className="flex justify-between text-xs text-muted"><span>{new Date(r.updated_at).toLocaleString()} · {r.count} messages</span>{r.escalated && <span className="text-amber-300">Needs a human</span>}</div>
            <p className="mt-1 text-sm">{r.preview || '(empty)'}</p></button></li>
        ))}
        {shown.length === 0 && <p className="text-sm text-muted">No conversations yet.</p>}
      </ul>
    </div>
  )
}

export default function Admin() {
  const [token, setToken] = useState(() => { try { return sessionStorage.getItem('assistai_admin') || '' } catch { return '' } })
  const [draft, setDraft] = useState('')
  const [ok, setOk] = useState(false)
  const [err, setErr] = useState('')
  const [tab, setTab] = useState('kb')

  useEffect(() => { if (token) call('/api/admin/kb', { token }).then(() => setOk(true)).catch(() => { setOk(false); setToken('') }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function login(e) {
    e.preventDefault(); setErr('')
    try { await call('/api/admin/kb', { token: draft }); setToken(draft); setOk(true); try { sessionStorage.setItem('assistai_admin', draft) } catch { /* ignore */ } } catch (e2) { setErr(e2.message) }
  }
  const logout = () => { setToken(''); setOk(false); setDraft(''); try { sessionStorage.removeItem('assistai_admin') } catch { /* ignore */ } }

  if (!ok) return (
    <form onSubmit={login} className="mx-auto max-w-sm space-y-3">
      <h2 className="text-lg font-semibold">Admin sign-in</h2>
      <input type="password" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Admin token" aria-label="Admin token" className="w-full rounded-lg border border-white/10 bg-slate px-4 py-2.5" />
      {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
      <button className="w-full rounded-lg bg-electric py-2.5 font-medium text-white">Sign in</button>
    </form>
  )
  return (
    <div>
      <div className="mb-5 flex items-center gap-2">
        {[['kb', 'Knowledge base'], ['conv', 'Conversations']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-lg px-4 py-1.5 text-sm ${tab === k ? 'bg-electric text-white' : 'text-muted hover:text-cloud'}`}>{l}</button>)}
        <button onClick={logout} className="ml-auto text-sm text-muted hover:text-cloud">Sign out</button>
      </div>
      {tab === 'kb' ? <Kb token={token} /> : <Conversations token={token} />}
    </div>
  )
}
