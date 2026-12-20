import { useEffect, useState } from 'react'
import Chat from './components/Chat.jsx'
import Admin from './components/Admin.jsx'

export default function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => setHash(location.hash); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const admin = hash === '#admin'
  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Assist<span className="text-electric">AI</span></h1>
        <a href={admin ? '#' : '#admin'} className="text-sm text-muted hover:text-cloud">{admin ? 'Back to chat' : 'Admin'}</a>
      </header>
      <div className="mt-5">{admin ? <Admin /> : <Chat />}</div>
    </div>
  )
}
