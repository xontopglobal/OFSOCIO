import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import SupportDesk from './SupportDesk';
import './social.css';
import './portal.css';

const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
const supabase = url && key && !/YOUR_PROJECT|PLACEHOLDER|REPLACE_ME/i.test(url + key)
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

function SupportApp() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const applySession = async next => {
      if (!active) return;
      setSession(next); setRole('');
      if (!next?.user?.id) return;
      const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', next.user.id).maybeSingle();
      if (!active) return;
      if (error) { setNotice('Could not verify your staff role. Contact the system administrator.'); setRole('user'); }
      else setRole(data?.role || 'user');
    };
    supabase.auth.getSession().then(({data,error}) => {
      if (error) setNotice(error.message);
      applySession(data?.session || null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event,next) => applySession(next));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function signIn(event) {
    event.preventDefault();
    if (!supabase || loading) return;
    setLoading(true); setNotice('Signing in securely…');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      setSession(data.session); setPassword('');
      setNotice('Checking customer-service access…');
    } catch (error) { setNotice(error.message || 'Sign-in failed.'); }
    finally { setLoading(false); }
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setNotice(error.message);
    setSession(null); setRole('');
  }

  if (!supabase) return <main className="portal-page"><section className="portal-card"><strong>OFSOCIO</strong><h1>Customer Service Portal</h1><p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in this app’s environment.</p></section></main>;
  if (!session) return <main className="portal-page"><section className="portal-card"><div className="portal-brand">OFSOCIO <span>SUPPORT</span></div><h1>Staff sign in</h1><p>Use your assigned customer-service account.</p><form onSubmit={signIn}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username" required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/></label><button className="portal-primary" disabled={loading}>{loading?'Signing in…':'Sign in'}</button></form><p className="portal-notice" role="status">{notice}</p></section></main>;
  if (!role) {
    return (
      <main className="portal-page">
        <section className="portal-card">
          <h1>Verifying access…</h1>
          <p>{notice || 'Please wait while we verify your staff permissions.'}</p>
        </section>
      </main>
    );
  }

  if (!['support', 'admin', 'super_admin'].includes(role)) {
    return (
      <main className="portal-page">
        <section className="portal-card">
          <div className="portal-brand">OFSOCIO <span>SUPPORT</span></div>
          <h1>Staff access required</h1>
          <p>Your account does not have customer-service staff access. This portal is restricted.</p>
          <p className="portal-notice" role="status">{notice}</p>
          <button className="portal-secondary" onClick={signOut}>Sign out</button>
        </section>
      </main>
    );
  }
  return <div className="ofsocio-app portal-app"><header className="portal-header"><a href="/" className="portal-brand">OFSOCIO <span>SUPPORT</span></a><div><span>{session.user.email}</span><button className="portal-secondary" onClick={signOut}>Sign out</button></div></header><main className="portal-content"><SupportDesk supabase={supabase} user={session.user} staff={true} canReviewReports={false} showAiSupport={false} onNotice={setNotice}/><p className="portal-notice" role="status">{notice}</p></main></div>;
}
createRoot(document.getElementById('root')).render(<SupportApp />);
