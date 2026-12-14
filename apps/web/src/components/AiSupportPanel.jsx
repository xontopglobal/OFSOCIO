import React, { useState } from 'react';
import './ai-support-panel.css';

const apiRoot = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function AiSupportPanel({ accessToken }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(null);

  async function sendMessage(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;

    if (!accessToken) {
      setError('Please sign in to use Ofsocio AI Support.');
      return;
    }

    if (!apiRoot) {
      setError('The OFSOCIO API URL is not configured.');
      return;
    }

    const previousQuestions = messages
      .filter(message => message.role === 'user')
      .map(message => ({ role: 'user', content: message.content }));

    const nextMessages = [...previousQuestions, {
      role: 'user',
      content: question
    }].slice(-6);

    setMessages(current => [...current, {
      role: 'user',
      content: question
    }]);
    setDraft('');
    setBusy(true);
    setError('');

    try {
      const response = await fetch(`${apiRoot}/api/ai/support`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${accessToken}`,
          'content-type': 'application/json'
        },
        body: JSON.stringify({ messages: nextMessages })
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (result?.code === 'PREMIUM_REQUIRED' || response.status === 403) {
          throw new Error('An active Ofsocio Premium or Business Pro membership is required. Selecting a package alone does not activate access.');
        }
        throw new Error(result?.error || 'AI Support could not process your request.');
      }

      if (!result?.reply) {
        throw new Error('AI Support returned an empty response. Please try again.');
      }

      setMessages(current => [...current, {
        role: 'assistant',
        content: result.reply
      }]);

      setRemaining(Number.isFinite(result.remaining) ? result.remaining : null);
    } catch (requestError) {
      setError(requestError.message || 'Unable to contact AI Support.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ofsocio-ai-support panel" aria-labelledby="ofsocio-ai-support-title">
      <div className="ofsocio-ai-support-heading">
        <div>
          <span className="eyebrow">EXCLUSIVE MEMBERSHIP ASSISTANCE</span>
          <h2 id="ofsocio-ai-support-title">Ofsocio AI Support</h2>
          <p>Get guidance on using Ofsocio features, managing your profile, discovering tools and resolving common platform questions.</p>
        </div>
        <span className="ofsocio-ai-support-badge">AI SUPPORT</span>
      </div>

      <div className="ofsocio-ai-support-notice">
        AI Support cannot access private account records or change your account, payments or verification status. Contact Customer Service for sensitive account matters. Never share passwords, OTPs or card details.
      </div>

      <div className="ofsocio-ai-support-messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="ofsocio-ai-support-empty">
            <strong>How can I help you?</strong>
            <p>Ask a question about profiles, posts, privacy, groups, messaging, business listings or membership features.</p>
          </div>
        )}

        {messages.map((message, index) => (
          <div className={`ofsocio-ai-support-message ${message.role}`} key={`${message.role}-${index}`}>
            <span>{message.role === 'user' ? 'You' : 'Ofsocio AI Support'}</span>
            <p>{message.content}</p>
          </div>
        ))}

        {busy && (
          <div className="ofsocio-ai-support-loading" role="status">
            Ofsocio AI Support is preparing a response...
          </div>
        )}
      </div>

      {error && <p className="ofsocio-ai-support-error" role="alert">{error}</p>}

      {remaining !== null && (
        <p className="ofsocio-ai-support-remaining">Requests remaining this hour: {remaining}</p>
      )}

      <form className="ofsocio-ai-support-form" onSubmit={sendMessage}>
        <textarea
          value={draft}
          onChange={event => setDraft(event.target.value)}
          placeholder="Ask Ofsocio AI Support a question..."
          rows={3}
          maxLength={1200}
          disabled={busy}
          aria-label="Your question for Ofsocio AI Support"
        />
        <div className="ofsocio-ai-support-actions">
          <span>{draft.length}/1200</span>
          <button className="button primary" type="submit" disabled={busy || !draft.trim() || !accessToken}>
            {busy ? 'Sending...' : 'Send question'}
          </button>
        </div>
      </form>
    </section>
  );
}


