import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase.js'\nimport './community-groups.css'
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
 async function inviteMember(e){e.preventDefault();const email=inviteEmail.trim().toLowerCase();if(!email)return;const r=await supabase.rpc('create_community_invite',{target_community:selected.id,target_email:email});if(r.error)setError(r.error.message);else{setInviteEmail('');setNotice('Invitation sent.')}}
