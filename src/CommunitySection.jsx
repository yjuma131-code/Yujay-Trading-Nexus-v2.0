import CommunityHub from './CommunityFeed.jsx'
import './community-section.css'

export default function CommunitySection({ user }) {
  return (
    <section className="community-section community-x-shell" aria-label="YUJAY trading community">
      <CommunityHub user={user} />
    </section>
  )
}
