// Simple keyword retrieval: score knowledge-base entries by overlap with the question.
const STOP = new Set('the and for are you your with what how can does this that have from about when where who why will would could should please tell not but any all there their they them was were has had its our'.split(' '))
const tok = (s) => (String(s).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !STOP.has(w))

export function search(entries, query, limit = 4) {
  const q = new Set(tok(query))
  if (!q.size) return []
  return entries.map((e) => {
    const t = new Set(tok(e.title)), c = new Set(tok(e.content))
    let s = 0
    for (const w of q) { if (t.has(w)) s += 2; if (c.has(w)) s += 1 }
    return { e, s }
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.e)
}
