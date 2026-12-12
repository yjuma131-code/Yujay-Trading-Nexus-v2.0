import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { Users, Plus, Search, Lock, Globe, Send, Hash, ShieldCheck, UserPlus, MessageSquare, X, Check, Settings, Trash2 } from 'lucide-react'

const STARTER_CHANNELS = ['General chat', 'Forex', 'Gold', 'Crypto', 'Stock market', 'Beginners', 'Trading psychology']
const slugify = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
const ago = value => { const n=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/1000)); return n<60?'Just now':n<3600?Math.floor(n/60)+'m ago':n<86400?Math.floor(n/3600)+'h ago':new Date(value).toLocaleDateString() }

export default function CommunityGroups({ user }) {
 const [groups,setGroups]=useState([]),[mine,setMine]=useState([]),[selected,setSelected]=useState(null),[members,setMembers]=useState([]),[channels,setChannels]=useState([]),[activeChannel,setActiveChannel]=useState(null),[messages,setMessages]=useState([])
 const [profile,setProfile]=useState(null),[query,setQuery]=useState(''),[showCreate,setShowCreate]=useState(false),[groupName,setGroupName]=useState(''),[description,setDescription]=useState(''),[category,setCategory]=useState('Forex'),[visibility,setVisibility]=useState('public')
 const [channelName,setChannelName]=useState(''),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[manage,setManage]=useState(false)
 const [inviteEmail,setInviteEmail]=useState('')

 async function refreshGroups(){
  const {data,error}=await supabase.from('communities').select('id,owner_id,name,slug,description,category,visibility,created_at').order('created_at',{ascending:false}).limit(100)
  if(error) throw error
  const {data:membership,error:memberError}=await supabase.from('community_members').select('community_id,role,status').eq('user_id',user.id).eq('status','active')
  if(memberError) throw memberError
  const roleMap=Object.fromEntries((membership||[]).map(m=>[m.community_id,m.role]))
  setGroups(data||[]); setMine(membership||[])
  if(selected){ const fresh=(data||[]).find(g=>g.id===selected.id); if(fresh)setSelected({...fresh,myRole:roleMap[fresh.id]||null}) }
 }
 async function refreshChannels(groupId){
  const {data,error}=await supabase.from('community_channels').select('id,community_id,name,description,channel_type,is_private,created_at').eq('community_id',groupId).order('created_at')
  if(error) throw error
  setChannels(data||[])
  if(activeChannel){const current=(data||[]).find(c=>c.id===activeChannel.id);setActiveChannel(current||null)}
 }
 async function refreshMessages(channelId){
  const {data,error}=await supabase.from('channel_messages').select('id,author_id,body,created_at').eq('channel_id',channelId).order('created_at',{ascending:true}).limit(150)
  if(error) throw error
  const ids=[...new Set((data||[]).map(m=>m.author_id))]
  const people=ids.length?await supabase.from('community_profiles').select('id,display_name,is_verified,role').in('id',ids):{data:[],error:null}
  if(people.error)throw people.error
  const byId=Object.fromEntries((people.data||[]).map(p=>[p.id,p]))
  setMessages((data||[]).map(m=>({...m,profile:byId[m.author_id]})))
 }
 useEffect(()=>{let live=true;(async()=>{try{
  const p=await supabase.from('community_profiles').select('id,display_name,role,is_verified').eq('id',user.id).single()
  if(p.error)throw p.error;if(live)setProfile(p.data)
  await refreshGroups()
 }catch(e){if(live)setError(e.message)}})();return()=>{live=false}},[user.id])
 useEffect(()=>{if(!selected)return;let live=true;(async()=>{try{
  await refreshChannels(selected.id)
  const m=await supabase.from('community_members').select('user_id,role,status,joined_at').eq('community_id',selected.id).eq('status','active')
  if(m.error)throw m.error
  const ids=(m.data||[]).map(x=>x.user_id)
  const people=ids.length?await supabase.from('community_profiles').select('id,display_name,is_verified').in('id',ids):{data:[],error:null}
  if(people.error)throw people.error
  const names=Object.fromEntries((people.data||[]).map(x=>[x.id,x]))
  if(live)setMembers((m.data||[]).map(x=>({...x,profile:names[x.user_id]})))
 }catch(e){setError(e.message)}})();return()=>{live=false}},[selected?.id])
 useEffect(()=>{if(!activeChannel)return;refreshMessages(activeChannel.id).catch(e=>setError(e.message))
  const sub=supabase.channel('nexus-chat-'+activeChannel.id).on('postgres_changes',{event:'*',schema:'public',table:'channel_messages',filter:'channel_id=eq.'+activeChannel.id},()=>refreshMessages(activeChannel.id).catch(e=>setError(e.message))).subscribe()
  return()=>{supabase.removeChannel(sub)}
 },[activeChannel?.id])
 const visibleGroups=useMemo(()=>groups.filter(g=>g.name.toLowerCase().includes(query.toLowerCase())||g.description.toLowerCase().includes(query.toLowerCase())||g.category.toLowerCase().includes(query.toLowerCase())),[groups,query])
 const role=selected?.myRole||mine.find(m=>m.community_id===selected?.id)?.role
 const manager=['owner','admin','moderator'].includes(role)
 async function createGroup(e){e.preventDefault();if(busy)return;setBusy(true);setError('')
  try{
   const slug=slugify(groupName)+'-'+Math.random().toString(36).slice(2,7)
   const created=await supabase.from('communities').insert({owner_id:user.id,name:groupName.trim(),slug,description:description.trim(),category,visibility}).select().single()
   if(created.error)throw created.error
   for(const name of STARTER_CHANNELS){const ch=await supabase.from('community_channels').insert({community_id:created.data.id,name,channel_type:name==='General chat'?'chat':'ideas',created_by:user.id});if(ch.error)throw ch.error}
   setGroupName('');setDescription('');setShowCreate(false);setNotice('Your community has been created.');await refreshGroups()
   setSelected({...created.data,myRole:'owner'})
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 async function joinGroup(group){setError('');const result=await supabase.from('community_members').insert({community_id:group.id,user_id:user.id,role:'member',status:'active'})
  if(result.error){setError(result.error.message);return}
  await refreshGroups();setSelected({...group,myRole:'member'});setNotice('You joined '+group.name+'.')
 }
 async function leaveGroup(){if(!selected)return;const r=await supabase.from('community_members').delete().eq('community_id',selected.id).eq('user_id',user.id);if(r.error){setError(r.error.message);return}setSelected(null);setActiveChannel(null);await refreshGroups()}
 async function createChannel(e){e.preventDefault();if(!channelName.trim())return;const r=await supabase.from('community_channels').insert({community_id:selected.id,name:channelName.trim(),created_by:user.id});if(r.error)setError(r.error.message);else{setChannelName('');await refreshChannels(selected.id)}}
 async function sendMessage(e){e.preventDefault();const body=draft.trim();if(!body||!activeChannel)return;setBusy(true);const r=await supabase.from('channel_messages').insert({channel_id:activeChannel.id,author_id:user.id,body});if(r.error)setError(r.error.message);else{setDraft('');await refreshMessages(activeChannel.id)}setBusy(false)}
 async function inviteMember(e){e.preventDefault();const email=inviteEmail.trim().toLowerCase();if(!email)return;const found=await supabase.from('community_profiles').select('id').eq('email',email).maybeSingle();if(found.error){setError(found.error.message);return}if(!found.data){setError('That account does not have a community profile yet. Ask them to sign in first.');return}
  const r=await supabase.from('community_invites').insert({community_id:selected.id,invited_user_id:found.data.id,invited_by:user.id});if(r.error)setError(r.error.message);else{setInviteEmail('');setNotice('Invitation sent.')}
 }
 async function changeMemberRole(member,newRole){const r=await supabase.from('community_members').update({role:newRole}).eq('community_id',selected.id).eq('user_id',member.user_id);if(r.error)setError(r.error.message);else setMembers(current=>current.map(m=>m.user_id===member.user_id?{...m,role:newRole}:m))}
 async function removeMember(member){const r=await supabase.from('community_members').delete().eq('community_id',selected.id).eq('user_id',member.user_id);if(r.error)setError(r.error.message);else setMembers(current=>current.filter(m=>m.user_id!==member.user_id))}
 if(!user?.id)return null
 return <section className="nexus-groups">
  <header className="ng-heading"><div><span className="ng-eyebrow">TRADING NETWORK</span><h2>Communities and channels</h2><p>Create a trading space, meet other traders and discuss markets in real time.</p></div><button className="ng-primary" onClick={()=>setShowCreate(v=>!v)}><Plus size={16}/> Create community</button></header>
  {error&&<div className="ng-alert error">{error}<button onClick={()=>setError('')}><X size={14}/></button></div>}{notice&&<div className="ng-alert success">{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
  {selected?<div className="ng-workspace">
   <div className="ng-workspace-head"><button className="ng-back" onClick={()=>{setSelected(null);setActiveChannel(null)}}>All communities</button><div className="ng-group-title"><div className="ng-group-icon">{selected.name.slice(0,1).toUpperCase()}</div><div><h3>{selected.name}</h3><p>{selected.description||selected.category+' community'} · {selected.visibility==='private'?'Private':'Public'} · {members.length} members</p></div></div><div className="ng-group-tools">{manager&&<button onClick={()=>setManage(v=>!v)}><Settings size={15}/> Manage</button>}{role!=='owner'&&<button onClick={leaveGroup}>Leave</button>}</div></div>
   <div className="ng-room-layout"><aside className="ng-channel-list"><b>CHANNELS</b>{channels.map(ch=><button key={ch.id} className={activeChannel?.id===ch.id?'active':''} onClick={()=>setActiveChannel(ch)}><Hash size={14}/>{ch.name}</button>)}{manager&&<form onSubmit={createChannel} className="ng-inline-create"><input value={channelName} onChange={e=>setChannelName(e.target.value)} placeholder="New channel name" maxLength={40}/><button disabled={!channelName.trim()}><Plus size={14}/></button></form>}<div className="ng-member-shortcut"><Users size={15}/><span>{members.length} members</span><button onClick={()=>setManage(v=>!v)}>View</button></div></aside>
    <main className="ng-chat"><div className="ng-chat-title"><div><b>{activeChannel?.name||'Choose a channel'}</b><small>{activeChannel?.description||'Community discussion space'}</small></div><span>Live discussion</span></div>{activeChannel?<><div className="ng-messages">{messages.map(msg=><article className="ng-message" key={msg.id}><span className="ng-avatar">{(msg.profile?.display_name||'T').slice(0,1).toUpperCase()}</span><div><b>{msg.profile?.display_name||'Trader'} {msg.profile?.is_verified&&<span className="ng-verified" title="Verified profile"><Check size={10}/></span>}</b><small>{ago(msg.created_at)}</small><p>{msg.body}</p></div></article>)}</div><form className="ng-send" onSubmit={sendMessage}><input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} placeholder={'Message #'+activeChannel.name}/><button disabled={!draft.trim()||busy}><Send size={16}/></button></form></>:<div className="ng-empty"><MessageSquare size={28}/><b>Select a channel to join the conversation</b><p>Choose a channel on the left to view messages and chat with members.</p></div>}</main>
   </div>
   {manage&&manager&&<section className="ng-manage"><div className="ng-manage-head"><h4>Community management</h4><button onClick={()=>setManage(false)}><X size={15}/></button></div><form className="ng-invite" onSubmit={inviteMember}><input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="Member email address"/><button><UserPlus size={14}/> Invite member</button></form><div className="ng-member-list">{members.map(m=><div key={m.user_id}><span className="ng-avatar">{(m.profile?.display_name||'T').slice(0,1).toUpperCase()}</span><b>{m.profile?.display_name||'Member'} {m.profile?.is_verified&&<span className="ng-verified"><Check size={10}/></span>}</b><small>{m.role}</small>{m.role!=='owner'&&role==='owner'&&<><select value={m.role} onChange={e=>changeMemberRole(m,e.target.value)}><option value="member">Member</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select><button className="ng-remove" onClick={()=>removeMember(m)} title="Remove member"><Trash2 size={14}/></button></>}</div>)}</div></section>}
  </div>:<>
   <div className="ng-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search communities by name or topic"/></div>
   <div className="ng-group-grid">{visibleGroups.map(group=>{const member=mine.find(m=>m.community_id===group.id);return <article className="ng-group-card" key={group.id}><div className="ng-card-top"><span className="ng-group-icon">{group.name.slice(0,1).toUpperCase()}</span><span className="ng-visibility">{group.visibility==='private'?<Lock size={12}/>:<Globe size={12}/>} {group.visibility}</span></div><h3>{group.name}</h3><p>{group.description||'A place to share market ideas and learn together.'}</p><div className="ng-card-meta"><span>{group.category}</span><span>{member?member.role:'Open to join'}</span></div><button className={member?'ng-secondary':'ng-primary'} onClick={()=>member?setSelected({...group,myRole:member.role}):group.visibility==='public'?joinGroup(group):setNotice('This is a private community. Ask an owner for an invitation.')}>{member?'Open community':group.visibility==='public'?'Join community':'Request invitation'}</button></article>})}{!visibleGroups.length&&<div className="ng-empty"><Users size={26}/><b>No communities found</b><p>Create the first group or try a different search.</p></div>}</div>
  </>}
 </section>
}
