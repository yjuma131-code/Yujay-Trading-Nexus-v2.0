import { useState } from 'react'
import {
  Home, Compass, CandlestickChart, Users, MessageCircle, Bell, CalendarDays,
  Bookmark, Trophy, UserRound, MessagesSquare
} from 'lucide-react'
import CommunityHub from './CommunityFeed.jsx'
import CommunityGroups from './CommunityGroups.jsx'
import CommunitySocialPage from './CommunitySocialPages.jsx'
import './community-section.css'

const pages = [
  { id: 'home', label: 'Home feed', icon: Home, group: 'Social' },
  { id: 'discover', label: 'Discover', icon: Compass, group: 'Social' },
  { id: 'markets', label: 'Market discussions', icon: CandlestickChart, group: 'Trading' },
  { id: 'groups', label: 'Groups & channels', icon: Users, group: 'Connect' },
  { id: 'messages', label: 'Messages', icon: MessageCircle, group: 'Connect' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Social' },
  { id: 'events', label: 'Events', icon: CalendarDays, group: 'Connect' },
  { id: 'bookmarks', label: 'Saved posts', icon: Bookmark, group: 'Your space' },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy, group: 'Your space' },
  { id: 'profile', label: 'My profile', icon: UserRound, group: 'Your space' }
]

export default function CommunitySection({ user }) {
  const [page, setPage] = useState('home')
  const current = pages.find(item => item.id === page)

  return (
    <section className="community-section">
      <header className="community-section-header">
        <div className="community-section-heading">
          <span className="community-section-eyebrow">YUJAY TRADING NEXUS</span>
          <h1>Community</h1>
          <p>Connect with traders, exchange ideas and grow together.</p>
        </div>
        <div className="community-section-current"><current.icon size={17}/><span>{current.label}</span></div>
      </header>
      <div className="community-section-layout">
        <nav className="community-section-nav" aria-label="Community pages">
          {['Social', 'Trading', 'Connect', 'Your space'].map(group => (
            <div className="community-nav-group" key={group}>
              <span className="community-nav-label">{group}</span>
              {pages.filter(item => item.group === group).map(item => {
                const Icon = item.icon
                return <button key={item.id} type="button" className={page === item.id ? 'active' : ''} aria-current={page === item.id ? 'page' : undefined} onClick={() => setPage(item.id)}>
                  <Icon size={16}/><span>{item.label}</span>
                </button>
              })}
            </div>
          ))}
        </nav>
        <div className="community-section-content">
          {page === 'home' && <CommunityHub user={user}/>}
          {page === 'groups' && <CommunityGroups user={user}/>}
          {!['home', 'groups'].includes(page) && <CommunitySocialPage page={page} user={user}/>}
        </div>
      </div>
    </section>
  )
}
