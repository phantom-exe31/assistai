export const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
export const write = (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } }
export const remove = (k) => { try { localStorage.removeItem(k) } catch { /* storage unavailable */ } }
