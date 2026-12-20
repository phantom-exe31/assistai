import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { cfg } from './config.js'

const now = () => new Date().toISOString()
const SEED = [
  { type: 'faq', title: 'Opening hours', content: 'We are open Monday to Friday 08:00 to 17:00 and Saturday 09:00 to 13:00. We are closed on Sundays and public holidays.' },
  { type: 'faq', title: 'Delivery', content: 'We deliver within the city in 1 to 2 working days. Delivery costs $3 for orders under $50 and is free above that.' },
  { type: 'faq', title: 'Returns and refunds', content: 'Unused items can be returned within 7 days with the receipt. Refunds go back to the original payment method within 5 working days.' },
  { type: 'faq', title: 'Payment methods', content: 'We accept cash, mobile money and card. Payment is collected on delivery or in store.' },
  { type: 'doc', title: 'Contact details', content: 'This is a demo company. Real contact details would be listed here, such as a phone number, WhatsApp number, email address and physical address.' },
]

function fileStore() {
  const file = cfg.dataFile
  let db = { kb: [], conversations: {} }
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { /* first run */ }
  let warned = false
  const save = () => {
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(db)); fs.renameSync(file + '.tmp', file) }
    catch (e) { if (!warned) { warned = true; console.warn('Could not write data file; changes are kept in memory only:', e.message) } }
  }
  if (!db.kb.length) { db.kb = SEED.map((s) => ({ id: randomUUID(), ...s, updated_at: now() })); save() }
  return {
    name: 'file',
    async listKb() { return [...db.kb].sort((a, b) => a.title.localeCompare(b.title)) },
    async saveKb(e) {
      const row = { ...e, id: e.id || randomUUID(), updated_at: now() }
      const i = db.kb.findIndex((x) => x.id === row.id)
      if (i >= 0) db.kb[i] = row; else db.kb.push(row)
      save(); return row
    },
    async deleteKb(id) { db.kb = db.kb.filter((x) => x.id !== id); save() },
    async createConv() { const c = { id: randomUUID(), created_at: now(), updated_at: now(), escalated: false, contact: null, messages: [] }; db.conversations[c.id] = c; save(); return c },
    async getConv(id) { return db.conversations[id] || null },
    async appendMessages(id, msgs) { const c = db.conversations[id]; c.messages.push(...msgs); c.updated_at = now(); save(); return c },
    async setEscalated(id, contact) { const c = db.conversations[id]; c.escalated = true; c.contact = contact; c.updated_at = now(); save(); return c },
    async listConvs() { return Object.values(db.conversations).sort((a, b) => b.updated_at.localeCompare(a.updated_at)) },
  }
}

function supabaseStore() {
  const sb = createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: false } })
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }
  return {
    name: 'supabase',
    async listKb() { return ok(await sb.from('kb_entries').select('*').order('title')) },
    async saveKb(e) {
      const row = { type: e.type, title: e.title, content: e.content, updated_at: now() }
      return e.id ? ok(await sb.from('kb_entries').update(row).eq('id', e.id).select().single()) : ok(await sb.from('kb_entries').insert(row).select().single())
    },
    async deleteKb(id) { ok(await sb.from('kb_entries').delete().eq('id', id)) },
    async createConv() { return ok(await sb.from('conversations').insert({}).select().single()) },
    async getConv(id) { return ok(await sb.from('conversations').select('*').eq('id', id).maybeSingle()) },
    async appendMessages(id, msgs) {
      const c = await this.getConv(id)
      return ok(await sb.from('conversations').update({ messages: [...c.messages, ...msgs], updated_at: now() }).eq('id', id).select().single())
    },
    async setEscalated(id, contact) { return ok(await sb.from('conversations').update({ escalated: true, contact, updated_at: now() }).eq('id', id).select().single()) },
    async listConvs() { return ok(await sb.from('conversations').select('*').order('updated_at', { ascending: false }).limit(200)) },
  }
}

export const store = cfg.supabaseUrl && cfg.supabaseKey ? supabaseStore() : fileStore()
