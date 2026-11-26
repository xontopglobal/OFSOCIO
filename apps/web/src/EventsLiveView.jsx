import React, { useEffect, useState } from 'react';

const localValue = date => date ? new Date(date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Time to be announced';

export default function EventsLiveView({ supabase, user, mode = 'events', onNotice }) {
  const [items, setItems] = useState([]);
  const [attending, setAttending] = useState(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', description: '', starts_at: '', location: '', stream_url: '' });
  const live = mode === 'live';

  async function load() {
    if (!supabase || !user?.id) return;
    const table = live ? 'live_sessions' : 'events';
    const columns = live ? 'id,host_id,title,description,stream_url,status,starts_at,created_at' : 'id,owner_id,title,description,starts_at,location,external_url,created_at';
    let query = supabase.from(table).select(columns);
    if (!live) query = query.gte('starts_at', new Date().toISOString()).eq('status','published');
    const { data, error: queryError } = await query.order(live?'created_at':'starts_at',{ascending:!live}).limit(100);
    if (queryError) throw queryError;
    setItems(data || []);
    if (!live) {
      const { data: rsvps, error: rsvpError } = await supabase.from('event_attendees').select('event_id').eq('user_id',user.id);
      if (rsvpError) throw rsvpError;
      setAttending(new Set((rsvps||[]).map(row=>row.event_id)));
    }
  }
  useEffect(()=>{load().catch(e=>setError(e.message||'Could not load.'));},[supabase,user?.id,mode]);

  async function create(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (!form.title.trim()) throw new Error('Add a title.');
      if (!form.starts_at) throw new Error('Choose a date and time.');
      if (live && !/^https?:\/\/.+/i.test(form.stream_url.trim())) throw new Error('Add the public stream or meeting URL from your streaming provider.');
      if (!live && form.stream_url && !/^https?:\/\/.+/i.test(form.stream_url.trim())) throw new Error('Event link must start with https:// or http://');
      const starts = new Date(form.starts_at).toISOString();
      const payload = live ? {host_id:user.id,title:form.title.trim(),description:form.description.trim()||null,stream_url:form.stream_url.trim(),status:'scheduled',starts_at:starts} : {owner_id:user.id,title:form.title.trim(),description:form.description.trim()||null,starts_at:starts,location:form.location.trim()||null,external_url:form.stream_url.trim()||null,status:'published'};
      const { error: insertError } = await supabase.from(live?'live_sessions':'events').insert(payload);
      if (insertError) throw insertError;
      setForm({title:'',description:'',starts_at:'',location:'',stream_url:''});setFormOpen(false);await load();onNotice?.(live?'Live room scheduled. Add your provider link and start the broadcast when ready.':'Event published. Members can now discover and RSVP.');
    } catch(e) { setError(e.message||'Could not save.'); }
    finally { setBusy(false); }
  }

  async function attend(event) {
    const isGoing=attending.has(event.id);
    try {
      if(isGoing){const {error:e}=await supabase.from('event_attendees').delete().eq('event_id',event.id).eq('user_id',user.id);if(e)throw e;setAttending(prev=>{const next=new Set(prev);next.delete(event.id);return next;});onNotice?.('RSVP cancelled.');}
      else {const {error:e}=await supabase.from('event_attendees').insert({event_id:event.id,user_id:user.id});if(e)throw e;setAttending(prev=>new Set([...prev,event.id]));onNotice?.('You are registered for this event.');}
    } catch(e){onNotice?.(e.message||'Could not update RSVP.');}
  }

  async function updateLive(item,status){try{const {error:e}=await supabase.from('live_sessions').update({status}).eq('id',item.id).eq('host_id',user.id);if(e)throw e;await load();onNotice?.(status==='live'?'Your live room is marked Live. Open your stream provider to broadcast.':'Live room updated.');}catch(e){onNotice?.(e.message);}}
  async function cancelEvent(item){if(!window.confirm('Cancel this event?'))return;try{const {error:e}=await supabase.from('events').update({status:'cancelled'}).eq('id',item.id).eq('owner_id',user.id);if(e)throw e;await load();onNotice?.('Event cancelled.');}catch(e){onNotice?.(e.message||'Could not cancel event.');}}
  const own = item => live ? item.host_id===user.id : item.owner_id===user.id;

  return <>
    <div className="view-heading"><div><div className="eyebrow">{live?'REAL-TIME COMMUNITY':'MEET, LEARN AND CONNECT'}</div><h1>{live?'Live':'Events'}</h1><p>{live?'Discover live rooms and schedule a broadcast using your streaming provider.':'Discover meetups, workshops, launches and online gatherings.'}</p></div><button className="button primary" type="button" onClick={()=>setFormOpen(v=>!v)}>{formOpen?'Close':'＋ '+(live?'Schedule live':'Create event')}</button></div>
    {error&&<div className="business-feedback error" role="alert">{error}</div>}
    {formOpen&&<form className="event-create-form panel" onSubmit={create}><h2>{live?'Schedule a live room':'Create an event'}</h2><label>Title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} maxLength={120} required placeholder={live?'What is your live session about?':'Event name'}/></label><label>Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} maxLength={1500} placeholder="Tell members what to expect"/></label><label>Date and time<input type="datetime-local" value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})} required/></label>{live?<label>Stream or meeting URL<input type="url" value={form.stream_url} onChange={e=>setForm({...form,stream_url:e.target.value})} required placeholder="https://…"/><small>Ofsocio schedules and lists the room. Broadcast video is hosted by the linked provider until native live streaming is integrated.</small></label>:<><label>Location or online venue<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="Venue, city or Online"/></label><label>External event link (optional)<input type="url" value={form.stream_url} onChange={e=>setForm({...form,stream_url:e.target.value})} placeholder="https://…"/></label></>}<button className="button primary" disabled={busy}>{busy?'Saving…':live?'Schedule room':'Publish event'}</button></form>}
    <section className="events-list"><div className="live-feature-toolbar"><h2>{live?'Live rooms and upcoming broadcasts':'Upcoming events'}</h2><span>{items.length} listed</span></div>
      {items.length?<div className="event-card-grid">{items.map(item=><article className="event-card panel" key={item.id}><div className={`event-card-banner ${live?'live-banner':''}`}><span>{live?(item.status==='live'?'● LIVE':item.status==='ended'?'ENDED':'UPCOMING'):'OFSOCIO EVENT'}</span></div><div className="event-card-content"><time>{localValue(item.starts_at)}</time><h3>{item.title}</h3><p>{item.description||'Connect with the Ofsocio community.'}</p><small>{live?'Hosted live room':item.location||'Online / location to be announced'}</small><div className="event-card-actions">{live?item.status==='live'?<a className="button primary" href={item.stream_url} target="_blank" rel="noreferrer">Open live stream ↗</a>:<a className="button outline" href={item.stream_url} target="_blank" rel="noreferrer">View stream link ↗</a>:<button className={`button ${attending.has(item.id)?'outline':'primary'}`} onClick={()=>attend(item)}>{attending.has(item.id)?'Cancel RSVP':'Attend event'}</button>}{own(item)&&live&&<button className="button outline" onClick={()=>updateLive(item,item.status==='live'?'ended':'live')}>{item.status==='live'?'End room':'Mark live'}</button>}{!live&&item.external_url&&<a className="text-link" href={item.external_url} target="_blank" rel="noreferrer">Event details ↗</a>}{!live&&own(item)&&<button className="button outline" onClick={()=>cancelEvent(item)}>Cancel event</button>}</div></div></article>)}</div>:<div className="discover-empty panel"><span>{live?'◉':'▣'}</span><h3>{live?'No live rooms yet':'No upcoming events yet'}</h3><p>{live?'Schedule a live room and share your stream link to bring members together.':'Create the first Ofsocio event for a meetup, workshop or online gathering.'}</p><button className="button outline" onClick={()=>setFormOpen(true)}>{live?'Schedule live':'Create event'}</button></div>}
    </section>
  </>;
}
