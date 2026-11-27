import React, { useEffect, useState } from 'react';
import './ofsocio-business-dashboard.css';

const metrics = [
  ['Views', '—', 'Content reach'],
  ['Engagement', '—', 'Reactions and replies'],
  ['Followers', '—', 'Audience growth'],
  ['Messages', '—', 'Conversations started']
];

const contentTabs = ['Library', 'Collaborations', 'Inspiration'];
const communityTabs = ['Comments', 'Audience manager', 'Moderation assist', 'Invite people'];

function MetricCard({ title, value, detail }) {
  return <article className="ofs-metric-card"><span>{title}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function EmptyPanel({ icon = '◌', title, description, action }) {
  return <div className="ofs-dashboard-empty"><span className="ofs-empty-icon">{icon}</span><h3>{title}</h3><p>{description}</p>{action && <button type="button" className="ofs-dashboard-button" onClick={action.onClick}>{action.label}</button>}</div>;
}

export default function BusinessDashboard({ user, supabase, onNavigate }) {
  const [section, setSection] = useState('Analytics');
  const [contentTab, setContentTab] = useState('Library');
  const [communityTab, setCommunityTab] = useState('Comments');
  const [range, setRange] = useState('30 days');
  const [filter, setFilter] = useState('All content');
  const [welcome, setWelcome] = useState(true);
  const [premiumAccess, setPremiumAccess] = useState(false);
  const [premiumLoading, setPremiumLoading] = useState(true);
  const [premiumItems, setPremiumItems] = useState([]);
  const [premiumDraft, setPremiumDraft] = useState({ title: '', content_type: 'exclusive_post', teaser: '', body: '', resource_url: '', is_published: false });
  const [premiumMessage, setPremiumMessage] = useState('');
  const [premiumBusy, setPremiumBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPremiumStudio() {
      setPremiumLoading(true);
      setPremiumAccess(false);
      if (!supabase || !user?.id) {
        if (active) setPremiumLoading(false);
        return;
      }
      const { data: entitlements, error: entitlementError } = await supabase
        .from('user_entitlements')
        .select('plan_code')
        .eq('user_id', user.id)
        .in('plan_code', ['premium', 'business_pro']);
      if (!active) return;
      const hasAccess = !entitlementError && (entitlements || []).length > 0;
      setPremiumAccess(hasAccess);
      if (hasAccess) {
        const { data, error } = await supabase
          .from('premium_creator_content')
          .select('id,owner_id,title,content_type,teaser,body,resource_url,is_published,created_at')
          .or(`owner_id.eq.${user.id},is_published.eq.true`)
          .order('created_at', { ascending: false })
          .limit(50);
        if (active) setPremiumItems(error ? [] : (data || []));
      }
      if (active) setPremiumLoading(false);
    }
    loadPremiumStudio();
    return () => { active = false; };
  }, [supabase, user?.id]);

  async function savePremiumContent(event) {
    event.preventDefault();
    if (!premiumAccess || !supabase || !user?.id) {
      setPremiumMessage('An active Ofsocio Pro entitlement is required to publish exclusive content.');
      return;
    }
    if (!premiumDraft.title.trim() || !premiumDraft.body.trim()) {
      setPremiumMessage('Add a title and your exclusive content before saving.');
      return;
    }
    setPremiumBusy(true);
    setPremiumMessage('');
    const payload = {
      owner_id: user.id,
      title: premiumDraft.title.trim(),
      content_type: premiumDraft.content_type,
      teaser: premiumDraft.teaser.trim() || null,
      body: premiumDraft.body.trim(),
      resource_url: premiumDraft.resource_url.trim() || null,
      is_published: premiumDraft.is_published
    };
    const { data, error } = await supabase.from('premium_creator_content').insert(payload)
      .select('id,owner_id,title,content_type,teaser,body,resource_url,is_published,created_at').single();
    setPremiumBusy(false);
    if (error) {
      setPremiumMessage(error.message || 'Could not save premium content. Check the migration and account entitlement.');
      return;
    }
    setPremiumItems(current => [data, ...current]);
    setPremiumDraft({ title: '', content_type: 'exclusive_post', teaser: '', body: '', resource_url: '', is_published: false });
    setPremiumMessage(data.is_published ? 'Exclusive content published for eligible Ofsocio Pro members.' : 'Premium content saved as a draft.');
  }

  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Your business';

  return <main className="ofs-business-dashboard">
    <header className="ofs-dashboard-header">
      <div><span className="ofs-dashboard-eyebrow">OFSOCIO BUSINESS</span><h1>Business dashboard</h1><p>Understand your audience and manage your presence.</p></div>
      <button className="ofs-dashboard-button ofs-dashboard-button-primary" type="button" onClick={() => onNavigate?.('business')}>Manage business profile <span aria-hidden="true">↗</span></button>
    </header>

    <nav className="ofs-dashboard-tabs" aria-label="Business dashboard sections">
      {['Analytics', 'Content', 'Community', 'Promote', 'Premium Studio'].map(item => <button key={item} type="button" className={section === item ? 'active' : ''} onClick={() => setSection(item)}>{item}</button>)}
    </nav>

    {section === 'Analytics' && <section className="ofs-dashboard-section">
      {welcome && <aside className="ofs-dashboard-welcome"><button className="ofs-dismiss" type="button" aria-label="Dismiss welcome" onClick={() => setWelcome(false)}>×</button><span className="ofs-dashboard-eyebrow">YOUR BUSINESS SPACE</span><h2>Welcome to your dashboard</h2><p>Your business insights and tools are gathered here. As Ofsocio analytics become available for your account, this space will show your performance over time.</p><button type="button" className="ofs-dashboard-button" onClick={() => setSection('Content')}>Explore content tools <span>→</span></button></aside>}
      <div className="ofs-dashboard-profile"><div className="ofs-dashboard-avatar">{displayName.slice(0,1).toUpperCase()}</div><div><strong>{displayName}</strong><span>Business account</span></div><span className="ofs-dashboard-profile-tag">Ofsocio</span></div>
      <div className="ofs-dashboard-section-heading"><div><h2>Analytics</h2><p>Performance overview</p></div><div className="ofs-range-switch" role="group" aria-label="Analytics date range">{['30 days','7 days','Today'].map(item=><button key={item} className={range===item?'active':''} type="button" onClick={()=>setRange(item)}>{item}</button>)}</div></div>
      <div className="ofs-dashboard-metrics">{metrics.map(([title,value,detail])=><MetricCard key={title} title={title} value={value} detail={detail}/>)}</div>
      <div className="ofs-dashboard-info"><span>ⓘ</span><p>Performance figures will appear here when analytics data is connected. No estimates are shown.</p></div>
      <div className="ofs-dashboard-section-heading ofs-content-preview-heading"><div><h2>Content</h2><p>Manage and review your posts</p></div><button type="button" className="ofs-dashboard-text-button" onClick={()=>setSection('Content')}>Open content <span>→</span></button></div>
      <EmptyPanel icon="▧" title="Your content workspace" description="Your posts, performance summaries and content tools will be organized here." action={{label:'Open content library',onClick:()=>setSection('Content')}}/>
    </section>}

    {section === 'Content' && <section className="ofs-dashboard-section">
      <div className="ofs-dashboard-subtabs" role="tablist" aria-label="Content tools">{contentTabs.map(item=><button type="button" role="tab" aria-selected={contentTab===item} className={contentTab===item?'active':''} key={item} onClick={()=>setContentTab(item)}>{item}</button>)}</div>
      {contentTab === 'Library' && <>
        <div className="ofs-dashboard-section-heading"><div><h2>Content library</h2><p>Review and organize your published content.</p></div><button type="button" className="ofs-dashboard-button ofs-dashboard-button-primary" onClick={()=>onNavigate?.('home')}>＋ Create post</button></div>
        <div className="ofs-dashboard-filters"><label><span className="sr-only">Content time range</span><select value={range} onChange={e=>setRange(e.target.value)}><option>All time</option><option>Last 30 days</option><option>Last 7 days</option></select></label><label><span className="sr-only">Content type</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All content</option><option>Posts</option><option>Stories</option><option>Reels</option></select></label><span className="ofs-dashboard-filter-note">Sorted by recent</span></div>
        <EmptyPanel icon="▧" title="Your content will appear here" description="Once you publish content, you can review it in this library. Filters will help you find posts, stories and reels." action={{label:'Create a post',onClick:()=>onNavigate?.('home')}}/>
      </>}
      {contentTab === 'Collaborations' && <EmptyPanel icon="◎" title="Collaborate with creators" description="Invitations you receive, send and complete will be tracked here." action={{label:'Discover members',onClick:()=>onNavigate?.('friends')}}/>}
      {contentTab === 'Inspiration' && <EmptyPanel icon="✧" title="Ideas for your next post" description="Explore community topics and discover conversations to inspire original content." action={{label:'Explore Discover',onClick:()=>onNavigate?.('discover')}}/>}
    </section>}

    {section === 'Community' && <section className="ofs-dashboard-section">
      <div className="ofs-dashboard-subtabs ofs-community-tabs" role="tablist" aria-label="Community tools">{communityTabs.map(item=><button type="button" role="tab" aria-selected={communityTab===item} className={communityTab===item?'active':''} key={item} onClick={()=>setCommunityTab(item)}>{item}</button>)}</div>
      {communityTab === 'Comments' && <><div className="ofs-dashboard-section-heading"><div><h2>Comments</h2><p>Keep conversations healthy and respond to your community.</p></div></div><div className="ofs-dashboard-filters"><select aria-label="Comment type"><option>All comments</option><option>Comments</option><option>Replies</option></select><select aria-label="Response status"><option>All statuses</option><option>Not responded</option><option>Responded</option></select></div><EmptyPanel icon="▤" title="You're all caught up" description="Comments on your business content will appear here when available." action={{label:'Create a post',onClick:()=>onNavigate?.('home')}}/></>}
      {communityTab === 'Audience manager' && <><div className="ofs-dashboard-section-heading"><div><h2>Audience manager</h2><p>Understand and organize your audience.</p></div></div><div className="ofs-audience-grid">{[['Top fans','Members who engage with your content'],['Top commenters','People who join the conversation'],['New followers','Recently connected members'],['Birthdays','Celebrate your community']].map(([title,desc])=><button type="button" className="ofs-audience-card" key={title}><span>♧</span><strong>{title}</strong><small>{desc}</small><span className="ofs-audience-arrow">→</span></button>)}</div></>}
      {communityTab === 'Moderation assist' && <><div className="ofs-dashboard-section-heading"><div><h2>Moderation assist</h2><p>Set clear, respectful comment guidelines.</p></div><button className="ofs-dashboard-button" type="button" onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:'Moderation rule management will be available after moderation controls are connected.'}))}>＋ Add criteria</button></div><div className="ofs-dashboard-info"><span>ⓘ</span><p>Automatic comment moderation is not enabled from this dashboard yet. No comments are being hidden by these preview controls.</p></div><EmptyPanel icon="♧" title="Your moderation activity" description="When moderation tools are connected, rule changes and actions will be listed here for review." action={{label:'View community guidelines',onClick:()=>onNavigate?.('faq')}}/></>}
      {communityTab === 'Invite people' && <><div className="ofs-dashboard-section-heading"><div><h2>Invite people</h2><p>Grow your community by connecting with people.</p></div></div><EmptyPanel icon="＋" title="Invite your community" description="Invite controls will be available here when the audience invitation service is connected." action={{label:'Find members',onClick:()=>onNavigate?.('friends')}}/></>}
    </section>}
    {section === 'Promote' && <section className="ofs-dashboard-section">
      <div className="ofs-dashboard-section-heading"><div><h2>Promote your products and services</h2><p>Turn your business page, product or service into a reviewed Ofsocio campaign.</p></div></div>
      <div className="ofs-growth-grid">
        <article className="ofs-growth-card"><span className="ofs-growth-icon">↗</span><span className="ofs-dashboard-eyebrow">OFSOCIO PROMOTE</span><h3>Promote a product or service</h3><p>Choose a product or service, campaign goal, audience, budget and duration. Staff review is required before an ad can run.</p><button type="button" className="ofs-dashboard-button ofs-dashboard-button-primary" onClick={() => onNavigate?.('business')}>Open Promote campaign <span>→</span></button></article>
        <article className="ofs-growth-card"><span className="ofs-growth-icon">✦</span><span className="ofs-dashboard-eyebrow">BOOST</span><h3>Boost your business presence</h3><p>Submit a campaign to increase discovery of your published business page. Payment verification and approval must be completed before delivery.</p><button type="button" className="ofs-dashboard-button" onClick={() => onNavigate?.('business')}>Manage business page <span>→</span></button></article>
        <article className="ofs-growth-card"><span className="ofs-growth-icon">▤</span><span className="ofs-dashboard-eyebrow">CAMPAIGN CONTROL</span><h3>Review campaign status</h3><p>Track submitted campaigns and review status in your Business workspace. Pending campaigns are not active advertisements.</p><button type="button" className="ofs-dashboard-button" onClick={() => onNavigate?.('business')}>View campaign history <span>→</span></button></article>
      </div>
      <div className="ofs-dashboard-info"><span>ⓘ</span><p>Ad delivery, payment verification, staff approval and actual reach reporting must be connected before campaigns can run or report live results.</p></div>
    </section>}

    {section === 'Premium Studio' && <section className="ofs-dashboard-section">
      <div className="ofs-dashboard-section-heading"><div><h2>Premium Studio</h2><p>Create exclusive articles, tutorials, resources and member-only offers attached to your Ofsocio Pro account.</p></div></div>
      {premiumLoading ? <div className="ofs-dashboard-info"><span>◌</span><p>Checking your active creator entitlement…</p></div> :
        !premiumAccess ? <div className="ofs-premium-gate"><span className="ofs-growth-icon">✦</span><span className="ofs-dashboard-eyebrow">OFSOCIO PRO</span><h3>Unlock your exclusive content space</h3><p>Premium Studio is available to accounts with an active Ofsocio Pro or Business Pro entitlement. Publish original tutorials, premium posts, resource links and member-only offers.</p><button type="button" className="ofs-dashboard-button ofs-dashboard-button-primary" onClick={() => onNavigate?.('membership')}>Upgrade to Ofsocio Pro <span>→</span></button></div> :
        <>
          <form className="ofs-premium-content-form" onSubmit={savePremiumContent}>
            <div className="ofs-dashboard-section-heading"><div><h3>Create exclusive content</h3><p>Save as a draft or publish to eligible premium members.</p></div></div>
            <label>Content title<input value={premiumDraft.title} onChange={e=>setPremiumDraft(current=>({...current,title:e.target.value}))} maxLength={140} placeholder="e.g. Complete guide to growing your business" required/></label>
            <label>Content format<select value={premiumDraft.content_type} onChange={e=>setPremiumDraft(current=>({...current,content_type:e.target.value}))}><option value="exclusive_post">Exclusive post</option><option value="tutorial">Tutorial / lesson</option><option value="resource">Resource / template</option><option value="behind_scenes">Behind the scenes</option><option value="member_offer">Premium member offer</option></select></label>
            <label>Short preview<textarea value={premiumDraft.teaser} onChange={e=>setPremiumDraft(current=>({...current,teaser:e.target.value}))} maxLength={300} rows={2} placeholder="A short teaser that helps members understand the value"/></label>
            <label>Exclusive content<textarea value={premiumDraft.body} onChange={e=>setPremiumDraft(current=>({...current,body:e.target.value}))} maxLength={20000} rows={6} placeholder="Write your premium content here…" required/></label>
            <label>Resource link (optional)<input type="url" value={premiumDraft.resource_url} onChange={e=>setPremiumDraft(current=>({...current,resource_url:e.target.value}))} placeholder="https://…"/></label>
            <label className="ofs-premium-publish-check"><input type="checkbox" checked={premiumDraft.is_published} onChange={e=>setPremiumDraft(current=>({...current,is_published:e.target.checked}))}/> Publish for active premium members</label>
            <button className="ofs-dashboard-button ofs-dashboard-button-primary" type="submit" disabled={premiumBusy}>{premiumBusy?'Saving…':premiumDraft.is_published?'Publish exclusive content':'Save premium draft'}</button>
            {premiumMessage&&<p className="ofs-premium-feedback" role="status">{premiumMessage}</p>}
          </form>
          <div className="ofs-dashboard-section-heading"><div><h3>Your premium library</h3><p>Published content is visible only to eligible premium members. Drafts remain private to you.</p></div></div>
          <div className="ofs-premium-content-list">{premiumItems.map(item=><article className="ofs-premium-content-item" key={item.id}><div><span className="ofs-dashboard-eyebrow">{String(item.content_type||'exclusive_post').replaceAll('_',' ').toUpperCase()} · {item.is_published?'PUBLISHED':'DRAFT'}</span><h3>{item.title}</h3><p>{item.teaser||item.body?.slice(0,180)}</p>{item.resource_url&&<a href={item.resource_url} target="_blank" rel="noreferrer">Open resource ↗</a>}</div>{item.owner_id===user?.id&&<span className="ofs-premium-owner-label">Your content</span>}</article>)}{!premiumItems.length&&<EmptyPanel icon="✦" title="Your premium library is ready" description="Create your first exclusive post, lesson, resource or member offer above."/>}</div>
        </>
      }
    </section>}
  </main>;
}
