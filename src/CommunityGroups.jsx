import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase.js'
import './community-groups.css'
import { Users, Plus, Search, Lock, Globe, Send, Hash, ShieldCheck, UserPlus, MessageSquare, X, Check, Settings, Trash2, ArrowLeft } from 'lucide-react'

const STARTER_CHANNELS = ['General chat', 'Forex', 'Gold', 'Crypto', 'Stock market', 'Beginners', 'Trading psychology']
const slugify = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
const ago = value => {
  const n = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  return n < 60 ? 'Just now' : n < 3600 ? Math.floor(n / 60) + 'm ago' : n < 86400 ? Math.floor(n / 3600) + 'h ago' : new Date(value).toLocaleDateString()
}
const initials = value => String(value || 'Trader').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase()

export default function CommunityGroups({ user }) {
  const [groups, setGroups] = useState([])
  const [mine, setMine] = useState([])
  const [selected, setSelected] = useState(null)
  const [members, setMembers] = useState([])
  const [channels, setChannels] = useState([])
  const [activeChannel, setActiveChannel] = useState(null)
  const [messages, setMessages] = useState([])
  const [profile, setProfile] = useState(null)
  const [query, setQuery] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Forex')
  const [visibility, setVisibility] = useState('public')
  const [channelName, setChannelName] = useState('')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [manage, setManage] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')

  async function refreshGroups() {
    const { data, error } = await supabase.from('communities').select('id,owner_id,name,slug,description,category,visibility,created_at').order('created_at', { ascending: false }).limit(100)
    if (error) throw error
    const { data: membership, error: memberError } = await supabase.from('community_members').select('community_id,role,status').eq('user_id', user.id).eq('status', 'active')
    if (memberError) throw memberError
    const roleMap = Object.fromEntries((membership || []).map(m => [m.community_id, m.role]))
    setGroups(data || [])
    setMine(membership || [])
    if (selected) {
      const fresh = (data || []).find(g => g.id === selected.id)
      if (fresh) setSelected({ ...fresh, myRole: roleMap[fresh.id] || null })
    }
  }

  async function refreshChannels(groupId) {
    const { data, error } = await supabase.from('community_channels').select('id,community_id,name,description,channel_type,is_private,created_at').eq('community_id', groupId).order('created_at')
    if (error) throw error
    setChannels(data || [])
    if (activeChannel) {
      const current = (data || []).find(c => c.id === activeChannel.id)
      setActiveChannel(current || null)
    } else if (data?.length) setActiveChannel(data[0])
  }

  async function refreshMessages(channelId) {
    const { data, error } = await supabase.from('channel_messages').select('id,author_id,body,created_at').eq('channel_id', channelId).order('created_at', { ascending: true }).limit(150)
    if (error) throw error
    const ids = [...new Set((data || []).map(m => m.author_id))]
    const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,is_verified,role').in('id', ids) : { data: [], error: null }
    if (people.error) throw people.error
    const byId = Object.fromEntries((people.data || []).map(p => [p.id, p]))
    setMessages((data || []).map(m => ({ ...m, profile: byId[m.author_id] })))
  }

  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        const p = await supabase.from('community_profiles').select('id,display_name,role,is_verified').eq('id', user.id).single()
        if (p.error) throw p.error
        if (live) setProfile(p.data)
        await refreshGroups()
      } catch (e) { if (live) setError(e.message) }
    })()
    return () => { live = false }
  }, [user.id])

  useEffect(() => {
    if (!selected) return
    let live = true
    ;(async () => {
      try {
        await refreshChannels(selected.id)
        const m = await supabase.from('community_members').select('user_id,role,status,joined_at').eq('community_id', selected.id).eq('status', 'active')
        if (m.error) throw m.error
        const ids = (m.data || []).map(x => x.user_id)
        const people = ids.length ? await supabase.from('community_profiles').select('id,display_name,is_verified').in('id', ids) : { data: [], error: null }
        if (people.error) throw people.error
        const names = Object.fromEntries((people.data || []).map(x => [x.id, x]))
        if (live) setMembers((m.data || []).map(x => ({ ...x, profile: names[x.user_id] })))
      } catch (e) { if (live) setError(e.message) }
    })()
    return () => { live = false }
  }, [selected?.id])

  useEffect(() => {
    if (!activeChannel) return
    refreshMessages(activeChannel.id).catch(e => setError(e.message))
    const sub = supabase.channel('nexus-chat-' + activeChannel.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'channel_messages', filter: 'channel_id=eq.' + activeChannel.id }, () => refreshMessages(activeChannel.id).catch(e => setError(e.message)))
      .subscribe()
    return () => { supabase.removeChannel(sub) }
  }, [activeChannel?.id])

  const visibleGroups = useMemo(() => groups.filter(g => [g.name, g.description, g.category].some(v => String(v || '').toLowerCase().includes(query.toLowerCase()))), [groups, query])
  const role = selected?.myRole || mine.find(m => m.community_id === selected?.id)?.role
  const manager = ['owner', 'admin', 'moderator'].includes(role)
  const joined = group => mine.some(m => m.community_id === group.id)

  async function createGroup(e) {
    e.preventDefault()
    if (busy || !groupName.trim()) return
    setBusy(true); setError('')
    try {
      const slug = slugify(groupName) + '-' + Date.now().toString(36)
      const created = await supabase.from('communities').insert({ owner_id: user.id, name: groupName.trim(), slug, description: description.trim(), category, visibility }).select().single()
      if (created.error) throw created.error
      for (const name of STARTER_CHANNELS) {
        const ch = await supabase.from('community_channels').insert({ community_id: created.data.id, name, channel_type: 'chat', created_by: user.id })
        if (ch.error) throw ch.error
      }
      setGroupName(''); setDescription(''); setShowCreate(false)
      await refreshGroups()
      setSelected({ ...created.data, myRole: 'owner' })
      setNotice('Your community has been created.')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function openGroup(group) {
    setError('')
    const myRole = mine.find(m => m.community_id === group.id)?.role || null
    if (!myRole && group.visibility === 'public') {
      const result = await supabase.from('community_members').insert({ community_id: group.id, user_id: user.id, role: 'member', status: 'active' })
      if (result.error && result.error.code !== '23505') { setError(result.error.message); return }
      await refreshGroups()
      setNotice('You joined ' + group.name + '.')
      setSelected({ ...group, myRole: 'member' })
    } else if (myRole) setSelected({ ...group, myRole })
    else setError('This is a private community. Ask its owner for an invitation.')
  }

  async function leaveGroup() {
    if (!selected || role === 'owner') return
    const r = await supabase.from('community_members').delete().eq('community_id', selected.id).eq('user_id', user.id)
    if (r.error) { setError(r.error.message); return }
    setSelected(null); setActiveChannel(null); setMembers([]); await refreshGroups()
  }

  async function createChannel(e) {
    e.preventDefault()
    if (!channelName.trim() || !selected) return
    const r = await supabase.from('community_channels').insert({ community_id: selected.id, name: channelName.trim(), created_by: user.id })
    if (r.error) setError(r.error.message)
    else { setChannelName(''); await refreshChannels(selected.id) }
  }

  async function sendMessage(e) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || !activeChannel || busy) return
    setBusy(true)
    const r = await supabase.from('channel_messages').insert({ channel_id: activeChannel.id, author_id: user.id, body })
    if (r.error) setError(r.error.message)
    else { setDraft(''); await refreshMessages(activeChannel.id) }
    setBusy(false)
  }

  async function inviteMember(e) {
    e.preventDefault()
    const email = inviteEmail.trim().toLowerCase()
    if (!email || !selected) return
    const r = await supabase.rpc('create_community_invite', { target_community: selected.id, target_email: email })
    if (r.error) setError(r.error.message)
    else { setInviteEmail(''); setNotice('Invitation sent.') }
  }

  async function updateRole(memberId, nextRole) {
    const r = await supabase.from('community_members').update({ role: nextRole }).eq('community_id', selected.id).eq('user_id', memberId)
    if (r.error) setError(r.error.message)
    else setMembers(current => current.map(m => m.user_id === memberId ? { ...m, role: nextRole } : m))
  }

  async function removeMember(memberId) {
    if (!window.confirm('Remove this member from the community?')) return
    const r = await supabase.from('community_members').delete().eq('community_id', selected.id).eq('user_id', memberId)
    if (r.error) setError(r.error.message)
    else setMembers(current => current.filter(m => m.user_id !== memberId))
  }

  return (
    <section className="nexus-groups">
      <div className="ng-heading">
        <div><span className="ng-eyebrow">TRADING NETWORK</span><h2>Communities & groups</h2><p>Join focused trading rooms, exchange ideas and learn alongside other traders.</p></div>
        {!selected && <button className="ng-primary" onClick={() => setShowCreate(v => !v)}><Plus size={15}/> Create community</button>}
      </div>

      {notice && <div className="ng-alert success"><span>{notice}</span><button onClick={() => setNotice('')}><X size={14}/></button></div>}
      {error && <div className="ng-alert error"><span>{error}</span><button onClick={() => setError('')}><X size={14}/></button></div>}

      {!selected && <>
        <label className="ng-search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search communities, topics or traders"/></label>
        {showCreate && <form className="ng-manage" onSubmit={createGroup}>
          <div className="ng-manage-head"><h4>Create a trading community</h4><button type="button" onClick={() => setShowCreate(false)}><X size={15}/></button></div>
          <div className="ng-inline-create"><input required maxLength={70} value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Community name"/><select value={category} onChange={e => setCategory(e.target.value)}><option>Forex</option><option>Gold</option><option>Crypto</option><option>Stocks</option><option>Beginners</option><option>General</option></select></div>
          <textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={400} placeholder="What is this community about?"/>
          <div className="ng-inline-create"><select value={visibility} onChange={e => setVisibility(e.target.value)}><option value="public">Public - anyone can join</option><option value="private">Private - invitation only</option></select><button className="ng-primary" disabled={busy}>{busy ? 'Creating…' : 'Create group'}</button></div>
        </form>}
        {visibleGroups.length ? <div className="ng-group-grid">{visibleGroups.map(group => <article className="ng-group-card" key={group.id}>
          <div className="ng-card-top"><span className="ng-group-icon"><Users size={18}/></span><span className="ng-visibility">{group.visibility === 'private' ? <Lock size={12}/> : <Globe size={12}/>} {group.visibility}</span></div>
          <h3>{group.name}</h3><p>{group.description || 'A place for traders to connect and share knowledge.'}</p>
          <div className="ng-card-meta"><span>{group.category}</span><span>{joined(group) ? 'Member' : 'Community'}</span></div>
          <button className={joined(group) ? 'ng-secondary' : 'ng-primary'} onClick={() => openGroup(group)}>{joined(group) ? 'Open community' : group.visibility === 'private' ? 'Request invitation' : 'Join community'}</button>
        </article>)}</div> : <div className="ng-empty"><Users size={25}/><b>No communities found</b><p>Create the first group or try another search.</p></div>}
      </>}

      {selected && <div className="ng-workspace">
        <div className="ng-workspace-head">
          <button className="ng-back" onClick={() => { setSelected(null); setActiveChannel(null); setManage(false) }}><ArrowLeft size={14}/> All communities</button>
          <div className="ng-group-title"><span className="ng-group-icon"><Users size={17}/></span><div><h3>{selected.name}</h3><p>{selected.category} · {role || 'Visitor'}</p></div></div>
          <div className="ng-group-tools">{manager && <button onClick={() => setManage(v => !v)}><Settings size={14}/> Manage</button>}{role !== 'owner' && <button onClick={leaveGroup}>Leave</button>}</div>
        </div>
        <div className="ng-room-layout">
          <aside className="ng-channel-list"><b>CHANNELS</b>
            {channels.map(channel => <button key={channel.id} className={activeChannel?.id === channel.id ? 'active' : ''} onClick={() => setActiveChannel(channel)}><Hash size={13}/>{channel.name}</button>)}
            {manager && <form className="ng-inline-create" onSubmit={createChannel}><input value={channelName} onChange={e => setChannelName(e.target.value)} placeholder="New channel" maxLength={40}/><button type="submit" aria-label="Add channel"><Plus size={14}/></button></form>}
            <div className="ng-member-shortcut"><Users size={14}/>{members.length} members</div>
          </aside>
          <main className="ng-chat">
            {activeChannel ? <>
              <div className="ng-chat-title"><div><b><Hash size={13}/> {activeChannel.name}</b><small>{selected.name} discussion</small></div><span>Live channel</span></div>
              <div className="ng-messages">{messages.length ? messages.map(message => <article className="ng-message" key={message.id}><span className="ng-avatar">{initials(message.profile?.display_name)}</span><div><b>{message.profile?.display_name || 'Community member'} {message.profile?.is_verified && <span className="ng-verified"><Check size={9}/></span>}</b><small>{ago(message.created_at)}</small><p>{message.body}</p></div></article>) : <div className="ng-empty"><MessageSquare size={24}/><b>Start the conversation</b><p>Share a useful market observation or ask the group a question.</p></div>}</div>
              <form className="ng-send" onSubmit={sendMessage}><input value={draft} onChange={e => setDraft(e.target.value)} maxLength={3000} placeholder="Write a message…" /><button disabled={busy || !draft.trim()} aria-label="Send message"><Send size={15}/></button></form>
            </> : <div className="ng-empty"><MessageSquare size={24}/><b>No channel selected</b><p>Choose a channel to start chatting.</p></div>}
          </main>
        </div>
        {manage && manager && <section className="ng-manage">
          <div className="ng-manage-head"><h4><ShieldCheck size={15}/> Community management</h4><button onClick={() => setManage(false)}><X size={14}/></button></div>
          <form className="ng-invite" onSubmit={inviteMember}><input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="Invite member by email"/><button className="ng-primary"><UserPlus size={14}/> Invite</button></form>
          <div className="ng-member-list">{members.map(member => <div key={member.user_id}><span className="ng-avatar">{initials(member.profile?.display_name)}</span><b>{member.profile?.display_name || 'Member'} {member.profile?.is_verified && <span className="ng-verified"><Check size={9}/></span>}</b><small>{member.role}</small>{role === 'owner' && member.role !== 'owner' && <select value={member.role} onChange={e => updateRole(member.user_id, e.target.value)}><option value="member">Member</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select>}{manager && member.user_id !== user.id && member.role !== 'owner' && <button className="ng-remove" onClick={() => removeMember(member.user_id)} aria-label="Remove member"><Trash2 size={13}/></button>}</div>)}</div>
        </section>}
      </div>}
    </section>
  )
}
