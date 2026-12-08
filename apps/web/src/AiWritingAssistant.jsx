import React, { useState } from 'react';

const writingActions = [
  ['complete', 'Complete my idea'],
  ['improve', 'Improve my writing'],
  ['professional', 'Make it professional'],
  ['engaging', 'Make it engaging'],
  ['shorten', 'Shorten'],
  ['expand', 'Expand']
];

export default function AiWritingAssistant({ draft, setDraft, accessToken }) {
  const [action, setAction] = useState('complete');
  const [suggestion, setSuggestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [remaining, setRemaining] = useState(null);

  async function generateSuggestion() {
    if (loading || !draft.trim()) return;
    setError('');
    setErrorCode('');
    if (!accessToken) {
      setError('Sign in to use AI writing. You can still write and publish normally.');
      setErrorCode('AUTH_REQUIRED');
      return;
    }

    const apiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
    if (!apiBase) {
      setError('AI writing service is not configured. Set VITE_API_URL to your backend. You can still write and publish normally.');
      setErrorCode('AI_NOT_CONFIGURED');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiBase}/api/ai/write`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ action, draft: draft.trim() })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const requestError = new Error(result.error || 'The AI writing suggestion could not be generated. Please try again.');
        requestError.code = result.code || '';
        throw requestError;
      }
      if (typeof result.suggestion !== 'string' || !result.suggestion.trim()) {
        throw new Error('The AI writing service returned an empty suggestion. Please try again.');
      }
      setSuggestion(result.suggestion.trim());
      setRemaining(Number.isInteger(result.remaining) ? result.remaining : null);
    } catch (requestError) {
      setError(requestError.message || 'The AI writing service is temporarily unavailable.');
      setErrorCode(requestError.code || 'AI_UNAVAILABLE');
    } finally {
      setLoading(false);
    }
  }

  function acceptSuggestion() {
    if (!suggestion.trim()) return;
    setDraft(suggestion.trim());
    setSuggestion('');
  }

  return <section className="ofsocio-ai-writer" aria-label="Optional AI writing assistant">
    <div className="ofsocio-ai-writer-controls">
      <label className="ofsocio-ai-action-label">
        <span>Support</span>
        <select value={action} onChange={event => setAction(event.target.value)} disabled={loading} aria-label="Choose AI writing action">
          {writingActions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <button className="button outline ofsocio-ai-generate" type="button" onClick={generateSuggestion} disabled={loading || !draft.trim()}>
        {loading ? 'Writing...' : 'Complete with AI'}
      </button>
    </div>
    
    {remaining !== null && <p className="ofsocio-ai-usage" role="status">{remaining} AI suggestions left this hour.</p>}

    {loading && <p className="ofsocio-ai-status" role="status" aria-live="polite">Preparing a suggestion... Your draft stays unchanged.</p>}

    {error && <p className={`ofsocio-ai-error${errorCode === 'AI_USAGE_LIMIT' || errorCode === 'AI_PROVIDER_LIMIT' ? ' is-limit' : ''}`} role="alert">{error}</p>}

    {suggestion && <div className="ofsocio-ai-suggestion">
      <label htmlFor="ofsocio-ai-suggestion-text">AI suggestion - edit before using</label>
      <textarea
        id="ofsocio-ai-suggestion-text"
        value={suggestion}
        onChange={event => setSuggestion(event.target.value)}
        rows={5}
        maxLength={5000}
      />
      <div className="ofsocio-ai-suggestion-actions">
        <button className="button primary small-button" type="button" onClick={acceptSuggestion} disabled={!suggestion.trim()}>Use suggestion</button>
        <button className="button outline small-button" type="button" onClick={generateSuggestion} disabled={loading}>{loading ? 'Writing...' : 'Regenerate'}</button>
        <button className="button text-button small-button" type="button" onClick={() => setSuggestion('')} disabled={loading}>Discard</button>
      </div>
    </div>}
  </section>;
}