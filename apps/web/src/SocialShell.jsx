import './design-system.css';
import React, { useEffect, useState } from 'react';
import LiveProfileView from './LiveProfileView';
import DiscoverView from './DiscoverView';
import EventsLiveView from './EventsLiveView';
import CreatePostView from './CreatePostView';
import LiveReelsView from './components/ReelsView';
import SupportDesk from './SupportDesk';
import AiSupportPanel from './components/AiSupportPanel';
import LiveCirclesView from './LiveCirclesView';
import { LiveMessagesView, LiveGroupsView, LiveBusinessView } from './LiveSocialFeatures';
import { searchPeople } from './lib/circleService';
import { createMediaService, StoryMediaCleanupError } from './lib/mediaService.js';
import './social.css';
import './ofsocio-professional-theme.css';
import './mobile-responsive-final.css';
import './ofsocio-ui-ux-polish-v8.css';
import './ofsocio-signature-brand-v10.css';
import './ofsocio-final-verification-menu-polish.css';
import './ofsocio-mobile-frontpage-polish.css';
import './ofsocio-home-composer-repair.css';
import './ofsocio-responsive-professional-fix.css';
import './ofsocio-responsive-final-overrides.css';
import './ofsocio-android-responsive-rebuild.css';
import './ofsocio-android-device-fit.css';
import './ofsocio-home-complete-page.css';
import './ofsocio-x-navigation.css';
import './ofsocio-premium-mobile-ui.css';
import './ofsocio-clean-mobile-ux.css';
import './ofsocio-desktop-consistency-pass.css';
import './ofsocio-header-refresh.css';
import './ofsocio-editorial-redesign.css';
import './ofsocio-mobile-nav-final.css';
import './ofsocio-premium-mobile-feed-refresh.css';
import './ofsocio-moderate-card-refinement.css';
import BusinessDashboard from './BusinessDashboard';
import SecurityCentre from './SecurityCentre';
import PersonalVerificationCard from './PersonalVerificationCard';

function MobileNavIcon({ name, size = 21 }) {
 const common = { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };
 const paths = {
  home: <><path d="m3 10 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/></>,
  discover: <><circle cx="10.8" cy="10.8" r="7.2"/><path d="m16.2 16.2 4.3 4.3"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></>,
  create: <><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></>,
  photo: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
  story: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 6h13M8 10h8M8 14h6"/></>,
  audience: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>,
  reply: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></>,
  share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  circle: <circle cx="12" cy="12" r="9"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  appearance: <><path d="M12 3a9 9 0 1 0 9 9c0-1-.8-1.8-1.8-1.8h-1.7a1.5 1.5 0 0 1-1.2-2.4A2.6 2.6 0 0 0 14.2 4H12z"/><path d="M7.5 12h.01M10 7.5h.01M15.5 14h.01"/></>,
  moreVertical: <><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></>,
  close: <path d="m18 6-12 12M6 6l12 12"/>,
  promote: <><path d="m3 11 17-7v16L3 13z"/><path d="M7 14.5 9 21h4l-2-5.2"/><path d="M20 10h1a2 2 0 0 1 0 4h-1"/></>,
  alerts: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" fill="#F01859" stroke="#F01859"/><path d="M7.5 9a4.5 4.5 0 0 1 9 0c0 4.1 1 6.1 1.8 7.5H5.7C6.5 15.1 7.5 13.1 7.5 9Z" fill="#FFFFFF" stroke="#FFFFFF"/><path d="M10 21h4" stroke="#FFFFFF"/></>,
  messages: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
  more: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  friends: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2"/></>,
  reels: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3zM3 9h18"/></>,
  groups: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 16a4 4 0 0 1 5 4"/></>,
  events: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
  live: <><circle cx="12" cy="12" r="3"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/></>,
  dashboard: <><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/></>,
  business: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01M15 10h.01M9 14h.01M15 14h.01"/></>,
  profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  membership: <><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></>,
  kyc: <><path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/></>,
  support: <><path d="M4 13v-2a8 8 0 0 1 16 0v2M4 13H3v5h4v-5zM20 13h1v5h-4v-5zM17 20h-5"/></>,
  faq: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.2-1.5 2.5M12 17h.01"/></>,
  security: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  privacy: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>
 };
 return <svg {...common}>{paths[name] || paths.more}</svg>;
}

const themeOptions = [
 ['light', 'Default light'],
 ['dim', 'Dim'],
 ['lights-out', 'Lights Out']
];

function ThemeControl({ theme, onThemeChange }) {
 return <section className="theme-control" aria-label="Appearance">
  <span className="eyebrow">APPEARANCE</span>
  <div role="group" aria-label="Choose a theme">
   {themeOptions.map(([value, label]) => <button key={value} type="button" aria-pressed={theme === value} onClick={() => onThemeChange(value)}>{label}</button>)}
  </div>
 </section>;
}

const navigation = [
 { section: 'YOUR SPACE', items: [['discover', 'Discover'], ['friends', 'Circles'], ['reels', 'Reels'], ['messages', 'Messages']] },
 { section: 'COMMUNITIES', items: [['groups', 'Groups'], ['events', 'Events'], ['live', 'Live']] },
 { section: 'BUSINESS & COMMERCE', items: [['dashboard', 'Business Dashboard'], ['business', 'Business'], ['promote', 'Promote']] },
 { section: 'ACCOUNT', items: [['profile', 'Your profile'], ['membership', 'Membership'], ['kyc', 'Verification']] },
 { section: 'CARE & SAFETY', items: [['support', 'Customer Service'], ['faq', 'Help & FAQ'], ['security', 'Security Centre'], ['privacy', 'Privacy Centre']] }
];

const people = [
 { name: 'Nia Adebayo', detail: 'Designer | Accra', image: 'photo-1524504388940-b1c1722653e1' },
 { name: 'Malik Bello', detail: 'Photographer | Lagos', image: 'photo-1500648767791-00dcc994a43e' },
 { name: 'Emeka Obi', detail: 'Building in public', image: 'photo-1506794778202-cad84cf45f1d' }
];

const initialMessages = [
 { name: 'Nia Adebayo', text: 'Sent you the studio photos *', time: '2m', image: 'photo-1524504388940-b1c1722653e1' },
 { name: 'Ofsocio Creators', text: 'Ada: Sunday photo walk?', time: '18m', image: 'photo-1517841905240-472988babdf9' },
 { name: 'Malik Bello', text: 'That light was unreal.', time: '1h', image: 'photo-1500648767791-00dcc994a43e' }
];

const imageUrl = (id, width = 120, height = width) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&h=${height}&q=82`;

function Avatar({ image, name, size = 'normal', priority = false }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = image
    ? (/^https?:\/\//i.test(image) ? image : imageUrl(image))
    : '';

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [source]);

  if (!source || failed) {
    return <span className={`avatar ${size} avatar-empty`} role="img" aria-label={`${name || 'Member'} profile photo unavailable`} />;
  }


  return <img
    className={`avatar ${size}`}
    src={source}
    alt={name}
    loading={priority ? 'eager' : undefined}
    fetchpriority={priority ? 'high' : undefined}
    decoding="async"
    onLoad={() => setLoaded(true)}
    onError={() => setFailed(true)}
    style={{ visibility: loaded ? 'visible' : 'hidden' }}
  />;
}
function IconButton({ children, label, className = '' }) {
 return <button className={`icon-button ${className}`} type="button" aria-label={label} title={label}>{children}</button>;
}

function HomeView({ liked, setLiked, following, toggleFollowing, remotePosts = null, remoteStories = [], storiesLoading = false, storiesError = '', onRetryStories, onCreatePost, onCreateStory, onCreateReel, onToggleLike, userAvatar, userName, supabase, currentUser, onCommentAdded, accessToken, storyViewer, setStoryViewer, onDeleteStory }) {
 const [draft, setDraft] = useState('');
 const [audience, setAudience] = useState('public');
 const [expandedPostIds, setExpandedPostIds] = useState(() => new Set());
 const [feedMode, setFeedMode] = useState('space');
 const [followedAuthorIds, setFollowedAuthorIds] = useState([]);
 const [followingLoading, setFollowingLoading] = useState(false);
 const [followingError, setFollowingError] = useState('');
 const [followingRetry, setFollowingRetry] = useState(0);
 const [storyOptionsOpen, setStoryOptionsOpen] = useState(false);
 const [storyDeleteOpen, setStoryDeleteOpen] = useState(false);
 const [storyDeleteBusy, setStoryDeleteBusy] = useState(false);
 const [storyDeleteError, setStoryDeleteError] = useState('');
 const [failedStoryMedia, setFailedStoryMedia] = useState(() => new Set());
 const [commentPost, setCommentPost] = useState(null);
 const [comments, setComments] = useState([]);
 const [commentDraft, setCommentDraft] = useState('');
 const [commentBusy, setCommentBusy] = useState(false);
 const [reportPost, setReportPost] = useState(null);
 const [reportReason, setReportReason] = useState('spam');
 const [reportDescription, setReportDescription] = useState('');
 const [reportBusy, setReportBusy] = useState(false);
 const [mediaFile, setMediaFile] = useState(null);

 useEffect(() => {
  setStoryOptionsOpen(false);
  setStoryDeleteOpen(false);
  setStoryDeleteError('');
 }, [storyViewer?.id]);

 async function confirmStoryDeletion() {
  if (!storyViewer || storyViewer.user_id !== currentUser?.id || !onDeleteStory || storyDeleteBusy) return;
  setStoryDeleteBusy(true);
  setStoryDeleteError('');
  try {
   await onDeleteStory(storyViewer);
   setStoryDeleteOpen(false);
   setStoryViewer(null);
  } catch (error) {
   setStoryDeleteError(error.message || 'This story could not be deleted.');
  } finally {
   setStoryDeleteBusy(false);
  }
 }

 useEffect(() => {
  if (feedMode !== 'following') return undefined;
  if (!supabase || !currentUser?.id) {
   setFollowedAuthorIds([]);
   setFollowingError('Sign in to view posts from accounts you follow.');
   setFollowingLoading(false);
   return undefined;
  }

  let active = true;
  async function loadFollowedAuthors() {
   setFollowingLoading(true);
   setFollowingError('');
   try {
    const { data, error } = await supabase.from('follows').select('followed_id').eq('follower_id', currentUser.id);
    if (error) throw error;
    if (active) setFollowedAuthorIds((data || []).map((row) => row.followed_id));
   } catch (error) {
    if (active) setFollowingError(error.message || 'Your Following feed could not be loaded.');
   } finally {
    if (active) setFollowingLoading(false);
   }
  }

  loadFollowedAuthors();
  return () => { active = false; };
 }, [feedMode, supabase, currentUser?.id, followingRetry]);

 function publish() {
 if (!draft.trim() && !mediaFile) return;
 if (onCreatePost) {
 const content = draft.trim();
 setDraft('');
 onCreatePost(content, mediaFile, audience);
 setMediaFile(null);
 return;
 }
 window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:'Publishing is unavailable until you sign in to a connected Ofsocio account.'}));
 }

 async function openComments(post) {
 if (!supabase || !currentUser?.id) return;
 setCommentPost(post); setComments([]);
 try {
 const { data, error } = await supabase.from('comments').select('id,post_id,author_id,body,created_at').eq('post_id',post.id).order('created_at',{ascending:true}).limit(100);
 if(error)throw error;
 const ids=[...new Set((data||[]).map(row=>row.author_id))];let profiles=[];
 if(ids.length){const result=await supabase.from('profiles').select('id,display_name,username').in('id',ids);if(result.error)throw result.error;profiles=result.data||[];}
 const map=new Map(profiles.map(profile=>[profile.id,profile]));setComments((data||[]).map(row=>({...row,author:map.get(row.author_id)||{}})));
 }catch(error){window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:error.message}));}
 }

 async function submitComment(event) {
 event.preventDefault(); if(!commentPost||!commentDraft.trim())return;
 setCommentBusy(true);
 try{
 const {data,error}=await supabase.from('comments').insert({post_id:commentPost.id,author_id:currentUser.id,body:commentDraft.trim()}).select('id,post_id,author_id,body,created_at').single();
 if(error)throw error;
 setComments(rows=>[...rows,{...data,author:{display_name:userName||currentUser.email?.split('@')[0]||'You'}}]);setCommentDraft('');onCommentAdded?.(commentPost.id);
 }catch(error){window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:error.message}));}
 finally{setCommentBusy(false);}
 }

 async function submitReport(event) {
 event.preventDefault(); if(!reportPost||!supabase||!currentUser?.id)return;
 setReportBusy(true);
 try{
 const {error}=await supabase.from('content_reports').insert({reporter_id:currentUser.id,target_type:'post',target_id:reportPost.id,reason:reportReason,description:reportDescription.trim(),status:'open'});
 if(error)throw error;
 setReportPost(null);setReportDescription('');window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:'Report submitted to the Ofsocio safety team.'}));
 }catch(error){window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:error.message}));}
 finally{setReportBusy(false);}
 }

 async function sharePost(post) {
 const url=`${window.location.origin}/?post=${post.id}`;
 try{if(navigator.share)await navigator.share({title:'Ofsocio post',url});else{await navigator.clipboard.writeText(url);window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:'Post link copied.'}));}}
 catch(error){if(error?.name!=='AbortError')window.dispatchEvent(new CustomEvent('ofsocio:notice',{detail:error.message||'Could not share this post.'}));}
 }

  const visiblePosts = remotePosts === null ? [] : remotePosts.map((post) => ({
    id: post.id,
    authorId: post.author_id,
    createdAt: post.created_at || post.createdAt,
    author: post.author,
    name: post.author?.display_name || post.author?.username || 'Ofsocio member',
    username: post.author?.username || '',
    visibility: post.visibility || 'public',
    location: (post.created_at || post.createdAt)
      ? new Date(post.created_at || post.createdAt).toLocaleString()
      : 'Date unavailable',
    image: post.author?.avatar_url || '',
    text: post.body || '',
    photo: 'photo-1473116763249-2faaef81ccda',
    photoUrl: post.mediaUrls?.[0] || null,
    caption: post.mediaUrls?.length ? 'Shared with your circle' : '',
    likes: String(post.likeCount ?? 0),
    replies: String(post.replyCount ?? 0)
  }));
 const feedPosts = feedMode === 'following'
  ? visiblePosts.filter((post) => followedAuthorIds.includes(post.authorId))
  : visiblePosts;

 return <>
 <div className="home-content-card">
 <div className="home-feed-tabs" role="group" aria-label="Choose your home feed">
  <button type="button" aria-pressed={feedMode === 'space'} className={feedMode === 'space' ? 'active' : ''} onClick={() => setFeedMode('space')}>Your Space</button>
  <button type="button" aria-pressed={feedMode === 'following'} className={feedMode === 'following' ? 'active' : ''} onClick={() => setFeedMode('following')}>Following</button>
 </div>
 <div className="stories-strip">
  <div className="story-create-stack">
    <button className="story-create-card story-create-story" type="button" onClick={() => onCreateStory?.()}>
      <span className="story-create-icon">+</span>
      <span>Create Story</span>
    </button>
    <button className="story-create-card story-create-reel" type="button" onClick={() => onCreateReel?.()}>
      <span className="story-create-icon">▶</span>
      <span>Create Reel</span>
    </button>
  </div>
  <div className="story-members-row">
         {storiesLoading && remoteStories.length === 0 && (
           <div className="story-feed-state" role="status" aria-live="polite">
             <strong>Loading Stories</strong>
             <span>Checking for recent Stories from your community.</span>
           </div>
         )}
         {storiesError && (
           <div className="story-feed-state is-error" role="alert">
             <strong>Stories could not be loaded.</strong>
             <span>{storiesError}</span>
             <button className="button outline small-button" type="button" onClick={() => onRetryStories?.()}>Try again</button>
           </div>
         )}
         {!storiesLoading && !storiesError && remoteStories.length === 0 && (
           <div className="story-feed-state" role="status">
             <strong>No active Stories yet</strong>
             <span>Published Stories from your community will appear here.</span>
           </div>
         )}
         {remoteStories.map(story => {
           const authorName =
             story.author?.display_name ||
             story.author?.username ||
             'Ofsocio member';

           const mediaUrl = story.signed_url || '';
           const mediaErrorKey = `${story.id}:${mediaUrl}`;
           const mediaFailed = Boolean(story.media_url_error) || failedStoryMedia.has(mediaErrorKey);

           const mediaType = String(story.media_type || '').toLowerCase();
           const isVideo = mediaType.startsWith('video/');

           return (
             <button
               className="story story-preview-card"
               key={story.id}
               type="button"
               disabled={!mediaUrl || mediaFailed}
               onClick={() => {
                 if (mediaUrl && !mediaFailed) setStoryViewer(story);
               }}
               aria-label={mediaFailed ? `Story from ${authorName} is unavailable` : `View story from ${authorName}`}
               title={story.media_url_error || `View story from ${authorName}`}
             >
               <span className="story-preview-media">
                 {mediaUrl && !mediaFailed ? (
                   isVideo ? (
                     <video
                       src={mediaUrl}
                       muted
                       autoPlay
                       loop
                       playsInline
                       preload="metadata"
                       onError={() => setFailedStoryMedia(current => new Set(current).add(mediaErrorKey))}
                     />
                   ) : (
                     <img
                       src={mediaUrl}
                       alt={`${authorName}'s published story`}
                       loading="lazy"
                       onError={() => setFailedStoryMedia(current => new Set(current).add(mediaErrorKey))}
                     />
                   )
                 ) : <span className="story-preview-unavailable" title={story.media_url_error || undefined}>{mediaFailed ? 'Story media is unavailable' : 'Preview unavailable'}</span>}
               </span>

               <span className="story-preview-avatar">
                 <Avatar
                   image={story.author?.avatar_url || ''}
                   name={authorName}
                 />
               </span>

               <span className="story-preview-name">
                 {authorName}
               </span>
             </button>
           );
         })}


  </div>
</div> <section className="composer panel"><Avatar image={userAvatar || ''} name={userName || 'You'} /><div className="composer-main"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="What would you like to share?" aria-label="Write a post" /><div className="composer-actions">
 <div className="composer-tools" aria-label="Post options">
 <label className="composer-file-button" title="Attach a photo or video"><MobileNavIcon name="photo" size={17}/><span>Photo/video</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm" hidden onChange={event=>setMediaFile(event.target.files?.[0]||null)}/></label>
 <button type="button" className="composer-story-action" onClick={() => onCreateStory?.()} title="Create a story"><MobileNavIcon name="story" size={17}/><span>Story</span></button>
 <label className="composer-audience-control"><MobileNavIcon name="audience" size={17}/><select aria-label="Post audience" value={audience} onChange={event => setAudience(event.target.value)}><option value="public">Everyone</option><option value="followers">Followers</option><option value="only_me">Only you</option></select></label>
 </div>
 {mediaFile && <div className="composer-selected-media"><span>Attached: {mediaFile.name}</span><button type="button" onClick={()=>setMediaFile(null)} aria-label="Remove attachment"><MobileNavIcon name="close" size={15}/></button></div>}
 <button className="button primary small-button composer-share-button" type="button" onClick={publish} disabled={!draft.trim()&&!mediaFile} aria-label="Share post"><span>Share post</span><MobileNavIcon name="share" size={16}/></button>
 </div></div></section>
 <div className="feed-toolbar"><div><span className="eyebrow">YOUR COMMUNITY</span><h2>{feedMode === 'following' ? 'People you follow' : 'Latest from your world'}</h2><p>{feedMode === 'following' ? 'Posts from accounts you follow.' : 'Updates from people and communities across your space.'}</p></div></div>
 {feedMode === 'following' && followingLoading ? <section className="home-empty-state panel" role="status" aria-live="polite"><div className="home-empty-copy"><span className="eyebrow">FOLLOWING</span><h2>Loading posts from your follows...</h2><p>We're checking the accounts you follow.</p></div></section>
 : feedMode === 'following' && followingError ? <section className="home-empty-state panel" role="alert"><div className="home-empty-copy"><span className="eyebrow">FEED UNAVAILABLE</span><h2>Following posts could not be loaded.</h2><p>{followingError}</p><button className="button outline" type="button" onClick={() => setFollowingRetry((retry) => retry + 1)}>Try again</button></div></section>
 : feedPosts.length === 0 && feedMode === 'following' ? <section className="home-empty-state panel"><div className="home-empty-copy"><span className="eyebrow">YOUR FOLLOWING FEED</span><h2>No posts from accounts you follow yet.</h2><p>Follow members to see their posts here. Your Space continues to show the existing general feed.</p><button className="button outline" type="button" onClick={() => window.dispatchEvent(new CustomEvent('ofsocio:navigate', { detail: 'discover' }))}>Discover members</button></div></section>
 : feedPosts.length === 0 ? <section className="home-empty-state panel"><div className="home-empty-copy"><span className="eyebrow">A FRESH START</span><h2>Your feed is ready to grow.</h2><p>Updates from people and communities you follow will appear here. Share a post or discover your community to get started.</p><div className="home-empty-actions"><button className="button primary" type="button" onClick={()=>document.querySelector('.composer textarea')?.focus()}>Create your first post</button><button className="button outline" type="button" onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:navigate',{detail:'discover'}))}>Discover people</button><button className="button outline" type="button" onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:navigate',{detail:'groups'}))}>Explore groups</button></div></div></section> : <div className="feed-list">{feedPosts.map((post) => <article className="post panel" data-post-id={post.id} tabIndex={-1} key={post.id}>
   <header className="post-header">
     <Avatar image={post.image} name={post.name} />

     <div className="post-by">
       <strong>
         {post.name}{' '}
         {post.author?.personal_verified && (
           <span
             className="verified"
             title="Personally verified"
             aria-label="Personally verified"
           >
             <MobileNavIcon name="check" size={12} />
           </span>
         )}
       </strong>

       {post.username && (
         <span>@{post.username}</span>
       )}

       <span>{post.location}</span>

       <span className="post-audience">
         {post.visibility === 'public'
           ? '🌐 Everyone'
           : post.visibility === 'followers'
             ? '👥 Followers'
             : post.visibility === 'only_me'
               ? '🔒 Only you'
               : 'Audience'}
       </span>
     </div>

     <button
       className="more-button"
       type="button"
       aria-label="Report post"
       title="Report post"
       onClick={() => setReportPost(post)}
     >
       <MobileNavIcon name="moreVertical" size={18} />
     </button>
   </header>

 {(() => {
 const postText = String(post.text || '');
 const isLongPost = postText.length > 280;
 const isExpanded = expandedPostIds.has(post.id);
 const visibleText = isLongPost && !isExpanded ? `${postText.slice(0, 280).trimEnd()}…` : postText;
 return <><p className="post-copy">{visibleText}</p>{isLongPost && <button className="post-expand-toggle" type="button" aria-expanded={isExpanded} onClick={() => setExpandedPostIds(current => { const next = new Set(current); if (next.has(post.id)) next.delete(post.id); else next.add(post.id); return next; })}>{isExpanded ? 'Show less' : 'Show more'}</button>}</>;
})()}{(post.photoUrl || post.caption) && <div className="post-image"><img src={post.photoUrl || imageUrl(post.photo, 900, 600)} alt={post.caption} />{post.caption && <span className="image-caption">{post.caption}</span>}</div>}
 <div className="post-reactions"><span className="reaction-stack" aria-hidden="true"><MobileNavIcon name="heart" size={14}/></span><span>{post.likes} appreciations</span><span className="reply-count">{post.replies} replies</span></div>
 <div className="post-actions"><button type="button" className={liked.includes(post.id) ? 'is-liked' : ''} aria-pressed={liked.includes(post.id)} onClick={() => onToggleLike ? onToggleLike(post.id, liked.includes(post.id)) : setLiked((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id])}><MobileNavIcon name="heart" size={17}/> <span>Appreciate</span></button><button type="button" onClick={()=>openComments(remotePosts?.find(item=>item.id===post.id)||post)}><MobileNavIcon name="reply" size={17}/> <span>Reply</span></button><button type="button" onClick={()=>sharePost(post)}><MobileNavIcon name="share" size={17}/> <span>Share</span></button></div>
 </article>)}</div>}
 <aside className="mobile-suggestions panel"><div className="section-title"><div><span className="eyebrow">DISCOVER</span><h2>Find your next circle</h2></div><button className="text-link" type="button" onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:navigate',{detail:'friends'}))}>Search members </button></div></aside>
 </div>
 {reportPost&&<div className="comments-overlay" role="dialog" aria-modal="true"><section className="comments-modal panel report-modal"><header><h2>Report this post</h2><button type="button" onClick={()=>setReportPost(null)} aria-label="Close report">x</button></header>
<p className="support-note">Reports are reviewed by authorized Ofsocio staff. Please report content that violates community rules.</p><form onSubmit={submitReport}><label>Reason<select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option value="spam">Spam or misleading</option><option value="harassment">Harassment or bullying</option><option value="hate">Hate or abusive content</option><option value="scam">Scam or fraud</option><option value="unsafe">Unsafe content</option><option value="other">Other</option></select></label><textarea value={reportDescription} onChange={e=>setReportDescription(e.target.value)} placeholder="Additional details (optional)" maxLength={2000}/><button className="button primary" disabled={reportBusy}>{reportBusy?'Submitting...':'Submit report'}</button></form></section></div>}
 {commentPost&&<div className="comments-overlay" role="dialog" aria-modal="true"><section className="comments-modal panel"><header><h2>Replies</h2><button type="button" onClick={()=>setCommentPost(null)} aria-label="Close replies">x</button></header>
<div className="comments-list">{comments.length?comments.map(comment=><article className="comment-row" key={comment.id}><strong>{comment.author?.display_name||comment.author?.username||'Ofsocio member'}</strong><p>{comment.body}</p><small>{new Date(comment.created_at).toLocaleString()}</small></article>):<div className="empty-state">No replies yet. Start the conversation.</div>}</div><form onSubmit={submitComment}><textarea value={commentDraft} onChange={e=>setCommentDraft(e.target.value)} placeholder="Write a reply..." maxLength={2000} required/><button className="button primary" disabled={commentBusy}>{commentBusy?'Sending...':'Reply'}</button></form></section></div>}
 {storyViewer && <>
  <div className="story-viewer" role="dialog" aria-modal="true" aria-label="Story viewer">
   <button className="story-viewer-close" onClick={() => setStoryViewer(null)} type="button" aria-label="Close story">×</button>
   {storyViewer.user_id === currentUser?.id && <div className="story-viewer-options">
    <button className="story-viewer-menu-trigger" type="button" aria-label="Story options" aria-haspopup="menu" aria-expanded={storyOptionsOpen} onClick={() => setStoryOptionsOpen(open => !open)}><MobileNavIcon name="moreVertical" size={20}/></button>
    {storyOptionsOpen && <div className="story-viewer-menu" role="menu"><button type="button" role="menuitem" onClick={() => { setStoryOptionsOpen(false); setStoryDeleteError(''); setStoryDeleteOpen(true); }}>Delete Story</button></div>}
   </div>}
   {storyViewer.signed_url ? (
    storyViewer.media_type === 'video' ? (
     <video src={storyViewer.signed_url} controls autoPlay playsInline/>
    ) : (
     <img src={storyViewer.signed_url} alt={storyViewer.caption || 'Story'}/>
    )
   ) : (
    <div className="story-media-unavailable" role="status">
     This story's media is currently unavailable. Please try again later.
    </div>
   )}
   <div className="story-viewer-caption"><strong>{storyViewer.author?.display_name || storyViewer.author?.username || 'Ofsocio member'}</strong><p>{storyViewer.caption}</p><small>Expires {new Date(storyViewer.expires_at).toLocaleString()}</small></div>
  </div>
  {storyDeleteOpen && <div className="story-delete-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !storyDeleteBusy) setStoryDeleteOpen(false); }}>
   <section className="story-delete-dialog panel" role="alertdialog" aria-modal="true" aria-labelledby="story-delete-title" aria-describedby="story-delete-description">
    <h2 id="story-delete-title">Delete Story</h2>
    <p id="story-delete-description">Delete this story? This action cannot be undone.</p>
    {storyDeleteError && <p className="story-delete-error" role="alert">{storyDeleteError}</p>}
    <div className="story-delete-actions"><button className="button outline" type="button" onClick={() => setStoryDeleteOpen(false)} disabled={storyDeleteBusy}>Cancel</button><button className="button danger" type="button" onClick={confirmStoryDeletion} disabled={storyDeleteBusy}>{storyDeleteBusy ? 'Deleting…' : 'Delete Story'}</button></div>
   </section>
  </div>}
 </>}
 </>;
}

function FriendsView({ following, toggleFollowing }) {
 const [tab, setTab] = useState('Discover');
 return <><div className="view-heading"><div><div className="eyebrow">YOUR PEOPLE, YOUR PACE</div><h1>Circles</h1><p>Friendship and following, kept intentionally separate.</p></div><button className="button primary">Find people <span></span></button></div><div className="segmented">{['Discover', 'Requests', 'Following', 'Followers'].map((item) => <button className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item} type="button">{item}{item === 'Requests' && <b>2</b>}</button>)}</div><div className="people-grid">{(tab === 'Requests' ? people.slice(1) : people).map((person, index) => <article className="person-card panel" key={person.name}><div className={`person-cover cover-${index}`} /><Avatar image={person.image} name={person.name} size="large" /><div className="person-info"><h3>{person.name}</h3><span>{person.detail}</span><p>{index === 0 ? 'Collecting places, people and small moments.' : 'Good conversations start somewhere.'}</p><div className="mutuals"><span className="mini-faces">...</span> {12 + index * 6} mutuals</div><button className={`button ${following.includes(person.name) ? 'outline' : 'primary'} full-button`} onClick={() => toggleFollowing(person.name)} type="button">{following.includes(person.name) ? 'Following' : tab === 'Requests' ? 'Accept request' : '+ Follow'}</button>{tab === 'Requests' && <button className="text-button" type="button">Decline</button>}</div></article>)}</div></>;
}

function MessagesView(props) { return <LiveMessagesView {...props}/>; }

function GroupsView(props) { return <LiveGroupsView {...props}/>; }

function BusinessView(props) { return <LiveBusinessView {...props}/>; }

function MembershipView({ catalog, profile, accessToken, onCheckout, initialPlan = 'free' }) {
 const [selected, setSelected] = useState(initialPlan);
 useEffect(() => { setSelected(initialPlan); }, [initialPlan]);
 const [billingPeriod, setBillingPeriod] = useState('monthly');
 const countryCode = profile?.country_code?.trim()?.toUpperCase();
 const plans = [
 {
 code: 'free', name: 'Ofsocio Free', stage: 'STAGE 01 | PERSONAL', color: 'free',
 price: 'Always free', summary: 'A complete starting point for connecting and participating.',
 benefits: [
 ['Your social space', 'Personal profile, profile photo and bio', 'Feed, posts, comments and reactions', 'Circles, followers and following'],
 ['Community', 'Groups and community discovery', 'Member search and direct messaging', 'Stories where available'],
 ['Trust and control', 'Privacy settings and account controls', 'Report and block tools', 'Customer support access']
 ], eligibility: 'Available to every member. No paid membership or identity verification required for core social features.'
 },
 {
 code: 'premium', name: 'Ofsocio Premium', stage: 'STAGE 02 | CREATOR', color: 'premium',
 price: null, summary: 'Creator-focused tools for members who want to grow and understand their audience.',
 benefits: [
 ['Creator identity', 'Enhanced creator profile presentation', 'Premium profile styling and creator tools'],
 ['Audience insights', 'Expanded content performance insights when analytics are connected', 'Creator growth and audience engagement tools'],
 ['Creation and discovery', 'Premium creator features as they become available', 'Eligible promotional tools subject to review'],
 ['Trust requirements', 'Individual identity verification for features that require it']
 ], eligibility: 'Some benefits require verified identity, enabled analytics or an approved promotion workflow. Unavailable tools must be labelled and not presented as active.'
 },
 {
 code: 'business_pro', name: 'Ofsocio Business / Pro', stage: 'STAGE 03 | BUSINESS', color: 'pro',
 price: null, summary: 'A professional presence for registered and unregistered businesses, brands and organisations.',
 benefits: [
 ['Business presence', 'Business page with contact details and address', 'Business category and registration status', 'Public business profile sharing'],
 ['Products and services', 'Business catalog for products and services', 'Business documents kept in private owner storage', 'External website, email and phone contact links'],
 ['Business growth', 'Business insights when analytics are enabled', 'Boost and promotion entry point, subject to ad review', 'Business verification for eligible tools'],
 ['Trust requirements', 'Business verification and authorised representative KYC where required']
 ], eligibility: 'Business verification is required for verified-business claims and restricted Business / Pro tools. Boosting requires a connected campaign, budget and review workflow.'
 }
 ];
 const activePlan = plans.find(plan => plan.code === selected) || plans[0];
 const configuredPlan = catalog?.plans?.find(item => item.code === activePlan.code);
 const price = catalog?.prices?.find(item => item.plan_code === activePlan.code && item.country_code === countryCode && item.billing_period === billingPeriod && (!profile?.preferred_currency || item.currency === profile.preferred_currency));
 const priceLabel = activePlan.code === 'free' ? 'Always free' : price ? `${price.currency} ${Number(price.amount).toLocaleString()} / ${billingPeriod}` : 'Price not configured for your region';
 return <>
 <div className="view-heading"><div><div className="eyebrow">MEMBERSHIP FOR EVERY STAGE</div><h1>Membership</h1><p>Choose the package that matches how you use Ofsocio. Each plan has its own benefits and eligibility requirements.</p></div></div>
 <div className="segmented billing-period" aria-label="Billing period">{['monthly', 'annual'].map(period => <button className={billingPeriod === period ? 'active' : ''} onClick={() => setBillingPeriod(period)} key={period} type="button">{period === 'monthly' ? 'Monthly' : 'Annual'}</button>)}</div>
 <div className="membership-grid">{plans.map(plan => {
 const configured = catalog?.plans?.find(item => item.code === plan.code);
 const planPrice = catalog?.prices?.find(item => item.plan_code === plan.code && item.country_code === countryCode && item.billing_period === billingPeriod && (!profile?.preferred_currency || item.currency === profile.preferred_currency));
 const planPriceLabel = plan.code === 'free' ? 'Always free' : planPrice ? `${planPrice.currency} ${Number(planPrice.amount).toLocaleString()} / ${billingPeriod}` : 'Regional price not configured';
 return <article className={`plan-card panel ${selected === plan.code ? 'selected' : ''}`} key={plan.code}>
 <div className={`plan-symbol ${plan.color}`}>{plan.color === 'free' ? <MobileNavIcon name="circle" size={16}/> : plan.color === 'premium' ? '' : ''}</div>
 <span className="eyebrow">{plan.stage}</span><h2>{configured?.display_name || plan.name}</h2><p className="plan-price">{planPriceLabel}</p><p className="plan-summary">{plan.summary}</p>
 <ul>{plan.benefits.flatMap(group => group.slice(1)).slice(0,5).map(feature => <li key={feature}><MobileNavIcon name="check" size={14}/>{feature}</li>)}</ul>
 <button className={`button ${plan.code === 'free' ? 'outline' : 'primary'} full-button`} type="button" onClick={() => { setSelected(plan.code); if (plan.code !== 'free' && planPrice) onCheckout?.(plan.code, billingPeriod); }}>{selected === plan.code ? 'Selected package' : plan.code === 'free' ? 'Choose Free' : planPrice ? 'Choose package' : 'View package benefits'}</button>
 </article>;
 })}</div>
 <section className="membership-details panel" aria-live="polite"><div className="membership-details-head"><div><span className="eyebrow">PACKAGE DETAILS</span><h2>{activePlan.name}</h2><p>{activePlan.summary}</p></div><span className="plan-price">{priceLabel}</span></div>
 <div className="membership-benefit-groups">{activePlan.benefits.map(group => <article className="membership-benefit-group" key={group[0]}><h3>{group[0]}</h3><ul>{group.slice(1).map(item => <li key={item}><MobileNavIcon name="check" size={14}/>{item}</li>)}</ul></article>)}</div>
 <div className="membership-eligibility"><strong>Eligibility and availability</strong><p>{activePlan.eligibility}</p></div>
 </section>
   {(activePlan.code === 'premium' || activePlan.code === 'business_pro') && (
     <AiSupportPanel accessToken={accessToken} />
   )}
 <div className="notice panel"><MobileNavIcon name="info" size={20}/><p>Checkout and payment are not enabled until regional prices, server-side payment verification and membership activation are configured. No payment will be taken from this preview.</p></div>
 </>;
}

function KycView({ applications = [], onSubmitApplication, accessToken }) {
 const [type, setType] = useState('individual');
 const [form, setForm] = useState({ legal_name: '', date_of_birth: '', country: 'NG', document_type: 'national_id', document_number: '', address: '', city: '', state: '', postal_code: '', business_name: '', registration_status: 'unregistered', registration_number: '', representative_name: '', representative_role: '' });
 const [files, setFiles] = useState({ document_front: null, document_back: null, selfie: null, proof_of_address: null, business_document: null });
 const [message, setMessage] = useState('');
 const getStatus = (applicationType) => applications.find(item => item.application_type === applicationType)?.status || 'not_started';
 const status = getStatus(type);
 const statusLabel = value => value === 'not_started' ? 'Not started' : String(value).replaceAll('_', ' ');
 const update = event => setForm(current => ({...current, [event.target.name]: event.target.value }));
 const chooseFile = event => setFiles(current => ({...current, [event.target.name]: event.target.files?.[0] || null }));
 const fileField = (name, label, accept) => <label className="kyc-file-field" key={name}>{label}<input type="file" name={name} accept={accept} onChange={chooseFile}/><small>{files[name]?.name || 'No file selected'}</small></label>;
 const submit = event => {
 event.preventDefault();
 setMessage('Secure identity verification is not connected yet. Your details and selected files have not been uploaded or saved. Please do not enter real identity information until Ofsocio connects its vetted KYC provider.');
 };
 return <>
 <div className="view-heading"><div><div className="eyebrow">IDENTITY AND BUSINESS TRUST</div><h1>Verification &amp; KYC</h1><p>Complete the relevant verification checklist for your account or organisation. Identity documents must be submitted through a secure, approved verification provider.</p></div></div>
 <div className="segmented kyc-type-switch"><button type="button" className={type === 'individual' ? 'active' : ''} onClick={() => { setType('individual'); setMessage(''); }}>Individual KYC</button><button type="button" className={type === 'business' ? 'active' : ''} onClick={() => { setType('business'); setMessage(''); }}>Business KYC</button></div>
 {type === 'business' && <section className="kyc-status-panel panel"><div><span className="eyebrow">APPLICATION STATUS</span><h2>Business and representative</h2><p>Current status: <strong>{statusLabel(status)}</strong></p></div><span className={`status-pill ${status === 'approved' ? 'approved' : status === 'not_started' ? '' : 'pending'}`}>{statusLabel(status)}</span></section>}
 {type === 'individual' && <PersonalVerificationCard accessToken={accessToken}/>}
 <form className="kyc-form panel" style={type === 'individual' ? { display: 'none' } : undefined} onSubmit={submit}>
 <div className="kyc-section-heading"><span>STEP 01</span><div><h2>{type === 'individual' ? 'Your legal identity' : 'Organisation details'}</h2><p>Information required by a regulated verification provider.</p></div></div>
 {type === 'individual' ? <div className="kyc-fields">
 <label>Full legal name<input name="legal_name" value={form.legal_name} onChange={update} autoComplete="off" placeholder="As shown on your identity document"/></label>
 <label>Date of birth<input type="date" name="date_of_birth" value={form.date_of_birth} onChange={update}/></label>
 <label>Country of residence<input name="country" value={form.country} onChange={update} maxLength={2} placeholder="NG"/></label>
 <label>Identity document type<select name="document_type" value={form.document_type} onChange={update}><option value="national_id">National identity card</option><option value="passport">Passport</option><option value="drivers_license">Driver's licence</option><option value="voter_card">Voter card (if provider accepts)</option></select></label>
 <label>Document number<input name="document_number" value={form.document_number} onChange={update} autoComplete="off" placeholder="Provider-required document number"/></label>
 <label>Residential address<input name="address" value={form.address} onChange={update} placeholder="Street and house number"/></label>
 <label>City<input name="city" value={form.city} onChange={update}/></label><label>State / region<input name="state" value={form.state} onChange={update}/></label><label>Postal code (if applicable)<input name="postal_code" value={form.postal_code} onChange={update}/></label>
 </div> : <div className="kyc-fields">
 <label>Legal business name<input name="business_name" value={form.business_name} onChange={update} placeholder="Registered or trading name"/></label>
 <label>Registration status<select name="registration_status" value={form.registration_status} onChange={update}><option value="registered">Registered</option><option value="unregistered">Not registered</option></select></label>
 {form.registration_status === 'registered' && <label>Registration number<input name="registration_number" value={form.registration_number} onChange={update}/></label>}
 <label>Authorised representative full name<input name="representative_name" value={form.representative_name} onChange={update}/></label><label>Representative role<input name="representative_role" value={form.representative_role} onChange={update} placeholder="Owner, director, authorised officer"/></label>
 <label>Business address<input name="address" value={form.address} onChange={update}/></label><label>City<input name="city" value={form.city} onChange={update}/></label><label>State / region<input name="state" value={form.state} onChange={update}/></label><label>Country<input name="country" value={form.country} onChange={update} maxLength={2}/></label>
 </div>}
 <div className="kyc-section-heading"><span>STEP 02</span><div><h2>Document checklist</h2><p>These are preview controls only. Files remain in this browser and are not uploaded.</p></div></div>
 <div className="kyc-file-grid">{type === 'individual' ? <>{fileField('document_front','Identity document - front','image/*,.pdf')}{fileField('document_back','Identity document - back (if applicable)','image/*,.pdf')}{fileField('selfie','Selfie / liveness image (provider requirement)','image/*')}{fileField('proof_of_address','Proof of address (if required)','image/*,.pdf')}</> : <>{fileField('business_document','Business registration / supporting document','image/*,.pdf')}{fileField('document_front','Representative identity document - front','image/*,.pdf')}{fileField('document_back','Representative identity document - back','image/*,.pdf')}{fileField('proof_of_address','Business address proof (if required)','image/*,.pdf')}</>}</div>
 <div className="kyc-consent"><input type="checkbox" id="kyc-consent"/><label htmlFor="kyc-consent">I understand verification is handled by an approved provider and that Ofsocio should only retain the verification result and provider reference where possible.</label></div>
 <button className="button primary" type="submit" disabled>{'Secure verification provider not connected'}</button>
 <p className="kyc-safety-note">Do not enter real personal data or select real identity documents in this preview. The form is not connected to a secure KYC provider or backend submission workflow.</p>
 {message && <div className="business-feedback error" role="status">{message}</div>}
 </form>
 <div className="privacy-callout"><span></span><p><strong>Privacy first.</strong> Ofsocio should not store raw identity documents in public storage. Production KYC must use a vetted provider, private upload/session flow, restricted staff access and an audit trail.</p></div>
 </>;
}

function SupportView() {
 const faqs = [
 { question: 'How do I make my profile private?', answer: 'Open Your profile, choose the Public / Private control, and confirm the change. Private profiles require approval for new follow requests.' },
 { question: 'Where can I update my account details?', answer: 'Open Your profile and choose Edit profile. Email changes are handled by Supabase Auth and may require confirmation. Phone number and date of birth are private account details.' },
 { question: 'How do I create a business page?', answer: 'Open Business, enter your business name and type, choose registered or unregistered status, and add your contact details. New pages start as drafts until you publish them.' },
 { question: 'How do I find people, businesses or topics?', answer: 'Open Discover to search members, browse businesses and communities, and explore topics. Use the top search for matching people and posts.' },
 { question: 'How do Events and Live work?', answer: 'Events can be published and members can RSVP. Live rooms can be scheduled with a stream link. Video is hosted by the selected external provider until Ofsocio adds native streaming.' },
 { question: 'How do I contact customer service?', answer: 'Open Customer Service to create a support ticket and review your existing cases. Staff replies and ticket status appear in your member support history.' }
 ];
 return <>
  <div className="view-heading">
   <div>
    <div className="eyebrow">ANSWERS, WITHOUT THE RUNAROUND</div>
    <h1>Help & FAQ</h1>
    <p className="faq-intro-copy">Clear answers about your account, safety and membership.</p>
   </div>
  </div>
  <div className="support-layout">
   <section className="support-main panel">
    <div className="support-head">
     <div className="support-spark" aria-hidden="true"></div>
     <div><strong>Frequently asked</strong><span>Account, privacy, business and community help</span></div>
    </div>
    <div className="faq-list">
     {faqs.map((item, index) => <details key={item.question}>
      <summary><span>{String(index + 1).padStart(2, '0')}</span>{item.question}<b>+</b></summary>
      <p>{item.answer}</p>
     </details>)}
    </div>
   </section>
   <aside className="support-sidebar panel">
    <span className="eyebrow">POPULAR TOPICS</span>
    {['Your account', 'Privacy & safety', 'Membership & billing', 'Groups & community'].map((item, index) => (
     <button className="topic-link" key={item} type="button" onClick={() => window.dispatchEvent(new CustomEvent('ofsocio:navigate', { detail: ['profile', 'privacy', 'membership', 'groups'][index] }))}>
      <span aria-hidden="true"></span>{item}<b aria-hidden="true"></b>
     </button>
    ))}
    <div className="human-help">
     <span>PERSONAL SUPPORT</span>
     <strong>Need a human?</strong>
     <p>Reach our support team for account-specific help.</p>
     <button className="text-link" type="button" onClick={() => window.dispatchEvent(new CustomEvent('ofsocio:navigate', { detail: 'support' }))}>Open a support case</button>
    </div>
   </aside>
  </div>
 </>;
}

function ProfileView({ isPrivate, setIsPrivate, following }) {
 const [tab, setTab] = useState('Posts');
 return <><div className="profile-cover"><div className="cover-lines"/><span className="profile-edit">Edit profile </span></div><section className="profile-summary panel"><Avatar image="photo-1534528741775-53994a69daeb" name="Ada Okafor" size="profile"/><div className="profile-details"><div className="profile-name-row"><div><h1>Ada Okafor <span className="verified"></span></h1><span>@adaokafor | Lagos, Nigeria</span></div><button className={`privacy-toggle ${isPrivate ? 'on' : ''}`} onClick={() => setIsPrivate(!isPrivate)} type="button"><span>{isPrivate ? '' : ''}</span>{isPrivate ? 'Private account' : 'Public account'}<i /></button></div><p>Collecting places, people and small moments. Designer, occasional ocean chaser.</p><div className="profile-stats"><span><strong>128</strong> posts</span><span><strong>2.4k</strong> followers</span><span><strong>{following.length}</strong> following</span></div></div></section><div className="profile-tabs">{['Posts', 'Stories', 'About', 'Friends'].map((item) => <button type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}</button>)}</div><div className="profile-content panel"><span className="eyebrow">{tab.toUpperCase()}</span><h2>{tab === 'Posts' ? 'A little more of Ada.' : tab === 'Stories' ? 'The last 24 hours.' : tab === 'About' ? 'The details that make a person.' : "People in Ada's circle."}</h2><p>{isPrivate ? 'Your account is private. Only approved followers can see protected posts and profile details.' : 'Your profile is public. Posts still follow their own audience settings.'}</p><div className="profile-photo-grid">{['photo-1473116763249-2faaef81ccda', 'photo-1500530855697-b586d89ba3ee', 'photo-1470252649378-9c29740c9fa8'].map((image) => <img src={imageUrl(image, 400, 400)} alt="Ada's recent post" key={image}/>)}</div></div></>;
}

function CentreView({ privacy = false, isPrivate, setIsPrivate }) {
 return <><div className="view-heading"><div><div className="eyebrow">{privacy ? 'YOUR DATA, YOUR DECISIONS' : 'ACCOUNT PROTECTION'}</div><h1>{privacy ? 'Privacy Centre' : 'Security Centre'}</h1><p>{privacy ? 'Manage the privacy control currently connected to your account.' : 'Only controls connected to real account security are shown as active.'}</p></div></div>
 <div className="live-feature-grid">
 {privacy ? <article className="live-feature-card panel"><span className="live-feature-kicker">CONNECTED SETTING</span><h3>Account visibility</h3><p>{isPrivate?'Your account is private. Follow requests require approval.':'Your account is public and can be discovered.'}</p><button className="button primary" type="button" onClick={()=>setIsPrivate(!isPrivate)}>{isPrivate?'Make account public':'Make account private'}</button></article>
 : <article className="live-feature-card panel"><span className="live-feature-kicker">SECURITY STATUS</span><h3>Security activity is not connected yet</h3><p>Ofsocio will show verified sign-in activity, active sessions and two-step verification here only after those controls are implemented and enforced by the authentication backend.</p><p className="live-feature-note">No simulated device count, fake alerts or decorative security switches are displayed.</p></article>}
 {privacy&&<article className="live-feature-card panel"><span className="live-feature-kicker">PRIVACY COMMITMENT</span><h3>Clear and accountable</h3><p>Privacy controls must reflect the actual database policy. We will not show local-only toggles for message requests, discovery tracking or data deletion as if they were saved.</p></article>}
 </div>
 </>;
}

function SearchResults({ term, supabase, currentUser, onNotice, onSearchChange, onOpenPerson, onOpenGroup, onOpenPost }) {
 const [peopleResults, setPeopleResults] = useState([]);
 const [postResults, setPostResults] = useState([]);
 const [groupResults, setGroupResults] = useState([]);
 const [followingIds, setFollowingIds] = useState([]);
 const [pendingRequests, setPendingRequests] = useState([]);
 const [busyId, setBusyId] = useState('');
 const [loading, setLoading] = useState(false);
 const [searchErrors, setSearchErrors] = useState({});
 useEffect(() => {
  const query = term.trim().replace(/[%,_]/g, ' ').replace(/\s+/g, ' ').slice(0, 64);
  let active = true;
  setPeopleResults([]);
  setPostResults([]);
  setGroupResults([]);
  setFollowingIds([]);
  setPendingRequests([]);
  setSearchErrors({});
  if (!supabase || !currentUser?.id || query.length < 2) {
   setLoading(false);
   return () => { active = false; };
  }

  setLoading(true);
  const timer = window.setTimeout(async () => {
   const [people, posts, groups] = await Promise.allSettled([
    searchPeople(currentUser.id, query),
    supabase.from('posts').select('id,author_id,body,created_at,visibility').ilike('body', `%${query}%`).order('created_at', { ascending: false }).limit(20).then(({ data, error }) => { if (error) throw error; return data || []; }),
    supabase.from('groups').select('id,owner_id,name,description,category,visibility,created_at').or(`visibility.eq.public,owner_id.eq.${currentUser.id}`).order('created_at', { ascending: false }).limit(100).then(({ data, error }) => { if (error) throw error; return data || []; })
   ]);
   if (!active) return;
   const peopleRows = people.status === 'fulfilled' ? people.value : [];
   const postRows = posts.status === 'fulfilled' ? posts.value : [];
   const groupRows = groups.status === 'fulfilled' ? groups.value : [];
   setPeopleResults(peopleRows);
   setPostResults(postRows);
   setGroupResults(groupRows.filter(group => `${group.name || ''} ${group.description || ''} ${group.category || ''}`.toLowerCase().includes(query.toLowerCase())).slice(0, 20));
   setSearchErrors({
    people: people.status === 'rejected' ? people.reason?.message || 'Member results could not be loaded.' : '',
    posts: posts.status === 'rejected' ? posts.reason?.message || 'Post results could not be loaded.' : '',
    communities: groups.status === 'rejected' ? groups.reason?.message || 'Community results could not be loaded.' : ''
   });

   if (peopleRows.length) {
    const [follows, requests] = await Promise.allSettled([
     supabase.from('follows').select('followed_id').eq('follower_id', currentUser.id).then(({ data, error }) => { if (error) throw error; return data || []; }),
     supabase.rpc('get_my_follow_requests').then(({ data, error }) => { if (error) throw error; return data || []; })
    ]);
    if (!active) return;
    if (follows.status === 'fulfilled') setFollowingIds(follows.value.map(row => row.followed_id));
    if (requests.status === 'fulfilled') setPendingRequests(requests.value.filter(row => row.direction === 'outgoing').map(row => row.profile_id));
    if (follows.status === 'rejected' || requests.status === 'rejected') setSearchErrors(value => ({ ...value, followState: 'Follow status could not be loaded.' }));
   }
   setLoading(false);
  }, 220);
  return () => { active = false; window.clearTimeout(timer); };
 }, [term, supabase, currentUser?.id]);

 async function toggleFollow(id) {
  setBusyId(id);
  try {
   if (followingIds.includes(id)) {
    const { error } = await supabase.from('follows').delete().eq('follower_id', currentUser.id).eq('followed_id', id);
    if (error) throw error;
    setFollowingIds(ids => ids.filter(value => value !== id));
   } else if (pendingRequests.includes(id)) {
    const { data, error } = await supabase.rpc('get_my_follow_requests');
    if (error) throw error;
    const request = (data || []).find(item => item.direction === 'outgoing' && item.profile_id === id);
    if (request) {
     const result = await supabase.rpc('cancel_ofsocio_follow_request', { p_request_id: request.request_id });
     if (result.error) throw result.error;
    }
    setPendingRequests(ids => ids.filter(value => value !== id));
   } else {
    const { data, error } = await supabase.rpc('request_ofsocio_follow', { p_target_id: id });
    if (error) throw error;
    if (data === 'following') setFollowingIds(ids => [...ids, id]);
    if (data === 'pending') setPendingRequests(ids => [...ids, id]);
   }
  } catch (error) { onNotice?.(error.message); }
  finally { setBusyId(''); }
 }

 const query = term.trim();
 return <section className="search-results-live" aria-busy={loading}>
  <div className="view-heading"><div><div className="eyebrow">SEARCH OFSOCIO</div><h1>{query.length >= 2 ? `Results for "${term}"` : "Find your people and ideas"}</h1><p>Search members, posts and communities across Ofsocio.</p></div></div>
  <label className="mobile-search-entry"><span aria-hidden="true">&#128269;</span><input autoFocus={typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches} value={term} onChange={event => onSearchChange?.(event.target.value)} placeholder="Search people, posts and communities" aria-label="Search Ofsocio"/></label>
  {loading && <p className="search-state" role="status" aria-live="polite">Searching Ofsocio...</p>}
  {!loading && query.length < 2 && <p className="search-state" role="status">Enter at least 2 characters to search.</p>}
  {query.length >= 2 && <>
   <section className="panel admin-report-panel" aria-labelledby="search-people-heading"><h2 id="search-people-heading">People</h2>
    {searchErrors.people ? <p className="search-state search-error" role="alert">{searchErrors.people}</p> : peopleResults.length ? peopleResults.map(person => <article className="admin-report-row search-person" key={person.id}><div><button className="search-result-open" type="button" onClick={() => onOpenPerson?.(person)}>{person.display_name || (person.username ? `@${person.username}` : 'Ofsocio member')}</button><p>{person.username ? `@${person.username}` : 'Ofsocio member'}{person.is_private ? ' | Private account' : ''}</p></div>{person.id !== currentUser.id && <button className="button outline small-button" disabled={busyId === person.id} onClick={() => toggleFollow(person.id)}>{busyId === person.id ? 'Working...' : followingIds.includes(person.id) ? 'Following' : pendingRequests.includes(person.id) ? 'Requested' : person.is_private ? 'Request to follow' : 'Follow'}</button>}</article>) : !loading && <div className="empty-state">No visible members found.</div>}
    {searchErrors.followState && <p className="search-state search-error" role="alert">{searchErrors.followState}</p>}
   </section>
   <section className="panel admin-report-panel" aria-labelledby="search-posts-heading"><h2 id="search-posts-heading">Posts</h2>
    {searchErrors.posts ? <p className="search-state search-error" role="alert">{searchErrors.posts}</p> : postResults.length ? postResults.map(post => <article className="admin-report-row" key={post.id}><button className="search-result-open" type="button" onClick={() => onOpenPost?.(post)}>{post.body || 'Open post'}</button><small>{new Date(post.created_at).toLocaleString()}</small></article>) : !loading && <div className="empty-state">No visible posts found.</div>}
   </section>
   <section className="panel admin-report-panel" aria-labelledby="search-communities-heading"><h2 id="search-communities-heading">Communities</h2>
    {searchErrors.communities ? <p className="search-state search-error" role="alert">{searchErrors.communities}</p> : groupResults.length ? groupResults.map(group => <article className="admin-report-row" key={group.id}><div><button className="search-result-open" type="button" onClick={() => onOpenGroup?.(group)}>{group.name}</button><p>{group.description || 'Ofsocio community'} | {group.visibility === 'public' ? 'Public' : 'Your private community'}</p></div></article>) : !loading && <div className="empty-state">No visible communities found.</div>}
   </section>
  </>}
 </section>;
}

function Sidebar({ view, setView, onSignOut, preview, exitLabel, currentUser, remoteProfile }) {
 const accountName = remoteProfile?.username || remoteProfile?.display_name || currentUser?.email?.split('@')[0] || 'Ofsocio member';
 return <aside className="desktop-sidebar"><a className="wordmark" href="#home" aria-label="Ofsocio home" onClick={(event) => { event.preventDefault(); setView('home'); }}><span className="ofsocio-wordmark" aria-label="Ofsocio"><span className="brand-of">Of</span><span className="brand-so">so</span><span className="brand-cio">cio</span></span><small className="ofsocio-tagline"><span className="brand-tag-social">social</span><span className="tag-separator"> | </span><span className="brand-tag-business">business</span><span className="tag-separator"> | </span><span className="brand-tag-commerce">commerce</span></small></a><button className="account-chip" type="button" onClick={() => setView('profile')} aria-label={`Open profile ${accountName}`}><Avatar image={remoteProfile?.avatar_url || ''} name={accountName}/><span className="account-chip-name"><strong>{accountName}</strong></span></button><div className="side-nav">{navigation.map((group) => <div className="nav-group" key={group.section}><div className="nav-caption">{group.section}</div>{group.items.map(([id, label]) => <button className={`side-link ${view === id ? 'active' : ''}`} type="button" key={id} onClick={() => setView(id)}><span className="side-link-label">{label}</span>{id === 'messages' && <i className="unread-dot"/>}</button>)}</div>)}</div><div className="sidebar-bottom"><button className="side-link" onClick={() => setView('privacy')} type="button">Privacy settings</button><button className="side-link" onClick={onSignOut} type="button">{exitLabel || (preview ? 'Exit preview' : 'Sign out')}</button></div></aside>;
}

function RightRail({ view, currentUser, remoteProfile }) {
 const name = remoteProfile?.username || remoteProfile?.display_name || currentUser?.email?.split('@')[0] || 'Ofsocio member';
 return <aside className="right-rail"><div className="rail-block profile-nudge"><div className="rail-heading"><span className="eyebrow">YOUR SPACE</span><button type="button" className="text-link" onClick={()=>window.dispatchEvent(new CustomEvent('ofsocio:navigate',{detail:'profile'}))}>Edit</button></div><div className="mini-profile"><Avatar image={remoteProfile?.avatar_url || ''} name={name} size="large"/><div><strong>{name}</strong><span>{remoteProfile?.username?`@${remoteProfile.username}`:currentUser?.email||''}</span></div></div><div className="profile-progress"><div><span>Account</span><strong>{remoteProfile?.is_private?'Private':'Public'}</strong></div><small>Keep your profile details current and choose your privacy in Profile.</small></div></div><div className="rail-promo"><span className="promo-star"></span><span className="eyebrow">OFSOCIO PLUS</span><h3>Turn your presence into opportunity.</h3><p>Unlock creator tools, promote your products and services, and access exclusive features.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('ofsocio:navigate', { detail: 'premium' }))}>Explore OFSOCIO PLUS </button></div><footer className="rail-footer ofsocio-official-footer"><strong className="ofsocio-footer-logo" aria-label="Ofsocio"><span className="brand-of">Of</span><span className="brand-so">so</span><span className="brand-cio">cio</span></strong><span>Social | Business | Commerce</span><span>200C Aba Owerri Road</span><span>Aba, Abia State, Nigeria 450272</span><span className="ofsocio-developer-credit">Developed by Ofsocio Technology</span><small>About | Community | Privacy | Terms<br/>(c) 2026 Ofsocio</small></footer></aside>;
}

export default function SocialShell({ preview = false, onExit, accessToken, exitLabel, supabase, currentUser }) {
 const [view, setView] = useState('home');
 const [theme, setTheme] = useState(() => {
  const savedTheme = window.localStorage.getItem('ofsocio-theme');
  return themeOptions.some(([value]) => value === savedTheme) ? savedTheme : 'light';
 });
 const [appearanceOpen, setAppearanceOpen] = useState(false);
 const [liked, setLiked] = useState([]);
 const [following, setFollowing] = useState([]);
 const [isPrivate, setIsPrivate] = useState(false);
 const [mobileMenu, setMobileMenu] = useState(false);
 const [search, setSearch] = useState('');
 const [discoverSearchSeed, setDiscoverSearchSeed] = useState('');
 const [groupSearchSeed, setGroupSearchSeed] = useState('');
 const [postToOpen, setPostToOpen] = useState('');
 const [showCreateChooser, setShowCreateChooser] = useState(false);
 const [startStoryCreation, setStartStoryCreation] = useState(0);
 const [startReelCreation, setStartReelCreation] = useState(0);
 const [remoteProfile, setRemoteProfile] = useState(null);
 const [remotePosts, setRemotePosts] = useState([]);
 const [remoteStories, setRemoteStories] = useState([]);
 const [storiesLoading, setStoriesLoading] = useState(Boolean(supabase && currentUser?.id));
 const [storiesError, setStoriesError] = useState('');
 const [storyViewer, setStoryViewer] = useState(null);
 const [storyRefreshKey, setStoryRefreshKey] = useState(0);
 const [membershipCatalog, setMembershipCatalog] = useState(null);
 const [membershipFocus, setMembershipFocus] = useState('free');
 const [notificationsOpen, setNotificationsOpen] = useState(false);
 const [kycApplications, setKycApplications] = useState([]);
 const [apiNotice, setApiNotice] = useState('');
 const refreshRemoteProfile = async () => {
  if (!supabase || !currentUser?.id) return;

  const { data, error } = await supabase
   .from('profiles')
   .select('id,username,display_name,bio,country_code,preferred_currency,avatar_url,is_private,follower_list_visibility,created_at')
   .eq('id', currentUser.id)
   .maybeSingle();

  if (error) throw error;

  let avatarUrl = data?.avatar_url || '';

  if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
   const { data: signed, error: signError } = await supabase.storage
    .from('avatars')
    .createSignedUrl(avatarUrl, 3600);

   if (signError) throw signError;
   if (!signed?.signedUrl) throw new Error('Could not create a profile photo URL.');

   avatarUrl = signed.signedUrl;
  }

  setRemoteProfile(previous => data ? {
   ...data,
   avatar_url: avatarUrl,
   personal_verified: previous?.personal_verified ?? false
  } : null);

  setIsPrivate(Boolean(data?.is_private));
 };

 useEffect(() => {
  window.localStorage.setItem('ofsocio-theme', theme);
 }, [theme]);

 // Keep the mobile navigation drawer accessible without affecting desktop layout.
 useEffect(() => {
  if (!mobileMenu) return undefined;
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  const handleKeyDown = (event) => {
   if (event.key === 'Escape') setMobileMenu(false);
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => {
   document.body.style.overflow = previousOverflow;
   window.removeEventListener('keydown', handleKeyDown);
  };
 }, [mobileMenu]);
 React.useEffect(() => {
 if (!apiNotice) return undefined;
 const timeout = window.setTimeout(() => setApiNotice(''), 5000);
 return () => window.clearTimeout(timeout);
 }, [apiNotice]);
 const mobileItems = [['home', 'home'], ['discover', 'discover'], ['create', 'create']];

 useEffect(() => {
 if (!supabase || !currentUser?.id) {
 setRemoteProfile(null); setRemotePosts([]); setRemoteStories([]);
 setStoriesLoading(false); setStoriesError('');
 return undefined;
 }
 let active = true;
 let storiesLoaded = false;
 setStoriesLoading(true);
 setStoriesError('');
 async function loadCore() {
 try {
 const profilePromise = (async () => {
 const profileResult = await supabase.from('profiles').select('id,username,display_name,bio,country_code,preferred_currency,avatar_url,is_private,follower_list_visibility,created_at').eq('id', currentUser.id).maybeSingle();
 if (profileResult.error) throw profileResult.error;

 let currentAvatar = profileResult.data?.avatar_url || '';
 if (currentAvatar && !/^https?:\/\//i.test(currentAvatar)) {
 const { data: signedAvatar, error: avatarSignError } = await supabase.storage.from('avatars').createSignedUrl(currentAvatar, 3600);
 if (avatarSignError) throw avatarSignError;
 if (!signedAvatar?.signedUrl) throw new Error('Supabase did not return a signed profile photo URL.');
 currentAvatar = signedAvatar.signedUrl;
 }

 if (active) {
 setRemoteProfile(profileResult.data ? {...profileResult.data, avatar_url: currentAvatar, personal_verified: false} : null);
 setIsPrivate(Boolean(profileResult.data?.is_private));
 }

 return profileResult;
 })();

 const [profileResult, feedResult, storyResult] = await Promise.all([
 profilePromise,
 supabase.from('posts').select('id,author_id,body,media_urls,visibility,created_at').order('created_at', { ascending: false }).limit(30),
 supabase.from('stories').select('id,user_id,media_path,media_type,caption,created_at,expires_at').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(40),
 ]);

 if (storyResult.error) throw storyResult.error;
 const authorIds = [...new Set([...(feedResult.data || []).map(post => post.author_id),...(storyResult.data || []).map(story => story.user_id)])];
 let authorProfiles = [];
 if (authorIds.length) {
 const authorResult = await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id', authorIds);
 if (authorResult.error) throw authorResult.error;
 authorProfiles = authorResult.data || [];
 }
 const badgeIds = [...new Set([...authorIds, currentUser.id])];
 let verifiedIds = new Set();
 if (badgeIds.length) {
 const badgeResult = await supabase.from('personal_verification_badges').select('user_id').in('user_id', badgeIds);
 if (!badgeResult.error) verifiedIds = new Set((badgeResult.data || []).map(row => row.user_id));
 }
 const authorMap = new Map();
 for (const profile of authorProfiles) {
 let avatar = profile.avatar_url || '';
 if (avatar && !avatar.startsWith('http')) {
 const { data: signed } = await supabase.storage.from('avatars').createSignedUrl(avatar, 3600);
 avatar = signed?.signedUrl || '';
 }
 authorMap.set(profile.id, {...profile, avatar_url: avatar, personal_verified: verifiedIds.has(profile.id) });
 }
 const stories = await Promise.all((storyResult.data || []).map(async story => {
 const { data: signed, error: signedError } = await supabase.storage.from('social-media').createSignedUrl(story.media_path, 3600);
 return {
  ...story,
  signed_url: signed?.signedUrl || '',
  media_url_error: signedError?.message || (!signed?.signedUrl ? 'Supabase did not return a secure Story media URL.' : ''),
  author: authorMap.get(story.user_id) || {}
 };
 }));
 if (active) {
 setRemoteStories(stories);
 setStoriesError('');
 setStoriesLoading(false);
 }
 storiesLoaded = true;
 if (feedResult.error) throw feedResult.error;
 const postIds = (feedResult.data || []).map(post => post.id);
 let reactionRows = [], commentRows = [];
 if (postIds.length) {
 const [reactions, comments] = await Promise.all([
 supabase.from('post_reactions').select('post_id,user_id').in('post_id', postIds),
 supabase.from('comments').select('post_id').in('post_id', postIds)
 ]);
 if (reactions.error) throw reactions.error; if (comments.error) throw comments.error;
 reactionRows = reactions.data || []; commentRows = comments.data || [];
 }
 if (!active) return;
 setRemoteProfile(current => current ? {...current, personal_verified: verifiedIds.has(currentUser.id)} : current);
 setRemotePosts(await Promise.all((feedResult.data || []).map(async post => {
 const mediaUrls = await Promise.all((post.media_urls || []).map(async value => {
 if (!value || value.startsWith('http')) return value;
 const { data: signed } = await supabase.storage.from('social-media').createSignedUrl(value, 3600);
 return signed?.signedUrl || '';
 }));
 return {...post, createdAt: post.created_at, mediaUrls, author: authorMap.get(post.author_id) || {}, likeCount: reactionRows.filter(row => row.post_id === post.id).length, replyCount: commentRows.filter(row => row.post_id === post.id).length, likedByMe: reactionRows.some(row => row.post_id === post.id && row.user_id === currentUser.id) };
 })));
 setLiked(reactionRows.filter(row => row.user_id === currentUser.id).map(row => row.post_id));
 } catch (error) {
  if (active) {
   setApiNotice(error.message || 'Could not load Ofsocio data.');
   if (!storiesLoaded) setStoriesError(error.message || 'Could not load published Stories.');
  }
 } finally {
  if (active) setStoriesLoading(false);
 }
 }
 loadCore();
 return () => { active = false; };
 }, [supabase, currentUser?.id, storyRefreshKey]);

 function navigate(next) {
 // A search query previously overrode every view, making the app appear stuck
 // until sign-out. Clear the search whenever a destination is selected.
 const destination = next === 'premium' ? 'membership' : next;
 setSearch('');
 setView(destination);
 setStoryViewer(null);
 if (next === 'premium') setMembershipFocus('premium');
 else if (destination === 'membership') setMembershipFocus('free');
 setMobileMenu(false);
 setNotificationsOpen(false);
 window.scrollTo({ top: 0, behavior: 'smooth' });
 }

 function openProfileStory(story) {
  if (!story?.signed_url) {
    return;
  }

  navigate('home');
  setStoryViewer(story);
}

 useEffect(() => {
  if (!postToOpen || view !== 'home') return;
  const postElement = [...document.querySelectorAll('[data-post-id]')].find(element => element.dataset.postId === postToOpen);
  if (postElement) {
   postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
   postElement.focus({ preventScroll: true });
  } else {
   setApiNotice('That post is not available in the current feed.');
  }
  setPostToOpen('');
 }, [postToOpen, view, remotePosts]);

 function openSearchPerson(person, term) {
  setDiscoverSearchSeed(person.username ? `@${person.username}` : term);
  navigate('discover');
 }

 function openSearchGroup(group) {
  setGroupSearchSeed(group.name || '');
  navigate('groups');
 }

 function openSearchPost(post) {
  setPostToOpen(post.id);
  navigate('home');
 }

 function chooseContentType(type) {
 setShowCreateChooser(false);
 setSearch('');
 if (type === 'post') {
 navigate('create');
 } else if (type === 'story') {
 navigate('profile');
 setStartStoryCreation(current => current + 1);
 window.setTimeout(() => setStartStoryCreation(0), 500);
 } else if (type === 'reel') {
 navigate('reels');
 setStartReelCreation(current => current + 1);
 window.setTimeout(() => setStartReelCreation(0), 500);
 }
 }

 async function updatePrivacy(nextValue) {
 const previousValue = isPrivate;
 setIsPrivate(nextValue); setApiNotice('');
 if (preview || !supabase || !currentUser?.id) return;
 try {
 const { data, error } = await supabase.rpc('update_my_profile_privacy', { p_is_private: nextValue, p_follower_list_visibility: remoteProfile?.follower_list_visibility || 'followers' });
 if (error) throw error;
 setRemoteProfile(current => ({...current, is_private: data?.is_private ?? nextValue }));
 } catch (error) { setIsPrivate(previousValue); setApiNotice(error.message); }
 }

 async function deleteOwnStory(story) {
  if (preview || !supabase || !currentUser?.id) throw new Error('Sign in to delete your story.');
  try {
   await createMediaService(supabase).deleteStory(currentUser.id, story);
  } catch (error) {
   if (!(error instanceof StoryMediaCleanupError) && !error?.storyRecordDeleted) throw error;
   setRemoteStories(current => current.filter(item => item.id !== story.id));
   setStoryRefreshKey(key => key + 1);
   setApiNotice(error.message || 'The Story was removed, but its stored media could not be cleaned up.');
   return;
  }
  setRemoteStories(current => current.filter(item => item.id !== story.id));
  setStoryRefreshKey(key => key + 1);
  setApiNotice('Story deleted.');
 }

 async function createPost(body, mediaFile = null, visibility = 'public') {
 if (preview || !supabase || !currentUser?.id) return;
 setApiNotice('');
 try {
 let mediaUrls = [];
 let uploadedPath = null;
 if (mediaFile) {
 const allowed = ['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm'];
 if (!allowed.includes(mediaFile.type) || mediaFile.size > 50 * 1024 * 1024) throw new Error('Choose JPG, PNG, WebP, GIF, MP4, MOV, or WebM up to 50 MB.');
 const ext = mediaFile.name.split('.').pop()?.toLowerCase() || 'bin';
 uploadedPath = `${currentUser.id}/posts/${Date.now()}.${ext}`;
 const { error: uploadError } = await supabase.storage.from('social-media').upload(uploadedPath, mediaFile, { contentType: mediaFile.type, upsert: false });
 if (uploadError) throw uploadError;
 mediaUrls = [uploadedPath];
 }
 const { data: post, error } = await supabase.from('posts').insert({ author_id: currentUser.id, body: body || '', media_urls: mediaUrls, visibility }).select('id,author_id,body,media_urls,visibility,created_at').single();
 if (error) { if(uploadedPath) await supabase.storage.from('social-media').remove([uploadedPath]); throw error; }
 let mediaPreviewIssue = false;
 const displayMediaUrls = await Promise.all((post.media_urls || []).map(async value => {
 if (!value || value.startsWith('http')) return value;
 const { data: signed, error: signedError } = await supabase.storage.from('social-media').createSignedUrl(value, 3600);
 if (signedError) { mediaPreviewIssue = true; return ''; }
 return signed?.signedUrl || '';
 }));
 setRemotePosts(current => [{...post, createdAt: post.created_at, mediaUrls: displayMediaUrls, likeCount: 0, replyCount: 0, author: { display_name: remoteProfile?.display_name || currentUser.email?.split('@')[0] || 'You', username: remoteProfile?.username, avatar_url: remoteProfile?.avatar_url } },...(current || [])]);
 setApiNotice(mediaPreviewIssue ? 'Post published. The media preview could not load; refresh after checking storage access.' : 'Post published.');
 return true;
 } catch (error) { setApiNotice(error.message); return false; }
 }

 async function toggleReaction(postId, alreadyLiked) {
 if (!supabase || !currentUser?.id) return;
 try {
 if (alreadyLiked) {
 const { error } = await supabase.from('post_reactions').delete().eq('post_id', postId).eq('user_id', currentUser.id);
 if (error) throw error;
 setLiked(current => current.filter(id => id !== postId));
 setRemotePosts(current => (current || []).map(post => post.id === postId ? {...post, likeCount: Math.max(0,(post.likeCount||0)-1) } : post));
 } else {
 const { error } = await supabase.from('post_reactions').insert({ post_id: postId, user_id: currentUser.id, reaction: 'like' });
 if (error) throw error;
 setLiked(current => [...current, postId]);
 setRemotePosts(current => (current || []).map(post => post.id === postId ? {...post, likeCount: (post.likeCount||0)+1 } : post));
 }
 } catch (error) { setApiNotice(error.message); }
 }

 function commentAdded(postId) {
 setRemotePosts(current => (current||[]).map(post=>post.id===postId?{...post,replyCount:(post.replyCount||0)+1}:post));
 }

 async function submitKyc(_applicationType) {
 setApiNotice('Verification application submission is not yet wired to a verified identity provider. No documents were collected.');
 }

 async function reviewKyc(_applicationId, _decision, _reasonCategory) {
 setApiNotice('KYC review is not enabled until the verified provider workflow and audit integration are configured.');
 }

 async function startCheckout(_planCode, _billingPeriod) {
 setApiNotice('Membership checkout is not enabled yet. Payments require server-side price, transaction verification, and platform billing compliance.');
 }

 React.useEffect(() => {
 const searchHandler = (event) => { setSearch(String(event.detail || '')); setView('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
 window.addEventListener('ofsocio:search', searchHandler);
 return () => window.removeEventListener('ofsocio:search', searchHandler);
 }, []);

 React.useEffect(() => {
 const handler = (event) => navigate(event.detail);
 const noticeHandler = (event) => setApiNotice(event.detail || '');
 window.addEventListener('ofsocio:navigate', handler);
 window.addEventListener('ofsocio:notice', noticeHandler);
 return () => { window.removeEventListener('ofsocio:navigate', handler); window.removeEventListener('ofsocio:notice', noticeHandler); };
 }, []);

 const toggleFollowing = (name) => setFollowing((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
 const titles = { home: 'Your Space', search: 'Search', promote: 'Promote', discover: 'Discover', friends: 'Circles', reels: 'Reels', messages: 'Messages', groups: 'Groups', events: 'Events', live: 'Live', business: 'Business', dashboard: 'Business Dashboard', profile: 'Your profile', membership: 'Membership', premium: 'Ofsocio Premium', kyc: 'Verification', support: 'Customer Service', faq: 'Help & FAQ', security: 'Security Centre', privacy: 'Privacy Centre' };

 return <div className={`ofsocio-app view-${view}`} data-theme={theme}>
 <Sidebar view={view} setView={navigate} onSignOut={onExit} preview={preview} exitLabel={exitLabel} currentUser={currentUser} remoteProfile={remoteProfile}/>
 <div className="app-body"><header className="topbar">
  <button className="top-avatar header-profile" onClick={() => navigate('profile')} type="button" aria-label="Your profile">
    <Avatar image={remoteProfile?.avatar_url || ''} name={remoteProfile?.display_name || currentUser?.email || 'Ofsocio member'} priority/>
  </button>
  <button className="mobile-brand header-brand-center" onClick={() => navigate('home')} type="button" aria-label="Ofsocio home">
    <span className="ofsocio-brand-lockup">
      <span className="ofsocio-wordmark" aria-label="Ofsocio">
        <span className="brand-letter brand-o1">o</span><span className="brand-letter brand-f">f</span><span className="brand-letter brand-s">s</span><span className="brand-letter brand-o2">o</span><span className="brand-letter brand-c">c</span><span className="brand-letter brand-i">i</span><span className="brand-letter brand-o3">o</span>
      </span>
    </span>
  </button>
  <div className="header-right">
    <div className="global-search">
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people, circles and ideas" aria-label="Search Ofsocio"/>
      <kbd>Ctrl K</kbd>
    </div>
    <div className="top-actions">
      <button className="top-create" onClick={() => setShowCreateChooser(true)} type="button"><span>+</span> Create</button>
      <button className="icon-button notification-button" type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}><MobileNavIcon name="alerts" size={19}/></button>
      <button className="icon-button appearance-trigger" type="button" aria-label="Appearance" aria-haspopup="dialog" aria-expanded={appearanceOpen} onClick={() => setAppearanceOpen(open => !open)}><MobileNavIcon name="appearance" size={19}/></button>
      <button className="mobile-more-trigger" type="button" aria-label="More navigation" aria-expanded={mobileMenu} aria-controls="ofsocio-mobile-more-menu" onClick={() => setMobileMenu(open => !open)}><MobileNavIcon name="moreVertical" size={20}/></button>
      {appearanceOpen && <div className="appearance-menu panel" role="dialog" aria-label="Choose appearance"><ThemeControl theme={theme} onThemeChange={nextTheme => { setTheme(nextTheme); setAppearanceOpen(false); }}/></div>}
    </div>
  </div>
</header>
<nav className="mobile-nav" aria-label="Mobile primary navigation">
  <button type="button" className={view === 'home' ? 'active' : ''} aria-label="Home" title="Home" aria-current={view === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>
    <MobileNavIcon name="home" size={24}/>
  </button>
  <button type="button" className={view === 'search' ? 'active' : ''} aria-label="Search" title="Search" aria-current={view === 'search' ? 'page' : undefined} onClick={() => navigate('search')}>
    <MobileNavIcon name="discover" size={24}/>
  </button>
  <button type="button" className={view === 'discover' ? 'active' : ''} aria-label="Discover" title="Discover" aria-current={view === 'discover' ? 'page' : undefined} onClick={() => navigate('discover')}>
    <MobileNavIcon name="compass" size={24}/>
  </button>
  <button type="button" className={view === 'profile' ? 'active' : ''} aria-label="Profile" title="Profile" aria-current={view === 'profile' ? 'page' : undefined} onClick={() => navigate('profile')}>
    <MobileNavIcon name="profile" size={24}/>
  </button>
  <button type="button" className={(view === 'membership' && membershipFocus === 'premium') ? 'active' : ''} aria-label="Upgrade" title="Upgrade" onClick={() => navigate('premium')}>
    <MobileNavIcon name="membership" size={24}/>
  </button>
</nav>
{mobileMenu && (
  <>
    <button
      type="button"
      className="ofsocio-menu-backdrop"
      aria-label="Close navigation menu"
      onClick={() => setMobileMenu(false)}
    />
    <nav
      id="ofsocio-mobile-more-menu"
      className="mobile-menu mobile-menu-text ofsocio-navigation-drawer"
      aria-label="Main navigation"
    >
      <div className="ofsocio-drawer-heading">
        <div>
          <span className="eyebrow">OFSOCIO NAVIGATION</span>
          <strong>Explore Ofsocio</strong>
        </div>
        <button type="button" onClick={() => setMobileMenu(false)}
          aria-label="Close menu">×</button>
      </div>

      <div className="ofsocio-drawer-scroll">
      <button type="button" className="ofsocio-drawer-link"
        onClick={() => navigate('home')}>
        <span>⌂</span> Home
      </button>

      {navigation.map((group) => (
        <section className="ofsocio-drawer-section" key={group.section}>
          <span className="ofsocio-drawer-label">{group.section}</span>
          {group.items.map(([id, label]) => (
            <button type="button" key={id}
              className={`ofsocio-drawer-link ${view === id ? 'active' : ''}`}
              onClick={() => navigate(id)}>
              <span aria-hidden="true">›</span>{label}
            </button>
          ))}
        </section>
      ))}

      </div>
      <div className="ofsocio-drawer-footer">
        <button type="button" className="ofsocio-drawer-link"
          onClick={() => {
            setMobileMenu(false);
            onExit();
          }}>
          <span>↪</span>
          {exitLabel || (preview ? 'Exit preview' : 'Sign out')}
        </button>
      </div>
    </nav>
  </>
)}
 {notificationsOpen && <section className="notification-panel panel" role="dialog" aria-label="Notifications"><div className="notification-panel-head"><div><span className="eyebrow">YOUR UPDATES</span><h2>Notifications</h2></div><button type="button" className="notification-close" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)}>x</button></div><div className="notification-empty"><span className="notification-empty-icon"></span><h3>You're all caught up</h3><p>When someone interacts with your posts, follows you, or sends an update, you'll see it here.</p><button type="button" className="text-link" onClick={() => navigate('privacy')}>Review account settings </button></div></section>}
 {showCreateChooser && <div className="create-choice-overlay" role="dialog" aria-modal="true" aria-labelledby="create-choice-title" onMouseDown={event => { if (event.target === event.currentTarget) setShowCreateChooser(false); }}><section className="create-choice-modal panel"><header><div><span className="eyebrow">SHARE SOMETHING</span><h2 id="create-choice-title">What would you like to create?</h2><p>Choose a format to continue.</p></div><button type="button" className="create-choice-close" onClick={() => setShowCreateChooser(false)} aria-label="Close create menu">x</button></header>
<div className="create-choice-options"><button type="button" onClick={() => chooseContentType('post')}><span className="create-choice-icon post-icon"></span><span><strong>Post</strong><small>Share an update, photo or video with your audience.</small></span><b></b></button><button type="button" onClick={() => chooseContentType('story')}><span className="create-choice-icon story-icon"></span><span><strong>Story</strong><small>Share a moment that disappears after 24 hours.</small></span><b></b></button><button type="button" onClick={() => chooseContentType('reel')}><span className="create-choice-icon reel-icon">Play</span><span><strong>Reel</strong><small>Publish a short video for the Ofsocio community.</small></span><b></b></button></div></section></div>}
 {preview && <div className="preview-banner"><span>LOCAL PREVIEW</span> Sample content and local-only interactions. Your Ofsocio account data is not connected in this preview.<button onClick={onExit} type="button">{exitLabel || 'Exit preview'} <b>x</b></button></div>}
 {!preview && apiNotice && <div className="member-toast" role="status" aria-live="polite">{apiNotice}</div>}
 <div className={`workspace workspace-${view}`}><main className="main-column" aria-label={titles[view]}>
 {(view === 'search' || search.trim()) ? <SearchResults term={search} supabase={supabase} currentUser={currentUser} onNotice={setApiNotice} onSearchChange={setSearch} onOpenPerson={person => openSearchPerson(person, search)} onOpenGroup={openSearchGroup} onOpenPost={openSearchPost}/> : <>
 {view === 'home' && <HomeView liked={liked} setLiked={setLiked} following={following} toggleFollowing={toggleFollowing} remotePosts={remotePosts} remoteStories={remoteStories} storiesLoading={storiesLoading} storiesError={storiesError} onRetryStories={() => setStoryRefreshKey(key => key + 1)} onCreatePost={accessToken && !preview ? createPost : undefined} onCreateStory={() => chooseContentType('story')} onCreateReel={() => chooseContentType('reel')} onToggleLike={toggleReaction} userAvatar={remoteProfile?.avatar_url} userName={remoteProfile?.display_name} supabase={supabase} currentUser={currentUser} onCommentAdded={commentAdded} accessToken={accessToken && !preview ? accessToken : undefined} storyViewer={storyViewer} setStoryViewer={setStoryViewer} onDeleteStory={preview ? undefined : deleteOwnStory}/>}
 {view === 'discover' && <DiscoverView supabase={supabase} user={currentUser} onNotice={setApiNotice} initialSearch={discoverSearchSeed} onSearchSeedConsumed={setDiscoverSearchSeed}/>}
 {view === 'events' && <EventsLiveView supabase={supabase} user={currentUser} mode="events" onNotice={setApiNotice}/>}
 {view === 'live' && <EventsLiveView supabase={supabase} user={currentUser} mode="live" onNotice={setApiNotice}/>}
 {view === 'friends' && <LiveCirclesView supabase={supabase} user={currentUser} onNotice={setApiNotice}/>}
 {view === 'messages' && <MessagesView supabase={supabase} user={currentUser} onNotice={setApiNotice}/>}
 {view === 'groups' && <GroupsView supabase={supabase} user={currentUser} onNotice={setApiNotice} initialSearch={groupSearchSeed} onSearchSeedConsumed={setGroupSearchSeed}/>}
 {view === 'reels' && <LiveReelsView userId={currentUser?.id} startCreate={startReelCreation}/>}
 {(view === 'business' || view === 'promote') && <BusinessView supabase={supabase} user={currentUser} onNotice={setApiNotice} openAdsCentre={view === 'promote'}/>}
 {view === 'dashboard' && <BusinessDashboard user={currentUser} onNavigate={navigate}/>}
         {view === 'membership' && <MembershipView catalog={membershipCatalog} profile={remoteProfile} accessToken={accessToken} initialPlan={membershipFocus} onCheckout={accessToken && !preview ? startCheckout : undefined}/>}
 {view === 'kyc' && <KycView applications={kycApplications} onSubmitApplication={accessToken && !preview ? submitKyc : undefined} accessToken={accessToken && !preview ? accessToken : undefined}/>}

 {view === 'support' && <SupportDesk supabase={supabase} user={currentUser} staff={false} canReviewReports={false} onNotice={setApiNotice}/>}
 {view === 'faq' && <SupportView/>}
 {view === 'profile' && <LiveProfileView supabase={supabase} user={currentUser} isPrivate={isPrivate} onPrivacyChange={updatePrivacy} onNotice={setApiNotice} onStoryPublished={() => setStoryRefreshKey(key => key + 1)} onOpenStory={openProfileStory} onProfileUpdated={refreshRemoteProfile} startStoryCreation={startStoryCreation}/>}
 {view === 'security' && <SecurityCentre supabase={supabase} user={currentUser} onNotice={setApiNotice}/>}
 {view === 'privacy' && <CentreView privacy isPrivate={isPrivate} setIsPrivate={updatePrivacy}/>}
 {view === 'create' && <CreatePostView user={currentUser} profile={remoteProfile} onCreatePost={accessToken && !preview ? createPost : undefined}/>}
 </>}

<footer className="member-brand-footer ofsocio-corporate-footer" aria-label="Ofsocio company information">
         <div className="ofsocio-footer-main">
           <div className="ofsocio-footer-brand">
             <strong className="ofsocio-footer-logo" aria-label="Ofsocio"><span className="brand-of">Of</span><span className="brand-so">so</span><span className="brand-cio">cio</span></strong>

             <span className="ofsocio-tagline">
               <span className="brand-tag-social">Social</span>
               <span className="tag-separator"> | </span>
               <span className="brand-tag-business">Business</span>
               <span className="tag-separator"> | </span>
               <span className="brand-tag-commerce">Commerce</span>
             </span>

             <span className="ofsocio-footer-connect">Connecting the World</span>
           </div>

           <div className="ofsocio-footer-details">
             <span className="ofsocio-footer-label">REGISTERED OFFICE</span>
             <address>
               200C Aba Owerri Road,<br />
               Aba, Abia State,<br />
               Nigeria 450272
             </address>
           </div>
         </div>

         <div className="ofsocio-footer-bottom">
           <span>© {new Date().getFullYear()} OFSOCIO Technology. All rights reserved.</span>
           <small>Designed and developed by <strong>Ofsocio Technology</strong></small>
          </div>
      </footer>
      </main>
        <RightRail
          view={view}
          currentUser={currentUser}
          remoteProfile={remoteProfile}
        />
      </div>
    </div>
  </div>;
}

