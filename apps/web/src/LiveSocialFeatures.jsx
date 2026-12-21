import React, { useEffect, useMemo, useState } from 'react';

function Notice({ children }) { return children ? <p className="live-feature-notice" role="status">{children}</p> : null; }
function Empty({ title, body }) { return <div className="live-feature-empty"><strong>{title}</strong><p>{body}</p></div>; }
function businessSchemaMessage(error) { const message = error?.message || ''; if (/business_type.*does not exist|column .*business_type.*does not exist/i.test(message)) return 'Business profile database is not upgraded yet. Apply supabase/migrations/20261126121500_business_profile_and_private_documents.sql and 20261126143000_ofsocio_discover_events_profile.sql in Supabase SQL Editor, then reload this page.'; return message || 'Business profile could not be loaded.'; }

export function LiveMessagesView({ supabase, user, onNotice }) {
  const [conversations,setConversations]=useState([]);
  const [selected,setSelected]=useState('');
  const [messages,setMessages]=useState([]);
  const [draft,setDraft]=useState('');
  const [username,setUsername]=useState('');
  const [peer,setPeer]=useState(null);
  const [busy,setBusy]=useState(false);
  const [searchBusy,setSearchBusy]=useState(false);
  const [error,setError]=useState('');
  const loadConversations=async()=>{
    if(!supabase||!user?.id)return;
    const {data:members,error:memberError}=await supabase.from('conversation_members').select('conversation_id').eq('user_id',user.id);
    if(memberError)throw memberError;
    const ids=[...new Set((members||[]).map(x=>x.conversation_id))];
    if(!ids.length){setConversations([]);setSelected('');return;}
    const {data:allMembers,error:allError}=await supabase.from('conversation_members').select('conversation_id,user_id').in('conversation_id',ids);
    if(allError)throw allError;
    const otherIds=[...new Set((allMembers||[]).filter(x=>x.user_id!==user.id).map(x=>x.user_id))];
    const {data:profiles,error:profileError}=otherIds.length?await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',otherIds):{data:[],error:null};
    if(profileError)throw profileError;
    const profileMap=new Map((profiles||[]).map(p=>[p.id,p]));
    const peerMap=new Map((allMembers||[]).filter(x=>x.user_id!==user.id).map(x=>[x.conversation_id,profileMap.get(x.user_id)]));
    const {data:latest,error:latestError}=await supabase.from('messages').select('id,conversation_id,body,created_at,sender_id').in('conversation_id',ids).order('created_at',{ascending:false}).limit(100);
    if(latestError)throw latestError;
    const lastMap=new Map();(latest||[]).forEach(m=>{if(!lastMap.has(m.conversation_id))lastMap.set(m.conversation_id,m);});
    const rows=ids.map(id=>({id,peer:peerMap.get(id)||{},last:lastMap.get(id)})).sort((a,b)=>new Date(b.last?.created_at||0)-new Date(a.last?.created_at||0));
    setConversations(rows);if(!selected&&rows[0])setSelected(rows[0].id);
  };
  useEffect(()=>{loadConversations().catch(e=>setError(e.message));},[supabase,user?.id]);
  useEffect(()=>{
    if(!selected||!supabase)return;
    let active=true;
    const load=async()=>{const {data,error}=await supabase.from('messages').select('id,conversation_id,sender_id,body,created_at').eq('conversation_id',selected).order('created_at',{ascending:true}).limit(300);if(error)throw error;if(active)setMessages(data||[]);};
    load().catch(e=>setError(e.message));
    const channel=supabase.channel(`ofsocio-chat-${selected}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:`conversation_id=eq.${selected}`},payload=>{if(active)setMessages(prev=>prev.some(m=>m.id===payload.new.id)?prev:[...prev,payload.new]);}).subscribe();
    return()=>{active=false;supabase.removeChannel(channel);};
  },[selected,supabase]);
  const active=conversations.find(c=>c.id===selected);
  async function findPerson(e){e.preventDefault();setSearchBusy(true);setError('');try{const name=username.trim().replace(/^@/,'').toLowerCase();if(!name)throw new Error('Enter a username.');const {data,error}=await supabase.from('profiles').select('id,username,display_name,avatar_url').eq('username',name).maybeSingle();if(error)throw error;if(!data)throw new Error('No member found with that username.');if(data.id===user.id)throw new Error('You cannot start a conversation with yourself.');setPeer(data);}catch(e){setError(e.message);}finally{setSearchBusy(false);}}
  async function startChat(){if(!peer)return;setBusy(true);try{const {data,error}=await supabase.rpc('start_ofsocio_direct_conversation',{p_other_user_id:peer.id});if(error)throw error;await loadConversations();setSelected(data);setPeer(null);setUsername('');}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function send(e){e.preventDefault();if(!draft.trim()||!selected)return;setBusy(true);try{const {data,error}=await supabase.from('messages').insert({conversation_id:selected,sender_id:user.id,body:draft.trim()}).select('id,conversation_id,sender_id,body,created_at').single();if(error)throw error;setMessages(prev=>prev.some(m=>m.id===data.id)?prev:[...prev,data]);setDraft('');}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <><div className="view-heading"><div><div className="eyebrow">REAL CONVERSATIONS</div><h1>Messages</h1><p>Private conversations between Ofsocio members.</p></div><button className="button primary" type="button" onClick={()=>{setPeer(null);setUsername('');setError('');document.getElementById('ofsocio-new-chat')?.scrollIntoView({behavior:'smooth'});}}>＋ New message</button></div>
    <form id="ofsocio-new-chat" className="live-feature-form panel" onSubmit={findPerson}><label>Start a conversation by username<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter username" maxLength={30}/></label><button className="button outline" disabled={searchBusy}>{searchBusy?'Searching…':'Find member'}</button>{peer&&<div className="live-feature-result"><strong>{peer.display_name||peer.username}</strong><span>@{peer.username}</span><button type="button" className="button primary" onClick={startChat} disabled={busy}>{busy?'Opening…':'Message'}</button></div>}</form><Notice>{error}</Notice>
    <div className={`live-message-layout panel ${active ? 'has-active' : 'no-active'}`}><aside className="live-message-list"><h2>Your conversations</h2>{conversations.length?conversations.map(c=><button key={c.id} className={`live-conversation ${selected===c.id?'active':''}`} onClick={()=>setSelected(c.id)}><strong>{c.peer?.display_name||c.peer?.username||'Ofsocio member'}</strong><span>{c.last?.body||'Conversation started'}</span></button>):<Empty title="No conversations yet" body="Find a member by username above to start a private conversation."/>}</aside><section className="live-chat"><header><button className="mobile-chat-back" type="button" onClick={()=>{setSelected('');setMessages([]);}} aria-label="Back to conversations">‹</button><strong>{active?.peer?.display_name||active?.peer?.username||'Select a conversation'}</strong></header><div className="live-chat-history">{messages.map(m=><article className={`live-chat-bubble ${m.sender_id===user.id?'mine':''}`} key={m.id}><p>{m.body}</p><time>{new Date(m.created_at).toLocaleString()}</time></article>)}{active&&!messages.length&&<Empty title="Conversation started" body="Send the first message to begin."/>}</div><form className="live-chat-compose" onSubmit={send}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={active?'Write a message…':'Choose a conversation first'} disabled={!active||busy} maxLength={5000}/><button className="button primary" disabled={!active||!draft.trim()||busy}>Send</button></form></section></div></>;
}

export function LiveGroupsView({supabase,user,onNotice,initialSearch='',onSearchSeedConsumed}) {
 const groupCategories=[['business','Business & entrepreneurship'],['marketplace','Shopping & marketplace'],['services','Professional services'],['education','Education & learning'],['technology','Technology'],['health','Health & wellness'],['creators','Creators & media'],['nonprofit','Non-profit & community'],['food','Food & hospitality'],['fashion','Fashion & beauty'],['agriculture','Agriculture'],['entertainment','Entertainment'],['sports','Sports & fitness'],['travel','Travel & local discovery'],['general','General community']];
 const [groups,setGroups]=useState([]),[joined,setJoined]=useState([]),[requests,setRequests]=useState([]),[query,setQuery]=useState(''),[name,setName]=useState(''),[description,setDescription]=useState(''),[category,setCategory]=useState('general'),[visibility,setVisibility]=useState('public'),[creating,setCreating]=useState(false),[busy,setBusy]=useState(''),[error,setError]=useState('');
 const load=async()=>{const {data,error}=await supabase.from('groups').select('id,owner_id,name,description,category,visibility,created_at').or(`visibility.eq.public,owner_id.eq.${user.id}`).order('created_at',{ascending:false}).limit(100);if(error)throw error;setGroups(data||[]);const {data:m,error:me}=await supabase.from('group_members').select('group_id,status').eq('user_id',user.id);if(me)throw me;setJoined(m||[]);
 const owned=(data||[]).filter(g=>g.owner_id===user.id).map(g=>g.id);
 if(owned.length){const {data:r,error:re}=await supabase.from('group_members').select('group_id,user_id,role,status,created_at').in('group_id',owned).eq('status','pending');if(re)throw re;setRequests(r||[]);}else setRequests([]);
};
 useEffect(()=>{load().catch(e=>setError(e.message));},[supabase,user?.id]);
 useEffect(()=>{if(initialSearch){setQuery(initialSearch);onSearchSeedConsumed?.('');}},[initialSearch]);
 const filtered=useMemo(()=>groups.filter(g=>`${g.name} ${g.description||''} ${groupCategories.find(c=>c[0]===g.category)?.[1]||'General community'}`.toLowerCase().includes(query.toLowerCase())),[groups,query]);
 async function create(e){e.preventDefault();if(!name.trim())return;setCreating(true);setError('');try{const {data,error}=await supabase.from('groups').insert({owner_id:user.id,name:name.trim(),description:description.trim()||null,category,visibility}).select('id,owner_id,name,description,category,visibility,created_at').single();if(error)throw error;setGroups(g=>[data,...g]);setName('');setDescription('');setCategory('general');setVisibility('public');onNotice?.('Your group was created and saved.');}catch(e){setError(e.message);}finally{setCreating(false);}}
 async function join(g){setBusy(g.id);setError('');try{const status=g.visibility==='public'?'active':'pending';const {error}=await supabase.from('group_members').insert({group_id:g.id,user_id:user.id,role:'member',status});if(error)throw error;setJoined(m=>[...m,{group_id:g.id,status}]);onNotice?.(status==='active'?'You joined the group.':'Your join request was sent.');}catch(e){setError(e.message);}finally{setBusy('');}}
 async function reviewRequest(r,approve){
  setBusy(r.user_id);setError('');
  try{
    if(approve){
      const {error}=await supabase.from('group_members').update({status:'active'}).eq('group_id',r.group_id).eq('user_id',r.user_id);
      if(error)throw error;
    }else{
      const {error}=await supabase.from('group_members').delete().eq('group_id',r.group_id).eq('user_id',r.user_id);
      if(error)throw error;
    }
    setRequests(prev=>prev.filter(x=>x.user_id!==r.user_id||x.group_id!==r.group_id));
    onNotice?.(approve?'Member request approved.':'Member request declined.');
  }catch(e){setError(e.message);}finally{setBusy('');}
 }
 return <><div className="view-heading"><div><div className="eyebrow">COMMUNITY, BUILT TOGETHER</div><h1>Groups</h1><p>Discover real communities, join discussions and create your own circle.</p></div></div><form className="live-feature-form panel" onSubmit={create}><h2>Create a group</h2><label>Group name<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} required placeholder="e.g. Aba Creators Network"/></label><label>Group category<select value={category} onChange={e=>setCategory(e.target.value)} required>{groupCategories.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} placeholder="What is this group about?"/></label><label>Membership<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="public">Public — anyone can join</option><option value="private">Private — members by approval</option><option value="hidden">Hidden — invite-only discovery</option></select></label><button className="button primary" disabled={creating||!name.trim()}>{creating?'Creating…':'Create group'}</button><p className="live-feature-note">Public groups are enabled. Private group invitations and request-to-join flows will be enabled after the invite and moderation workflow is complete.</p></form><Notice>{error}</Notice>{requests.length>0&&<section className="panel live-feature-form"><h2>Group join requests ({requests.length})</h2>{requests.map(r=><div className="live-feature-result" key={`${r.group_id}-${r.user_id}`}><strong>Member request</strong><span>{r.user_id.slice(0,8)}…</span><button className="button outline" disabled={busy===r.user_id} onClick={()=>reviewRequest(r,false)}>Decline</button><button className="button primary" disabled={busy===r.user_id} onClick={()=>reviewRequest(r,true)}>Approve</button></div>)}</section>}<div className="live-feature-toolbar"><h2>Discover groups</h2><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search groups by name or topic"/></div><div className="live-feature-grid">{filtered.map(g=>{const membership=joined.find(m=>m.group_id===g.id);const isOwner=g.owner_id===user.id;return <article className="live-feature-card panel" key={g.id}><span className="live-feature-kicker">{groupCategories.find(c=>c[0]===g.category)?.[1]||'General community'} · {g.visibility==='public'?'PUBLIC':'PRIVATE'}</span><h3>{g.name}</h3><p>{g.description||'A community for people with shared interests.'}</p><button className="button outline" disabled={isOwner||!!membership||busy===g.id} onClick={()=>join(g)}>{isOwner?'You own this group':membership?membership.status==='pending'?'Request pending':'Joined':busy===g.id?'Joining…':g.visibility==='private'?'Request to join':'Join group'}</button></article>;})}{!filtered.length&&<Empty title="No groups found" body="Try another search, or create the first group for this topic."/>}</div></>;
}

export function LiveBusinessView({supabase,user,onNotice}) {
 const blank={name:'',description:'',website_url:'',country_code:'NG',business_type:'other',registration_status:'unregistered',registration_number:'',contact_email:'',contact_phone:'',address_line:'',city:'',state_region:'',postal_code:''};
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank);
  const [editingBusiness, setEditingBusiness] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [promotionOpen, setPromotionOpen] = useState(false);
  const [promotionHistory, setPromotionHistory] = useState([]);
  const [promotion, setPromotion] = useState({
    objective: 'website_visits',
    offer: '',
    budget: '',
    currency: 'NGN',
    duration: '7',
    audience: 'Nigeria'
  });
  const [creativeFiles, setCreativeFiles] = useState([]);
 const load=async()=>{const {data,error}=await supabase.from('businesses').select('id,owner_id,name,description,website_url,country_code,status,business_type,registration_status,registration_number,contact_email,contact_phone,address_line,city,state_region,postal_code,created_at').order('created_at',{ascending:false}).limit(100);if(error)throw error;setItems(data||[]);};
 useEffect(()=>{load().catch(e=>setError(businessSchemaMessage(e)));},[supabase,user?.id]);
 useEffect(()=>{let active=true;supabase.from('ad_campaigns').select('id,title,budget,currency,status,duration_days,estimated_reach_low,estimated_reach_high,created_at').eq('advertiser_id',user.id).order('created_at',{ascending:false}).limit(20).then(({data,error})=>{if(!active)return;if(!error)setPromotionHistory(data||[]);});return()=>{active=false;};},[supabase,user?.id]);
 useEffect(()=>{if(!selected?.id){setDocuments([]);return;}let active=true;supabase.from('business_documents').select('id,business_id,file_name,content_type,file_size,created_at,storage_path').eq('business_id',selected.id).order('created_at',{ascending:false}).then(({data,error})=>{if(!active)return;if(error){setError(error.message);return;}setDocuments(data||[]);});return()=>{active=false;};},[supabase,selected?.id]);
 const update=e=>setForm(current=>({...current,[e.target.name]:e.target.name==='country_code'?e.target.value.toUpperCase():e.target.value}));
 async function create(e){
  e.preventDefault();setBusy(true);setError('');setNotice('');
  try{
   if(form.website_url&&!/^https?:\/\/.+/i.test(form.website_url))throw new Error('Website must start with https:// or http://');
   if(form.contact_email&&!/^\S+@\S+\.\S+$/.test(form.contact_email))throw new Error('Enter a valid business email.');
   if(form.registration_status==='registered'&&!form.registration_number.trim())throw new Error('Enter the business registration number or select Not registered.');
   const payload={owner_id:user.id,name:form.name.trim(),description:form.description.trim()||null,website_url:form.website_url.trim()||null,country_code:form.country_code.trim()||'NG',business_type:form.business_type,registration_status:form.registration_status,registration_number:form.registration_status==='registered'?form.registration_number.trim():null,contact_email:form.contact_email.trim()||null,contact_phone:form.contact_phone.trim()||null,address_line:form.address_line.trim()||null,city:form.city.trim()||null,state_region:form.state_region.trim()||null,postal_code:form.postal_code.trim()||null,status:editingBusiness?.status||'draft'};
   let data;
   if(editingBusiness){
    const {data:updated,error}=await supabase.from('businesses').update(payload).eq('id',editingBusiness.id).eq('owner_id',user.id).select().single();
    if(error)throw error;
    data=updated;setItems(prev=>prev.map(item=>item.id===data.id?data:item));setSelected(data);
    setNotice('Your saved business details have been updated.');
    onNotice?.('Business details updated.');
   }else{
    const {data:created,error}=await supabase.from('businesses').insert(payload).select().single();
    if(error)throw error;
    data=created;setItems(prev=>[data,...prev]);setSelected(data);
    setNotice('Business page saved as a private draft. Add documents, review your details, then publish when ready.');
    onNotice?.('Business page created as a draft.');
   }
   setForm(blank);setEditingBusiness(null);
  }catch(e){setError(businessSchemaMessage(e)||'Business page could not be saved.');}
  finally{setBusy(false);}
 }
 function editSavedBusiness(b){
  setEditingBusiness(b);setForm({...blank,...b,registration_number:b.registration_number||'',contact_email:b.contact_email||'',contact_phone:b.contact_phone||'',website_url:b.website_url||'',address_line:b.address_line||'',city:b.city||'',state_region:b.state_region||'',postal_code:b.postal_code||'',description:b.description||''});
  setSelected(b);setPromotionOpen(false);setError('');setNotice('');
  window.scrollTo({top:0,behavior:'smooth'});
 }
 function cancelBusinessEdit(){setEditingBusiness(null);setForm(blank);setError('');setNotice('Editing cancelled. Your saved business was not changed.');}
 async function uploadDocument(e){e.preventDefault();if(!selected||!uploadFile||uploadBusy)return;setUploadBusy(true);setError('');setNotice('');try{if(uploadFile.size>15*1024*1024)throw new Error('Choose a file smaller than 15 MB.');const safeName=uploadFile.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=`${user.id}/${selected.id}/${Date.now()}-${safeName}`;const {error:uploadError}=await supabase.storage.from('business-documents').upload(path,uploadFile,{contentType:uploadFile.type||'application/octet-stream',upsert:false});if(uploadError)throw uploadError;const {data,error:recordError}=await supabase.from('business_documents').insert({business_id:selected.id,owner_id:user.id,file_name:uploadFile.name,storage_path:path,content_type:uploadFile.type||'application/octet-stream',file_size:uploadFile.size}).select('id,business_id,file_name,content_type,file_size,created_at,storage_path').single();if(recordError){await supabase.storage.from('business-documents').remove([path]);throw recordError;}setDocuments(prev=>[data,...prev]);setUploadFile(null);e.target.reset();setNotice('Document uploaded to your private business storage. Only you can access it.');}catch(e){setError(e.message||'Document upload failed. Apply the business-document migration and check storage permissions.');}finally{setUploadBusy(false);}}
 async function downloadDocument(doc){try{const {data,error}=await supabase.storage.from('business-documents').createSignedUrl(doc.storage_path,60);if(error)throw error;window.open(data.signedUrl,'_blank','noopener,noreferrer');}catch(e){setError(e.message||'Unable to open this private document.');}}
 async function shareBusiness(b){
  const address=[b.address_line,b.city,b.state_region,b.postal_code,b.country_code].filter(Boolean).join(', ');
  const text=[b.name,b.description,b.website_url,`Email: ${b.contact_email||'—'}`,`Phone: ${b.contact_phone||'—'}`,address?`Address: ${address}`:''].filter(Boolean).join('\n');
  try{
   if(navigator.share){const shareData={title:b.name,text};if(b.website_url)shareData.url=b.website_url;await navigator.share(shareData);return;}
   if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);setNotice('Business contact card copied. Share it with members or externally.');return;}
   const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();const copied=document.execCommand('copy');area.remove();if(!copied)throw new Error('Could not copy business details. Please copy the contact details manually.');setNotice('Business contact card copied. Share it with members or externally.');
  }catch(e){if(e.name!=='AbortError')setError(e.message||'Business profile could not be shared.');}
 }
 async function removeDocument(doc){
  if(!window.confirm(`Delete the private file "${doc.file_name}"?`))return;
  try{const {error:storageError}=await supabase.storage.from('business-documents').remove([doc.storage_path]);if(storageError)throw storageError;const {error:rowError}=await supabase.from('business_documents').delete().eq('id',doc.id).eq('owner_id',user.id);if(rowError)throw rowError;setDocuments(prev=>prev.filter(item=>item.id!==doc.id));setNotice('Private business document deleted.');}catch(e){setError(e.message||'Document could not be deleted.');}
 }
 async function publishBusiness(b){try{const next=b.status==='published'?'draft':'published';const {data,error}=await supabase.from('businesses').update({status:next}).eq('id',b.id).eq('owner_id',user.id).select().single();if(error)throw error;setItems(prev=>prev.map(x=>x.id===b.id?data:x));if(selected?.id===b.id)setSelected(data);setNotice(next==='published'?'Business page published. Public business details and contact links can now be shared.':'Business page returned to draft.');}catch(e){setError(e.message);}}
  function boost(b) {
    setSelected(b);
    setPromotionOpen(true);
    setCreativeFiles([]);
    setError('');
    setNotice('Choose your goal, budget and duration. Your request will be sent for review; it will not run until approved and paid.');

    window.requestAnimationFrame(() => {
      document.querySelector('.business-promotion-form')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
 const updatePromotion=e=>setPromotion(current=>({...current,[e.target.name]:e.target.value}));
 const cpm={NGN:2500,USD:2.5,GBP:2.0,EUR:2.3};
 const promoBudget=Number(promotion.budget)||0;
 const estimatedImpressions=promoBudget>0?(promoBudget/cpm[promotion.currency])*1000:0;
 const estimatedReachLow=Math.max(0,Math.floor(estimatedImpressions/2.5));
 const estimatedReachHigh=Math.max(0,Math.floor(estimatedImpressions/1.6));

  async function submitPromotion(event) {
    event.preventDefault();

    if (!selected || selected.owner_id !== user.id) return;

    const budget = Number(promotion.budget);

    if (!Number.isFinite(budget) || budget <= 0) {
      setError('Enter a campaign budget greater than zero.');
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm'
    ];

    if (creativeFiles.length < 1 || creativeFiles.length > 6) {
      setError('Select between 1 and 6 advertising creatives.');
      return;
    }

    for (const file of creativeFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError(`Unsupported creative format: ${file.name}`);
        return;
      }

      if (file.size <= 0 || file.size > 20 * 1024 * 1024) {
        setError(`${file.name} must be larger than 0 and no more than 20 MB.`);
        return;
      }
    }

    setBusy(true);
    setError('');
    setNotice('');

    const uploadedPaths = [];

    try {
      for (const file of creativeFiles) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniqueName = `${Date.now()}-${crypto.randomUUID()}-${safeName}`;
        const path = `${user.id}/${uniqueName}`;

        const { error: uploadError } = await supabase.storage
          .from('ad-creatives')
          .upload(path, file, {
            contentType: file.type,
            upsert: false
          });

        if (uploadError) throw uploadError;

        uploadedPaths.push(path);
      }

      const { data, error } = await supabase
        .from('ad_campaigns')
        .insert({
          advertiser_id: user.id,
          title: `${selected.name} · ${promotion.offer.trim() ||
            promotion.objective.replaceAll('_', ' ')
            }`,
          destination_url: selected.website_url || window.location.origin,
          budget,
          currency: promotion.currency,
          status: 'pending_review',
          objective: promotion.objective,
          audience: promotion.audience.trim() || 'Nigeria',
          duration_days: Number(promotion.duration),
          estimated_reach_low: estimatedReachLow,
          estimated_reach_high: estimatedReachHigh,
          creative_urls: uploadedPaths
        })
        .select(
          'id,title,budget,currency,status,duration_days,estimated_reach_low,estimated_reach_high,created_at'
        )
        .single();

      if (error) throw error;

      setPromotionOpen(false);
      setCreativeFiles([]);
      setPromotionHistory(prev => [data, ...prev]);

      setNotice(
        `Promotion request submitted for review (${data.id.slice(0, 8)}). Estimated reach: ${estimatedReachLow.toLocaleString()}–${estimatedReachHigh.toLocaleString()} people. This is an estimate, not a guarantee.`
      );

      onNotice?.('Promotion request submitted for review.');
    } catch (e) {
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from('ad-creatives')
          .remove(uploadedPaths);

        if (cleanupError) {
          setError(
            `${e.message || 'Campaign submission failed.'} Some uploaded creatives could not be removed. Please contact support.`
          );
        } else {
          setError(
            /column .* does not exist|schema cache/i.test(e.message || '')
              ? 'Promotion details migration is not applied yet. Check your Supabase campaign columns.'
              : e.message || 'Promotion request could not be submitted.'
          );
        }
      } else {
        setError(e.message || 'Promotion request could not be submitted.');
      }
    } finally {
      setBusy(false);
    }
  }

 const own=items.filter(b=>b.owner_id===user.id),publicItems=items.filter(b=>b.owner_id!==user.id&&b.status==='published');
 const field=(label,name,opts={})=><label className="business-detail-field" key={name}>{label}{opts.multiline?<textarea name={name} value={form[name]} onChange={update} maxLength={opts.maxLength||1000} placeholder={opts.placeholder||''}/>:<input name={name} type={opts.type||'text'} value={form[name]} onChange={update} required={!!opts.required} maxLength={opts.maxLength||160} placeholder={opts.placeholder||''}/>}</label>;
 return <>
  <div className="view-heading"><div><div className="eyebrow">BUSINESS, MADE DISCOVERABLE</div><h1>Business</h1><p>Build your business presence, share contact details, manage products and services, and promote your business with a reviewed campaign.</p></div></div>
  {error&&<div className="business-feedback error" role="alert">{error}</div>}{notice&&<div className="business-feedback success" role="status">{notice}</div>}
  <form className="business-complete-form panel" onSubmit={create}>
   <div className="business-complete-heading"><span className="eyebrow">{editingBusiness ? "EDIT SAVED BUSINESS" : "CREATE A BUSINESS PROFILE"}</span><h2>{editingBusiness ? `Edit ${editingBusiness.name}` : "Create your business page"}</h2><p>{editingBusiness ? "Update the details of your existing business page. Your saved listing remains in place." : "New pages are saved as drafts and are not public until you publish them."}</p></div>
   <div className="business-detail-grid">
    {field('Business name','name',{required:true,placeholder:'Your business or organisation'})}
    <label className="business-detail-field">Type of business<select name="business_type" value={form.business_type} onChange={update}><option value="retail">Retail / shop</option><option value="professional_services">Professional services</option><option value="technology">Technology</option><option value="food_hospitality">Food and hospitality</option><option value="health">Health and wellness</option><option value="education">Education</option><option value="manufacturing">Manufacturing</option><option value="agriculture">Agriculture</option><option value="nonprofit">Non-profit / community organisation</option><option value="other">Other</option></select></label>
    <label className="business-detail-field">Business registration<select name="registration_status" value={form.registration_status} onChange={update}><option value="unregistered">Unregistered business</option><option value="registered">Registered business</option></select></label>
    {form.registration_status==='registered'&&field('Registration number','registration_number',{required:true,placeholder:'CAC or applicable registration number'})}
    {field('Business email','contact_email',{type:'email',placeholder:'contact@example.com'})}{field('Business phone','contact_phone',{type:'tel',placeholder:'+234…'})}
    {field('Website or external business link','website_url',{type:'url',placeholder:'https://example.com'})}{field('Country code','country_code',{required:true,maxLength:2,placeholder:'NG'})}
    {field('Street address','address_line',{placeholder:'Street and building'})}{field('City','city',{placeholder:'City'})}{field('State / region','state_region',{placeholder:'State or region'})}{field('Postal code','postal_code',{placeholder:'Postal code (if applicable)'})}
    {field('About your business','description',{multiline:true,maxLength:1500,placeholder:'Describe your products, services or mission'})}
   </div>
   <div className="business-complete-actions"><p>Registered businesses can add their registration documents after creating the draft. Uploads are private to the owner.</p><button className="button primary" disabled={busy||!form.name.trim()}>{busy?'Saving…':editingBusiness?'Save business changes':'Save business draft'}</button>{editingBusiness&&<button type="button" className="button outline" onClick={cancelBusinessEdit} disabled={busy}>Cancel edit</button>}</div>
  </form>
  {selected&&selected.owner_id===user.id&&<section className="business-owner-panel panel"><div className="business-owner-head"><div><span className="eyebrow">YOUR BUSINESS WORKSPACE</span><h2>{selected.name}</h2><p>{selected.status==='published'?'Published business page':'Draft · not public'}</p></div><button type="button" className="button outline" onClick={()=>setSelected(null)}>Close workspace</button></div>
   <div className="business-owner-actions"><button type="button" className="button outline" onClick={()=>editSavedBusiness(selected)}>Edit business profile</button><button type="button" className="button outline" onClick={()=>shareBusiness(selected)}>Share with others / external ↗</button><button type="button" className="button outline" onClick={()=>boost(selected)}>Boost business</button><button type="button" className="button primary" onClick={()=>publishBusiness(selected)}>{selected.status==='published'?'Unpublish':'Publish business'}</button></div>
   <div className="business-contact-preview"><strong>Contact and location</strong><p>{selected.contact_email||'Email not added'} · {selected.contact_phone||'Phone not added'}</p><p>{[selected.address_line,selected.city,selected.state_region,selected.postal_code,selected.country_code].filter(Boolean).join(', ')||'Business address not added'}</p><p>{selected.website_url||'Website not added'}</p></div>
   <div className="business-document-section"><div><h3>Business files and supporting documents</h3><p>Private owner-only storage. Add registration papers, brochures, catalogues or other business documents.</p></div><form className="business-document-upload" onSubmit={uploadDocument}><input type="file" onChange={e=>setUploadFile(e.target.files?.[0]||null)} required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv"/><button className="button primary" disabled={!uploadFile||uploadBusy}>{uploadBusy?'Uploading…':'Upload file'}</button><small>Maximum 15 MB per file. Documents are private; they are not automatically shared publicly.</small></form>
    {documents.length>0&&<ul className="business-document-list">{documents.map(doc=><li key={doc.id}><span><strong>{doc.file_name}</strong><small>{Math.max(1,Math.round(doc.file_size/1024))} KB · private</small></span><div className="business-document-actions"><button type="button" className="text-link" onClick={()=>downloadDocument(doc)}>Open securely ↗</button><button type="button" className="text-link danger-link" onClick={()=>removeDocument(doc)}>Delete</button></div></li>)}</ul>}
   </div>
   {promotionOpen&&<form className="business-promotion-panel business-promotion-form" onSubmit={submitPromotion}><div className="promotion-intro"><span className="eyebrow">OFSOCIO PROMOTE</span><h3>Promote {selected.name}</h3><p>Set a budget and duration. Your campaign is submitted to staff for review before payment or delivery.</p></div><div className="business-promotion-fields"><label>What are you promoting?<input name="offer" value={promotion.offer} onChange={updatePromotion} maxLength={100} placeholder="Product or service name"/></label><label>Goal<select name="objective" value={promotion.objective} onChange={updatePromotion}><option value="website_visits">Website visits</option><option value="business_discovery">Business discovery</option><option value="product_interest">Product / service interest</option></select></label><label>Budget<input type="number" name="budget" min="1" step="1" value={promotion.budget} onChange={updatePromotion} placeholder="Enter budget" required/></label><label>Currency<select name="currency" value={promotion.currency} onChange={updatePromotion}><option value="NGN">NGN</option><option value="USD">USD</option><option value="GBP">GBP</option><option value="EUR">EUR</option></select></label><label>Duration<select name="duration" value={promotion.duration} onChange={updatePromotion}>{['1','3','7','14','30'].map(days=><option value={days} key={days}>{days} {Number(days)===1?'day':'days'}{days==='7'?' · 1 week':days==='14'?' · 2 weeks':days==='30'?' · 1 month':''}</option>)}</select></label><label className="promotion-audience">Target audience / location<input name="audience" value={promotion.audience} onChange={updatePromotion} placeholder="Country, region or audience"/></label><label className="promotion-audience">Advertising creatives (1–6 files)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" multiple required onChange={event=>{const files=Array.from(event.target.files||[]);if(files.length>6){setCreativeFiles([]);event.target.value='';setError('You can select a maximum of 6 creatives.');return;}setError('');setCreativeFiles(files);}}/><small>Select 1–6 images or videos. Maximum 20 MB per file. Accepted formats: JPG, PNG, WebP, GIF, MP4 and WebM.</small>{creativeFiles.length>0&&<small>{creativeFiles.length} creative(s) selected: {creativeFiles.map(file=>file.name).join(', ')}</small>}</label></div><div className="promotion-reach-preview"><span>Estimated audience reach</span><strong>{promoBudget>0?`${estimatedReachLow.toLocaleString()}–${estimatedReachHigh.toLocaleString()}`:'Enter a budget to estimate'}</strong><small>Provisional estimate model: NGN 2,500 / USD 2.50 / GBP 2.00 / EUR 2.30 per 1,000 impressions. Actual unique reach depends on audience, inventory and delivery; staff may adjust before approval.</small></div><div className="business-promotion-actions"><button type="button" className="button outline" onClick={()=>{setPromotionOpen(false);setCreativeFiles([]);setError('');}}>Cancel</button><button type="submit" className="button primary" disabled={busy||promoBudget<=0||creativeFiles.length<1||creativeFiles.length>6}>{busy?'Submitting…':'Submit for review'}</button></div></form>}
  </section>}
  <section className="business-directory-section promotion-history-section"><div className="live-feature-toolbar"><h2>Your promotion requests</h2><span>{promotionHistory.length} campaigns</span></div>{promotionHistory.length?<div className="promotion-history-list">{promotionHistory.map(campaign=><article className="promotion-history-row panel" key={campaign.id}><div><strong>{campaign.title}</strong><small>{campaign.currency} {Number(campaign.budget).toLocaleString()} · {campaign.duration_days} days · submitted {new Date(campaign.created_at).toLocaleDateString()}</small><small>Estimated reach: {Number(campaign.estimated_reach_low||0).toLocaleString()}–{Number(campaign.estimated_reach_high||0).toLocaleString()}</small></div><span className={`campaign-status status-${campaign.status}`}>{String(campaign.status).replaceAll('_',' ')}</span></article>)}</div>:<div className="empty-state">Your submitted promotion requests and review status will appear here.</div>}</section>
  <section className="business-directory-section"><div className="live-feature-toolbar"><h2>Your business pages</h2><span>{own.length} pages</span></div><div className="live-feature-grid">{own.map(b=><article className="live-feature-card panel business-listing-card" key={b.id}><span className="live-feature-kicker">{b.business_type?.replaceAll('_',' ')||'BUSINESS'} · {b.registration_status||'unregistered'}</span><h3>{b.name}</h3><p>{b.description||'Business profile on Ofsocio.'}</p><p className="business-listing-contact">{b.contact_email||''} {b.contact_phone||''}</p><div className="business-listing-actions"><button type="button" className="button outline" onClick={()=>editSavedBusiness(b)}>Edit business profile</button><button type="button" className="button primary" onClick={()=>void publishBusiness(b)}>{b.status==='published'?'Unpublish business':'Publish business'}</button><button type="button" className="button outline" onClick={()=>{setSelected(b);setPromotionOpen(false);}}>Manage files &amp; sharing</button><button type="button" className="button outline" onClick={()=>shareBusiness(b)}>Share</button><button type="button" className="button outline" onClick={()=>boost(b)}>Promote / Boost</button></div></article>)}{!own.length&&<Empty title="No business pages yet" body="Create a business profile above. It will be saved as a draft until you publish it."/>}</div></section>
  <section className="business-directory-section"><div className="live-feature-toolbar"><h2>Discover businesses</h2><span>{publicItems.length} published</span></div><div className="live-feature-grid">{publicItems.map(b=><article className="live-feature-card panel" key={b.id}><span className="live-feature-kicker">{b.business_type?.replaceAll('_',' ')||'BUSINESS'} · {b.country_code||'GLOBAL'}</span><h3>{b.name}</h3><p>{b.description||'Business profile on Ofsocio.'}</p><div className="business-public-contact">{b.contact_email&&<a href={`mailto:${b.contact_email}`}>Email business ↗</a>}{b.contact_phone&&<a href={`tel:${b.contact_phone}`}>Call business ↗</a>}{b.website_url&&<a href={b.website_url} target="_blank" rel="noreferrer">Visit website ↗</a>}</div><button type="button" className="button outline" onClick={()=>shareBusiness(b)}>Share externally</button></article>)}{!publicItems.length&&<Empty title="No published businesses to discover" body="Published business profiles will appear here."/>}</div></section>
 </>;
}

