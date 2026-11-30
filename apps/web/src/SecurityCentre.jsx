import React, { useCallback, useEffect, useState } from 'react';
import './security-centre.css';

export default function SecurityCentre({ supabase, user, onNotice }) {
  const [loading, setLoading] = useState(true);
  const [sessionActive, setSessionActive] = useState(false);
  const [factors, setFactors] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase?.auth) {
      setLoading(false);
      setError('Authentication service is unavailable.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [sessionResult, factorResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.auth.mfa.listFactors()
      ]);
      if (sessionResult.error) throw sessionResult.error;
      if (factorResult.error) throw factorResult.error;
      setSessionActive(Boolean(sessionResult.data?.session));
      const all = factorResult.data?.all || [
        ...(factorResult.data?.totp || []),
        ...(factorResult.data?.phone || [])
      ];
      setFactors(all);
    } catch (err) {
      setError(err?.message || 'Unable to load account security status.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { refresh(); }, [refresh]);

  const verifiedFactors = factors.filter((factor) => factor.status === 'verified');

  async function startEnrollment() {
    setBusy(true);
    setError('');
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Ofsocio authenticator'
      });
      if (enrollError) throw enrollError;
      setEnrollment({
        id: data.id,
        qrCode: data.totp?.qr_code || '',
        secret: data.totp?.secret || ''
      });
      setCode('');
    } catch (err) {
      setError(err?.message || 'Could not start authenticator setup.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyEnrollment(event) {
    event.preventDefault();
    if (!enrollment?.id || !/^\d{6}$/.test(code.trim())) {
      setError('Enter the six-digit code from your authenticator app.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: enrollment.id
      });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: enrollment.id,
        challengeId: challengeData.id,
        code: code.trim()
      });
      if (verifyError) throw verifyError;
      setEnrollment(null);
      setCode('');
      onNotice?.('Two-step verification is now enabled.');
      await refresh();
    } catch (err) {
      setError(err?.message || 'The verification code could not be confirmed.');
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId) {
    if (!window.confirm('Turn off this authenticator factor? Your account will have less protection.')) return;
    setBusy(true);
    setError('');
    try {
      const { error: removeError } = await supabase.auth.mfa.unenroll({ factorId });
      if (removeError) throw removeError;
      onNotice?.('Authenticator factor removed.');
      await refresh();
    } catch (err) {
      setError(err?.message || 'Could not remove this authenticator factor.');
    } finally {
      setBusy(false);
    }
  }

  async function signOutOtherSessions() {
    if (!window.confirm('Sign out your other sessions on this account? This browser session will remain signed in.')) return;
    setBusy(true);
    setError('');
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'others' });
      if (signOutError) throw signOutError;
      onNotice?.('Other sessions were signed out.');
      await refresh();
    } catch (err) {
      setError(err?.message || 'Could not sign out other sessions.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="security-centre">
    <header className="view-heading">
      <div>
        <div className="eyebrow">ACCOUNT PROTECTION</div>
        <h1>Security Centre</h1>
        <p>Manage real authentication protections for your Ofsocio account.</p>
      </div>
    </header>

    {error && <div className="security-alert" role="alert">{error}</div>}

    <div className="security-grid">
      <article className="panel security-card">
        <span className="live-feature-kicker">CURRENT SESSION</span>
        <h2>{loading ? 'Checking session…' : sessionActive ? 'This device is signed in' : 'No active session detected'}</h2>
        <p>{user?.email || 'Signed-in account'}</p>
        <p className="security-muted">This confirms the current browser session only. It does not claim to count every device.</p>
      </article>

      <article className="panel security-card">
        <span className="live-feature-kicker">TWO-STEP VERIFICATION</span>
        <h2>{loading ? 'Checking protection…' : verifiedFactors.length ? 'Authenticator enabled' : 'Authenticator not enabled'}</h2>
        <p>{verifiedFactors.length ? 'A verified authentication factor is connected to your account.' : 'Add an authenticator app to require a time-based code during supported sign-in challenges.'}</p>
        {verifiedFactors.map((factor) => <div className="security-factor" key={factor.id}>
          <span>{factor.friendly_name || 'Authenticator app'} · Verified</span>
          <button type="button" className="button outline small-button" disabled={busy} onClick={() => removeFactor(factor.id)}>Remove</button>
        </div>)}
        {!verifiedFactors.length && !enrollment && <button type="button" className="button primary" disabled={loading || busy || !sessionActive} onClick={startEnrollment}>{busy ? 'Preparing…' : 'Set up authenticator'}</button>}
        {enrollment && <form className="security-enroll" onSubmit={verifyEnrollment}>
          <h3>Connect your authenticator</h3>
          {enrollment.qrCode && <img className="security-qr" src={enrollment.qrCode} alt="Authenticator setup QR code"/>}
          <p>Scan the QR code with an authenticator app. If you cannot scan it, enter this setup key manually:</p>
          <code className="security-secret">{enrollment.secret}</code>
          <label htmlFor="ofsocio-mfa-code">Six-digit verification code</label>
          <input id="ofsocio-mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} required/>
          <div className="security-form-actions">
            <button className="button primary" type="submit" disabled={busy || code.length !== 6}>{busy ? 'Verifying…' : 'Verify and enable'}</button>
            <button className="button outline" type="button" disabled={busy} onClick={() => { setEnrollment(null); setCode(''); }}>Cancel</button>
          </div>
        </form>}
      </article>

      <article className="panel security-card">
        <span className="live-feature-kicker">SESSION CONTROL</span>
        <h2>Sign out other sessions</h2>
        <p>Use Supabase Auth to end other sessions while keeping this browser signed in.</p>
        <button type="button" className="button outline" disabled={loading || busy || !sessionActive} onClick={signOutOtherSessions}>Sign out other sessions</button>
      </article>

      <article className="panel security-card security-log-card">
        <span className="live-feature-kicker">SIGN-IN ACTIVITY</span>
        <h2>Sign-in history is not connected yet</h2>
        <p>OFSOCIO will show verified sign-in events after trusted backend event logging is implemented. This page does not invent device counts or security alerts.</p>
      </article>
    </div>
  </section>;
}
