import React, { useEffect, useState } from 'react';

const topics = ['Business & Entrepreneurship','Technology & AI','Education & Research','Culture & Lifestyle','Health & Wellness','Agriculture','Jobs & Opportunities','Creators & Media'];

const sections = [
  ['people', 'People', 'Find members and build your circles'],
  ['business', 'Businesses', 'Discover shops, services and organisations'],
  ['groups', 'Communities', 'Join groups around shared interests'],
  ['events', 'Events', 'Find meetups, workshops and online events'],
  ['live', 'Live', 'Explore live rooms and broadcasts'],
];

export default function DiscoverView({ supabase, user, onNotice }) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [followState, setFollowState] = useState({});
  const [error, setError] = useState('');

  async function search(event) {
    event?.preventDefault();
    const value = term.trim().replace(/^@/, '').replace(/[(),%_]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!value) { setResults([]); setError('Enter a name or username to search members.'); return; }
    if (!supabase || !user?.id) { setError('Sign in to discover Ofsocio members.'); return; }
    setBusy(true); setError('');
    try {
      const { data, error: queryError } = await supabase.from('profiles')
        .select('id,username,display_name,bio,avatar_url,is_private')
        .or(`username.ilike.%${value}%,display_name.ilike.%${value}%`)
        .neq('id', user.id).limit(24);
      if (queryError) throw queryError;
      const rows = data || [];
      const withAvatars = await Promise.all(rows.map(async profile => {
        let avatar = profile.avatar_url || '';
        if (avatar && !avatar.startsWith('http')) { const { data: signed } = await supabase.storage.from('avatars').createSignedUrl(avatar, 3600); avatar = signed?.signedUrl || ''; }
        return { ...profile, avatar_url: avatar };
      }));
      setResults(withAvatars);
    } catch (e) { setError(e.message || 'Member search failed.'); }
    finally { setBusy(false); }
  }

  async function follow(profile) {
    setFollowState(s => ({ ...s, [profile.id]: 'busy' }));
    try {
      const { data, error: rpcError } = await supabase.rpc('request_ofsocio_follow', { p_target_id: profile.id });
      if (rpcError) throw rpcError;
      const result = typeof data === 'string' ? data : data?.status || 'requested';
      setFollowState(s => ({ ...s, [profile.id]: result }));
      onNotice?.(profile.is_private ? 'Follow request sent.' : 'You are now following this member.');
    } catch (e) { setFollowState(s => ({ ...s, [profile.id]: '' })); onNotice?.(e.message || 'Could not follow member.'); }
  }

  useEffect(() => { setResults([]); setError(''); }, [user?.id]);

  return <>
    <div className="view-heading"><div><div className="eyebrow">FIND YOUR NEXT CONNECTION</div><h1>Discover</h1><p>People, businesses, communities and experiences worth finding.</p></div></div>
    <form className="discover-search panel" onSubmit={search}><label htmlFor="discover-member-search">Search Ofsocio members</label><div className="discover-search-row"><input id="discover-member-search" value={term} onChange={e=>setTerm(e.target.value)} placeholder="Name or username" maxLength={80}/><button className="button primary" disabled={busy}>{busy?'Searching…':'Search'}</button></div><small>Only public profile information is shown. Contact details and date of birth are never displayed here.</small></form>
    {error&&<p className="discover-error" role="alert">{error}</p>}
    <section className="discover-topics panel"><div><span className="eyebrow">EXPLORE TOPICS</span><h2>Find conversations that matter</h2><p>Choose a topic to search across members and posts.</p></div><div className="discover-topic-chips">{topics.map(topic=><button type="button" key={topic} onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:search',{detail:topic}))}>{topic} <span>↗</span></button>)}</div></section>
    <section className="discover-results"><div className="live-feature-toolbar"><h2>{results.length ? 'Member results' : 'Explore Ofsocio'}</h2><span>{results.length ? `${results.length} found` : 'Choose a destination'}</span></div>
      {results.length>0&&<div className="discover-member-grid">{results.map(profile=>{const state=followState[profile.id];return <article className="discover-member-card panel" key={profile.id}><div className="discover-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt=""/>:(profile.display_name||profile.username||'O').slice(0,1).toUpperCase()}</div><h3>{profile.display_name||profile.username||'Ofsocio member'}</h3><p>{profile.username?`@${profile.username}`:''}</p><p className="discover-bio">{profile.bio||'A member of the Ofsocio community.'}</p><button className={`button ${state&&state!=='busy'?'outline':'primary'}`} disabled={!!state} onClick={()=>follow(profile)}>{state==='busy'?'Working…':(state==='requested'||state==='pending')?'Request sent':state==='following'?'Following':profile.is_private?'Request to follow':'Follow'}</button></article>;})}</div>}
      {!results.length&&<div className="discover-destination-grid">{sections.map(([key,title,description])=><button className="discover-destination panel" type="button" key={key} onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:navigate',{detail:key==='people'?'friends':key}))}><span className={`discover-destination-icon icon-${key}`}>{key==='people'?'◎':key==='business'?'◇':key==='groups'?'▦':key==='events'?'▣':'◉'}</span><span><strong>{title}</strong><small>{description}</small></span><b>›</b></button>)}</div>}
    </section>
  </>;
}
