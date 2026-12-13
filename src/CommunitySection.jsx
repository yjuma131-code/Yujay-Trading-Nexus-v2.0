import { useState } from 'react'
import { Home, MessagesSquare } from 'lucide-react'
import CommunityHub from './CommunityFeed.jsx'
import CommunityGroups from './CommunityGroups.jsx'
import './community-section.css'

export default function CommunitySection({ user }) {
  const [page, setPage] = useState('home')

  return (
    <section className="community-section">
      <header className="community-section-header">
        <div className="community-section-heading">
          <span className="community-section-eyebrow">YUJAY TRADING NEXUS</span>
          <h1>Community</h1>
          <p>Connect with traders, share ideas and join focused trading conversations.</p>
        </div>
        <nav className="community-section-nav" aria-label="Community pages">
          <button type="button" className={page === 'home' ? 'active' : ''} aria-current={page === 'home' ? 'page' : undefined} onClick={() => setPage('home')}>
            <Home size={17} /> Home feed
          </button>
          <button type="button" className={page === 'channels' ? 'active' : ''} aria-current={page === 'channels' ? 'page' : undefined} onClick={() => setPage('channels')}>
            <MessagesSquare size={17} /> Channels & chat
          </button>
        </nav>
      </header>
      <div className="community-section-page" hidden={page !== 'home'}>
        <CommunityHub user={user} />
      </div>
      <div className="community-section-page" hidden={page !== 'channels'}>
        <CommunityGroups user={user} />
      </div>
    </section>
  )
}
