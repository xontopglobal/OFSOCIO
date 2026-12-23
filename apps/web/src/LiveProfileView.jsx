import React, { useEffect, useRef, useState } from 'react';
import { isAdultDateOfBirth, latestEligibleDateOfBirth } from './lib/ageEligibility';
import { createMediaService } from './lib/mediaService.js';
import { validateStoryFile } from './lib/mediaValidation.js';

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || 'O';

async function mapLimit(items, concurrency, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(concurrency, items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

export default function LiveProfileView({ supabase, user, isPrivate = false, onPrivacyChange, onNotice, onStoryPublished, onOpenStory, onProfileUpdated, startStoryCreation = false }) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [following, setFollowing] = useState([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [postCount, setPostCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [tab, setTab] = useState('Posts');
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({ display_name: '', username: '', bio: '', country_code: '', phone_e164: '', date_of_birth: '' });
  const [newEmail, setNewEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [storyFile, setStoryFile] = useState(null);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState('');
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyUploading, setStoryUploading] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [storyNotice, setStoryNotice] = useState('');
  const storyComposerRef = useRef(null);

  async function load() {
    if (!supabase || !user?.id) return;
    const [p, postResult, postCountResult, storyResult, followResult, followerResult] = await Promise.all([
      supabase.from('profiles').select('id,username,display_name,bio,country_code,avatar_url,cover_url,is_private,follower_list_visibility,created_at').eq('id', user.id).maybeSingle(),
      supabase.from('posts').select('id,body,media_urls,visibility,created_at').eq('author_id', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', user.id),
      supabase.from('stories').select('id,user_id,media_path,media_type,caption,created_at,expires_at').eq('user_id', user.id).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(20),
      supabase.from('follows').select('followed_id,created_at', { count: 'exact' }).eq('follower_id', user.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('followed_id', user.id)
    ]);
    if (p.error) throw p.error;
    setProfile(p.data);
    let privateFields = {};
    try { const { data: privateData, error: privateError } = await supabase.rpc('get_my_private_profile_fields'); if (privateError) throw privateError; privateFields = Array.isArray(privateData) ? (privateData[0] || {}) : (privateData || {}); } catch (privateError) { onNotice?.('Private profile fields need the Ofsocio profile-details migration applied in Supabase.'); }
    setDraft({ display_name: p.data?.display_name || '', username: p.data?.username || '', bio: p.data?.bio || '', country_code: p.data?.country_code || '', phone_e164: privateFields.phone_e164 || '', date_of_birth: privateFields.date_of_birth || '' });
    if (postResult.error) throw postResult.error;
    if (postCountResult.error) throw postCountResult.error;
    setPostCount(postCountResult.count ?? 0);
    const postRows = await mapLimit(postResult.data || [], 5, async post => ({
      ...post,
      signed_media: await Promise.all((post.media_urls || []).slice(0, 4).map(async value => {
        if (!value || value.startsWith('http')) return value;
        const { data } = await supabase.storage.from('social-media').createSignedUrl(value, 3600);
        return data?.signedUrl || '';
      }))
    }));
    setPosts(postRows);
    if (storyResult.error) throw storyResult.error;
    const storyRows = storyResult.data || [];
    const storyAuthor = { display_name: p.data?.display_name || user?.email?.split('@')[0] || 'Ofsocio member', username: p.data?.username || '' };
    const signedStories = await mapLimit(storyRows, 6, async story => {
      const { data } = await supabase.storage.from('social-media').createSignedUrl(story.media_path, 3600);
      return { ...story, signed_url: data?.signedUrl || '', author: storyAuthor };
    });
    setStories(signedStories);
    if (followResult.error) throw followResult.error;
    if (followerResult.error) throw followerResult.error;
    const followingRows = followResult.data || [];
    setFollowingCount(followResult.count ?? followingRows.length);
    setFollowerCount(followerResult.count ?? 0);
    const followingIds = followingRows.map(row => row.followed_id);
    let followingProfiles = [];
    if (followingIds.length) { const { data, error } = await supabase.from('profiles').select('id,username,display_name').in('id', followingIds); if (error) throw error; followingProfiles = data || []; }
    const followingMap = new Map(followingProfiles.map(row => [row.id, row]));
    setFollowing(followingRows.map(row => ({ ...row, profile: followingMap.get(row.followed_id) || {} })));
    if (p.data?.avatar_url) {
      if (p.data.avatar_url.startsWith('http')) setAvatarUrl(p.data.avatar_url);
      else { const { data } = await supabase.storage.from('avatars').createSignedUrl(p.data.avatar_url, 3600); setAvatarUrl(data?.signedUrl || ''); }
    } else setAvatarUrl('');
    if (p.data?.cover_url) {
      if (p.data.cover_url.startsWith('http')) setCoverUrl(p.data.cover_url);
      else { const { data } = await supabase.storage.from('avatars').createSignedUrl(p.data.cover_url, 3600); setCoverUrl(data?.signedUrl || ''); }
    } else setCoverUrl('');
  }

  useEffect(() => { load().catch(error => onNotice?.(error.message)); }, [supabase, user?.id]);

  useEffect(() => {
    if (startStoryCreation > 0) {
      setTab('Stories');
      setStoryError('');
      setStoryNotice('');
      setStoryComposerOpen(true);
      storyComposerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [startStoryCreation]);

  useEffect(() => {
    if (!storyFile) {
      setStoryPreviewUrl('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(storyFile);
    setStoryPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [storyFile]);

  useEffect(() => {
    if (!storyComposerOpen || storyUploading) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setStoryComposerOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [storyComposerOpen, storyUploading]);

  async function selectStoryFile(event) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setStoryError('');
    try {
      await validateStoryFile(file);
      setStoryFile(file);
    } catch (error) {
      setStoryError(error.message || 'Choose a supported photo or video.');
    } finally {
      input.value = '';
    }
  }

  async function submitStory(event) {
    event.preventDefault();
    if (!storyFile || storyUploading) return;
    if (!supabase || !user?.id) {
      setStoryError('Sign in to publish a story.');
      return;
    }
    setStoryUploading(true);
    setStoryError('');
    setStoryNotice('');
    try {
      const created = await createMediaService(supabase).createStory(user.id, storyFile, storyCaption);
      const publishedStory = {
        ...created,
        signed_url: created.media_url || '',
        author: { display_name: profile?.display_name || user.email?.split('@')[0] || 'Ofsocio member', username: profile?.username || '' }
      };
      setStories(current => [publishedStory, ...current.filter(story => story.id !== publishedStory.id)]);
      setStoryFile(null);
      setStoryCaption('');
      setStoryComposerOpen(false);
      setStoryNotice(created.media_url_error
        ? 'Story published. Its secure preview could not be prepared yet.'
        : 'Story published. It will expire after 24 hours.');
      onStoryPublished?.();
      try {
        await load();
      } catch (refreshError) {
        onNotice?.(`Story published, but your profile could not refresh: ${refreshError.message || 'Please refresh and try again.'}`);
      }
    } catch (error) {
      setStoryError(error.message || 'Your story could not be published. Your selected media is still available to retry.');
    } finally {
      setStoryUploading(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (draft.date_of_birth && !isAdultDateOfBirth(draft.date_of_birth)) { onNotice?.('Ofsocio is available only to people aged 18 and above.'); return; }
    if (!supabase || !user?.id) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.from('profiles').update({
        display_name: draft.display_name.trim() || null,
        username: draft.username.trim().replace(/^@/, '').toLowerCase() || null,
        bio: draft.bio.trim() || null,
        country_code: draft.country_code.trim().toUpperCase() || null,
        updated_at: new Date().toISOString()
      }).eq('id', user.id).select('id,username,display_name,bio,country_code,avatar_url,cover_url,is_private,follower_list_visibility,created_at').single();
      if (error) throw error;
      const { error: privateError } = await supabase.rpc('update_my_private_profile_fields', { p_phone_e164: draft.phone_e164.trim() || null, p_date_of_birth: draft.date_of_birth || null });
      if (privateError) throw privateError;
      setProfile(data); setEdit(false); onNotice?.('Profile and private account details updated successfully.');
    } catch (error) { onNotice?.(error.message); }
    finally { setSaving(false); }
  }

  async function requestEmailChange(event) {
    event.preventDefault();
    const clean = newEmail.trim().toLowerCase();
    if (!clean || clean === (user?.email || '').toLowerCase()) { onNotice?.('Enter a different email address.'); return; }
    setSaving(true);
    try { const { error } = await supabase.auth.updateUser({ email: clean }); if (error) throw error; setNewEmail(''); onNotice?.('Email change requested. Check your inbox and complete any confirmation required by your account settings.'); }
    catch (error) { onNotice?.(error.message || 'Email change could not be requested.'); }
    finally { setSaving(false); }
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0];
    if (!file || !supabase || !user?.id) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      onNotice?.('Choose a JPG, PNG, or WebP cover image up to 5 MB.');
      event.target.value = '';
      return;
    }
    setSaving(true);
    let uploadedPath = null;
    try {
      const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/covers/${Date.now()}.${extension}`;
      uploadedPath = path;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error: updateError } = await supabase.from('profiles').update({ cover_url: path, updated_at: new Date().toISOString() }).eq('id', user.id);
      if (updateError) throw updateError;
      const oldPath = profile?.cover_url;
      if (oldPath && !oldPath.startsWith('http') && oldPath !== path) {
        await supabase.storage.from('avatars').remove([oldPath]);
      }
      const { data } = await supabase.storage.from('avatars').createSignedUrl(path, 3600);
      setCoverUrl(data?.signedUrl || '');
      setProfile(current => current ? { ...current, cover_url: path } : current);
      onNotice?.('Cover photo updated.');
    } catch (error) {
      if (uploadedPath) await supabase.storage.from('avatars').remove([uploadedPath]);
      onNotice?.(error.message || 'Cover photo could not be updated.');
    } finally {
      setSaving(false);
      event.target.value = '';
    }
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    if (!file || !supabase || !user?.id) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      onNotice?.('Choose a JPG, PNG, or WebP image up to 5 MB.'); return;
    }
    setSaving(true);
    let uploadedPath = null;
    try {
      const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${Date.now()}.${extension}`; uploadedPath = path;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error: updateError } = await supabase.from('profiles').update({ avatar_url: path, updated_at: new Date().toISOString() }).eq('id', user.id);
      if (updateError) throw updateError;
      uploadedPath = null;
      await load();
      try {
        await onProfileUpdated?.();
      } catch (refreshError) {
        onNotice?.(`Photo saved, but the header could not refresh: ${refreshError.message}`);
        return;
      }
      onNotice?.('Profile photo updated.');
    } catch (error) { if (uploadedPath) await supabase.storage.from('avatars').remove([uploadedPath]); onNotice?.(error.message); }
    finally { setSaving(false); event.target.value = ''; }
  }

  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'Ofsocio member';
  return <section className="live-profile">
    <div className="live-profile-cover">
      {coverUrl && <img className="live-profile-cover-image" src={coverUrl} alt="Profile cover photo" />}
    </div>
    <div className="live-profile-head">
      <div className="live-profile-avatar">{avatarUrl ? <img src={avatarUrl} alt="Profile"/> : <span>{initials(displayName)}</span>}</div>
      <div className="live-profile-actions"><label className="live-profile-cover-upload">{profile?.cover_url ? 'Change cover' : 'Add cover'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadCover} disabled={saving} /></label><button className="button outline small-button" type="button" onClick={()=>onPrivacyChange?.(!isPrivate)}>{isPrivate?'Private':'Public'}</button><label className="button outline small-button">Change photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadAvatar} disabled={saving}/></label><button className="button primary small-button" onClick={() => setEdit(value => !value)}>{edit ? 'Cancel edit' : 'Edit profile'}</button></div>
    </div>
    {edit && <form className="live-profile-edit panel" onSubmit={saveProfile}><label>Display name<input value={draft.display_name} onChange={e => setDraft({...draft,display_name:e.target.value})} maxLength={80}/></label><label>Username<input value={draft.username} onChange={e => setDraft({...draft,username:e.target.value})} maxLength={30}/></label><label>Bio<textarea value={draft.bio} onChange={e => setDraft({...draft,bio:e.target.value})} maxLength={280}/></label><label>Country code<input value={draft.country_code} onChange={e => setDraft({...draft,country_code:e.target.value})} maxLength={2} placeholder="NG"/></label><label>Phone number <small>Private account detail</small><input type="tel" value={draft.phone_e164} onChange={e => setDraft({...draft,phone_e164:e.target.value})} maxLength={20} placeholder="+234…"/></label><label>Date of birth <small>Private · never shown on your public profile</small><input type="date" value={draft.date_of_birth} onChange={e => setDraft({...draft,date_of_birth:e.target.value})} max={latestEligibleDateOfBirth()} required={Boolean(draft.date_of_birth)}/></label><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></form>}
    <div className="live-profile-summary"><h1>{displayName}</h1><p>{profile?.username ? `@${profile.username}` : user?.email || ''}</p><p>{profile?.bio || 'Add a short introduction to help your circles know you.'}</p><div className="live-profile-stats"><span><strong>{postCount}</strong> posts</span><span><strong>{followerCount}</strong> followers</span><span><strong>{followingCount}</strong> following</span></div></div>
    <section className="profile-private-account panel"><div><span className="eyebrow">PRIVATE ACCOUNT DETAILS</span><h2>Contact and account</h2><p>Your email, phone number and date of birth are private account information—not public profile fields.</p></div><div className="profile-private-grid"><div><small>Account email</small><strong>{user?.email || 'Email not available'}</strong></div><div><small>Phone number</small><strong>{draft.phone_e164 || 'Add a private phone number in Edit profile'}</strong></div><div><small>Date of birth</small><strong>{draft.date_of_birth || 'Add your date of birth in Edit profile'}</strong></div></div><form className="profile-email-change" onSubmit={requestEmailChange}><label>Request email change<input type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)} placeholder="New email address" required/></label><button className="button outline" disabled={saving}>{saving?'Submitting…':'Request change'}</button><small>Email changes are handled by Supabase Auth and may require confirmation.</small></form></section>
    <div className="live-story-upload panel" ref={storyComposerRef}>
      <div><strong>Share a story</strong><small>Stories use private media and expire after 24 hours.</small></div>
      <button className="button primary small-button" type="button" onClick={() => { setStoryError(''); setStoryNotice(''); setStoryComposerOpen(true); }}>Share a story</button>
    </div>
    {storyNotice && <p className="story-publish-notice" role="status">{storyNotice}</p>}
    <div className="live-profile-tabs">{['Posts','Stories','Following','About'].map(name => <button key={name} className={tab===name?'active':''} onClick={()=>setTab(name)}>{name}</button>)}</div>
    <div className="live-profile-content">
      {tab === 'Posts' && (
        posts.length ? (
          posts.map(post => (
            <article className="live-activity-card live-profile-post" key={post.id}>
              <header className="live-profile-post-header">
                <div className="live-profile-post-avatar">
                  {avatarUrl
                    ? <img src={avatarUrl} alt={displayName} />
                    : <span>{initials(displayName)}</span>
                  }
                </div>

                <div className="live-profile-post-author">
                  <strong>{displayName}</strong>
                  {profile?.username && <span>@{profile.username}</span>}
                  <time>
                    {post.created_at
                      ? new Date(post.created_at).toLocaleString()
                      : 'Date unavailable'}
                  </time>
                  <small className="live-profile-post-audience">
                    {post.visibility === 'public'
                      ? '🌐 Everyone'
                      : post.visibility === 'followers'
                        ? '👥 Followers'
                        : post.visibility === 'only_me'
                          ? '🔒 Only you'
                          : 'Audience'}
                  </small>
                </div>
              </header>

              <p>{post.body || ''}</p>

              {(post.signed_media || []).filter(Boolean).map(url => (
                <img
                  className="live-post-media"
                  key={url}
                  src={url}
                  alt="Post media"
                />
              ))}
            </article>
          ))
        ) : (
          <div className="empty-state">
            Your posts will appear here when you share something.
          </div>
        )
      )}
      {tab === 'Stories' && (stories.length ? stories.map(story => <article className="live-activity-card" key={story.id}><button className="live-story-card-open" type="button" onClick={() => onOpenStory?.(story)} aria-label={`View story from ${displayName}`}><strong className="live-story-creator-name">{displayName}</strong><time>Expires {new Date(story.expires_at).toLocaleString()}</time>{story.caption && <p>{story.caption}</p>}{story.signed_url && (story.media_type === 'video' ? <video className="live-post-media" src={story.signed_url} muted playsInline preload="metadata"/> : <img className="live-post-media" src={story.signed_url} alt={story.caption || 'Story'}/>)}</button></article>) : <div className="empty-state">You have no active stories. Stories expire after 24 hours.</div>)}
      {tab==='Following' && (following.length ? <ul className="live-follow-list">{following.map(row=><li key={row.followed_id}>{row.profile?.display_name || row.profile?.username || row.followed_id}</li>)}</ul> : <div className="empty-state">You are not following anyone yet.</div>)}
      {tab==='About' && profile?.bio?.trim() && <article className="live-activity-card profile-about-card"><h2>About this member</h2><p className="profile-about-bio">{profile.bio.trim()}</p></article>}
    </div>
    {storyComposerOpen && <div className="story-create-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !storyUploading) setStoryComposerOpen(false); }}>
      <section className="story-create-dialog panel" role="dialog" aria-modal="true" aria-labelledby="story-create-title" aria-busy={storyUploading}>
        <header className="story-create-header"><div><span className="eyebrow">YOUR STORY</span><h2 id="story-create-title">Share a story</h2></div><button className="story-create-close" type="button" aria-label="Close story creation" onClick={() => setStoryComposerOpen(false)} disabled={storyUploading}>×</button></header>
        <p className="story-create-description">Choose a photo or video to share. Your story will expire after 24 hours.</p>
        <form className="story-create-form" onSubmit={submitStory}>
          <label className="story-caption-field" htmlFor="story-caption">Caption <span>Optional</span><textarea id="story-caption" value={storyCaption} onChange={event => setStoryCaption(event.target.value)} maxLength={280} rows={3} placeholder="Add a caption" disabled={storyUploading}/></label>
          <div className="story-media-picker">
            <label className="button outline" htmlFor="story-media-file">{storyFile ? 'Replace media' : 'Choose photo or video'}</label>
            <input id="story-media-file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={selectStoryFile} disabled={storyUploading}/>
            {storyFile && <button className="button outline" type="button" onClick={() => setStoryFile(null)} disabled={storyUploading}>Remove media</button>}
          </div>
          {storyFile && <div className="story-media-preview">
            {storyFile.type.startsWith('video/') ? <video src={storyPreviewUrl} controls playsInline/> : <img src={storyPreviewUrl} alt="Selected story preview"/>}
            <span>{storyFile.name}</span>
          </div>}
          {storyUploading && <div className="story-upload-progress" role="status" aria-live="polite"><span>Uploading your story…</span><progress aria-label="Uploading story media"/></div>}
          {storyError && <p className="story-form-error" role="alert">{storyError}</p>}
          <button className="button primary story-submit-button" type="submit" disabled={!storyFile || storyUploading}>{storyUploading ? 'Publishing…' : 'Submit Story'}</button>
        </form>
      </section>
    </div>}
  </section>;
}
