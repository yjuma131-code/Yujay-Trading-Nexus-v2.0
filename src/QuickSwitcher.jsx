import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'

export default function QuickSwitcher({ items, onNavigate }) {
  const dialog = useRef(null)
  const [text, setText] = useState('')
  const open = () => { if (!dialog.current?.open) { setText(''); dialog.current?.showModal() } }
  useEffect(() => {
    const onKey = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); open() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const found = items.filter(item => item.label.toLowerCase().includes(text.trim().toLowerCase()))
  const go = id => { dialog.current?.close(); onNavigate(id) }

  return <>
    <button type="button" className="nx-quick-open" onClick={open}><Search size={16} /> <span>Search pages</span> <kbd>Ctrl K</kbd></button>
    <dialog ref={dialog} className="nx-quick" aria-label="Search pages" data-lenis-prevent onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <form onSubmit={e => { e.preventDefault(); if (found[0]) go(found[0].id) }}>
        <input autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Where do you want to go?" aria-label="Page name" />
      </form>
      <ul>{found.map(item => <li key={item.id}><button type="button" onClick={() => go(item.id)}>{item.label}</button></li>)}</ul>
      {!found.length && <p>No page with that name.</p>}
    </dialog>
  </>
}
