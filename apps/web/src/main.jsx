
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase, supabaseConfigStatus } from './lib/supabase';
import './style.css';
import SocialShell from './SocialShell';
import {
  isAdultDateOfBirth,
  latestEligibleDateOfBirth
} from './lib/ageEligibility';
import './ofsocio-quality-repair.css';
import './ofsocio-black-header.css';

function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [communityAccepted, setCommunityAccepted] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mode, setMode] = useState('Sign in');
  const [message, setMessage] = useState(
    'Connect. Share. Discover. Grow.'
  );
  const [loading, setLoading] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (!supabase) {
      const reasons = [];

      if (!supabaseConfigStatus.urlConfigured) {
        reasons.push('Supabase URL is missing');
      }

      if (!supabaseConfigStatus.keyConfigured) {
        reasons.push('Supabase public/anon key is missing');
      }

      if (
        supabaseConfigStatus.urlConfigured &&
        !supabaseConfigStatus.urlValid
      ) {
        reasons.push(
          'Supabase URL must look like https://your-project.supabase.co'
        );
      }

      setMessage(
        `Supabase connection is unavailable. ${reasons.join('. ') ||
        'Check apps/web/.env and restart Vite.'
        }.`
      );

      return;
    }

    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      setSession(data.session);
    }

    loadSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      setSession(newSession);

      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
if (mode === 'Sign up' && password !== confirmPassword) {
  setMessage('Passwords do not match.');
  return;
}

    if (loading) return;

    if (!supabase) {
      setMessage('Supabase connection is unavailable.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage('Please enter your email address.');
      return;
    }
    if (mode === 'Sign up') {
      if (!dateOfBirth) {
        setMessage('Enter your date of birth.');
        return;
      }

      if (!isAdultDateOfBirth(dateOfBirth)) {
        setMessage('OFSOCIO is available only to people aged 18 and above.');
        return;
      }

      if (!termsAccepted || !privacyAccepted || !communityAccepted) {
        setMessage(
          'Please read and accept all three OFSOCIO policies before registering.'
        );
        return;
      }
    }
    if (!password) {
      setMessage('Please enter your password.');
      return;
    }

    if (password.length < 8) {
      setMessage(
        'Your password must contain at least 8 characters.'
      );
      return;
    }

    setLoading(true);
    setMessage(
      mode === 'Sign up'
        ? 'Creating your Ofsocio account...'
        : 'Signing you in...'
    );

    try {
      if (mode === 'Sign up') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              display_name: cleanEmail.split('@')[0],
              date_of_birth: dateOfBirth,
              policy_acceptance: {
                accepted: true,
                terms_version: '1.0',
                privacy_version: '1.0',
                community_version: '1.0'
              }
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          setSession(data.session);
          setMessage('Your Ofsocio account has been created.');
        } else {
          setMessage(
            'Registration successful! Please check your email and confirm your account before signing in.'
          );
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password
          });

        if (error) throw error;

        setSession(data.session);
        setMessage('Welcome back to Ofsocio!');
      }
    } catch (error) {
      console.error('Authentication error:', error);

      const detail = (error.message || '').toLowerCase();

      if (detail.includes('invalid login')) {
        setMessage(
          'Invalid email or password. Please check your details.'
        );
      } else if (detail.includes('already registered')) {
        setMessage(
          'This email already has an account. Please sign in instead.'
        );
      } else if (
        detail.includes('18 years') ||
        detail.includes('date of birth') ||
        (mode === 'Sign up' &&
          detail.includes('database error saving new user'))
      ) {
        setMessage(
          'Ofsocio is available only to people aged 18 and above. Please enter a valid date of birth and try again.'
        );
      } else {
        setMessage(
          error.message || 'Authentication failed. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function reset() {
    if (loading) return;

    if (!supabase) {
      setMessage('Supabase connection is unavailable.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage('Enter your email address first.');
      return;
    }

    setLoading(true);
    setMessage('Sending password recovery email...');

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: window.location.origin + '/reset-password'
        });

      if (error) throw error;

      setMessage(
        'If this email belongs to an account, a password recovery link has been sent.'
      );
    } catch (error) {
      setMessage(
        error.message || 'Could not send recovery email.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateRecoveredPassword(e) {
    e.preventDefault();

    if (newPassword.length < 8) {
      setMessage(
        'Choose a password with at least 8 characters.'
      );
      return;
    }

    if (!supabase) {
      setMessage('Supabase connection is unavailable.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      setRecoveryMode(false);
      setNewPassword('');
      setMessage(
        'Password updated. You can continue using Ofsocio.'
      );
    } catch (error) {
      setMessage(
        error.message || 'Could not update password.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function googleSignIn() {
    if (loading) return;

    if (!supabase) {
      setMessage('Supabase connection is unavailable.');
      return;
    }

    setLoading(true);
    setMessage('Connecting to Google...');

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });

      if (error) throw error;
    } catch (error) {
      setMessage(error.message || 'Google sign-in could not start.');
      setLoading(false);
    }
  }


  async function signOut() {
    if (loading) return;
    if (!supabase) return;

    setLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setSession(null);
      setPassword('');
      setMessage('You have signed out successfully.');
    } catch (error) {
      setMessage(error.message || 'Could not sign out.');
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setConfirmPassword('');
    setMode((current) =>
      current === 'Sign in' ? 'Sign up' : 'Sign in'
    );

    setMessage('Enter your details to continue.');
    setPassword('');
    setDateOfBirth('');
    setTermsAccepted(false);
    setPrivacyAccepted(false);
    setCommunityAccepted(false);
  }

  if (recoveryMode) {
    return (
      <main className="auth">
        <section className="card">
          <div className="brand">OFSOCIO</div>

          <h1>Choose a new password</h1>

          <form onSubmit={updateRecoveredPassword}>
            <input
              type="password"
              placeholder="New password (8 characters minimum)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </form>

          <p className="status" role="status">
            {message}
          </p>
        </section>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="auth">
        <section className="card">
          <div className="brand">OFSOCIO</div>

          <p className="muted">
            Connect. Share. Discover. Grow.
          </p>

          <h1>{mode} to Ofsocio</h1>

          <form onSubmit={submit}>
            {mode === 'Sign up' && (
              <div className="age-field">
                <label htmlFor="ofsocio-date-of-birth">
                  Date of birth
                </label>

                <input
                  id="ofsocio-date-of-birth"
                  type="date"
                  value={dateOfBirth}
                  max={latestEligibleDateOfBirth()}
                  onChange={(e) =>
                    setDateOfBirth(e.target.value)
                  }
                  autoComplete="bday"
                  required
                />

                <p>
                  Ofsocio accounts are for people aged 18 and
                  above. Your date of birth is not shown on
                  your public profile.
                </p>
              </div>
            )}

{mode === 'Sign up' && (
  <div className="policy-acceptance">
    <h3>Review and accept our policies</h3>

    <label className="policy-item">
      <input
        type="checkbox"
        checked={termsAccepted}
        onChange={(e) => setTermsAccepted(e.target.checked)}
        required
      />
      <span>
        I agree to the{' '}
        <a href="/legal/TERMS_OF_SERVICE.md" target="_blank" rel="noopener noreferrer">
          Terms of Service
        </a>.
      </span>
    </label>

    <label className="policy-item">
      <input
        type="checkbox"
        checked={privacyAccepted}
        onChange={(e) => setPrivacyAccepted(e.target.checked)}
        required
      />
      <span>
        I have read and accept the{' '}
        <a href="/legal/PRIVACY_POLICY.md" target="_blank" rel="noopener noreferrer">
          Privacy Policy
        </a>.
      </span>
    </label>

    <label className="policy-item">
      <input
        type="checkbox"
        checked={communityAccepted}
        onChange={(e) => setCommunityAccepted(e.target.checked)}
        required
      />
      <span>
        I agree to follow the{' '}
        <a href="/legal/COMMUNITY_POLICY.md" target="_blank" rel="noopener noreferrer">
          Community Policy
        </a>.
      </span>
    </label>
  </div>
)}


            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                mode === 'Sign up'
                  ? 'new-password'
                  : 'current-password'
              }
              minLength={8}
              required
            />

            {mode === 'Sign up' && (
  <input
    type="password"
    placeholder="Confirm password"
    value={confirmPassword}
    onChange={(e) => setConfirmPassword(e.target.value)}
    autoComplete="new-password"
    minLength={8}
    required
  />
)}

            <button type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode}
            </button>
          </form>


          {mode === 'Sign in' && (
            <button
              type="button"
              className="text-button"
              onClick={reset}
              disabled={loading}
            >
              Forgot password?
            </button>
          )}

          <button
            type="button"
            className="text-button"
            onClick={switchMode}
            disabled={loading}
          >
            {mode === 'Sign in'
              ? 'Create an account'
              : 'Already registered? Sign in'}
          </button>


          <button
            type="button"
            className="text-button"
            onClick={googleSignIn}
            disabled={loading}
          >
            {mode === 'Sign up'
              ? 'Sign up with Google'
              : 'Continue with Google'}
          </button>

          <p className="status" role="status" aria-live="polite">
            {message}
          </p>

          <p className="small">
            Ofsocio account authentication.
          </p>
        </section>
      </main>
    );
  }

  return (
    <SocialShell
      supabase={supabase}
      currentUser={session.user}
      accessToken={session.access_token}
      onExit={signOut}
      exitLabel="Sign out"
    />
  );
}

createRoot(document.getElementById('root')).render(<App />);
