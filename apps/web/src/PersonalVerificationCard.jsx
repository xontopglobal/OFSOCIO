import React, { useCallback, useEffect, useState } from 'react';
import './personal-verification.css';

const apiRoot = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function apiRequest(path, accessToken, body) {
 if (!apiRoot) throw new Error('The OFSOCIO API URL is not configured. Set VITE_API_URL in the frontend environment.');
 const response = await fetch(`${apiRoot}${path}`, {
 method: body ? 'POST' : 'GET',
 headers: { authorization: `Bearer ${accessToken}`,...(body ? { 'content-type': 'application/json' } : {}) },...(body ? { body: JSON.stringify(body) } : {})
 });
 const result = await response.json().catch(() => null);
 if (!response.ok) throw new Error(result?.error || 'Personal verification request failed.');
 return result;
}

export default function PersonalVerificationCard({ accessToken }) {
 const [status, setStatus] = useState(null);
 const [busy, setBusy] = useState(false);
 const [message, setMessage] = useState('');
 const [error, setError] = useState('');

 const refreshStatus = useCallback(async () => {
 if (!accessToken) return;
 try {
 const result = await apiRequest('/api/personal-verification/status', accessToken);
 setStatus(result);
 } catch (err) {
 setError(err.message || 'Could not load verification status.');
 }
 }, [accessToken]);

 useEffect(() => { refreshStatus(); }, [refreshStatus]);

 useEffect(() => {
 const params = new URLSearchParams(window.location.search);
 if (params.get('personal_verification') !== 'return') return;
 const txRef = params.get('tx_ref');
 const transactionId = params.get('transaction_id');
 if (!txRef || !transactionId || !accessToken) {
 setError('Payment return details were incomplete. Check your payment status or contact support before paying again.');
 return;
 }
 let active = true;
 setBusy(true);
 apiRequest('/api/personal-verification/verify-payment', accessToken, { tx_ref: txRef, transaction_id: transactionId }).then(result => {
 if (!active) return;
 setMessage(result.message || 'Payment confirmed. Your KYC review is the next step.');
 return refreshStatus();
 }).catch(err => { if (active) setError(err.message || 'Payment confirmation could not be completed.'); }).finally(() => {
 if (!active) return;
 setBusy(false);
 params.delete('personal_verification'); params.delete('tx_ref'); params.delete('transaction_id'); params.delete('status');
 const query = params.toString();
 window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
 });
 return () => { active = false; };
 }, [accessToken, refreshStatus]);

 async function startCheckout() {
 if (!accessToken) { setError('Please sign in to start personal verification.'); return; }
 setBusy(true); setError(''); setMessage('');
 try {
 const result = await apiRequest('/api/personal-verification/checkout', accessToken, {});
 if (!result?.payment_link) throw new Error('Checkout link was not returned.');
 window.location.assign(result.payment_link);
 } catch (err) {
 setError(err.message || 'Could not start checkout.');
 setBusy(false);
 }
 }

 const verified = Boolean(status?.verified);
 const orderStatus = status?.order?.status || 'not_started';
 const statusLabel = verified ? 'Verified' : orderStatus === 'pending_payment' ? 'Payment pending' : orderStatus === 'paid' ? 'Payment confirmed' : orderStatus === 'kyc_pending' ? 'KYC pending' : orderStatus === 'rejected' ? 'Review outcome: rejected' : orderStatus === 'checkout_failed' ? 'Checkout failed' : 'Not verified';

 return <section className={`personal-verification-card panel ${verified ? 'is-verified' : ''}`} aria-labelledby="personal-verification-title">
 <div className="personal-verification-top"><span className="personal-verification-icon" aria-hidden="true">{verified ? '✓' : ''}</span><div><span className="eyebrow">PERSONAL PROFILE TRUST</span><h2 id="personal-verification-title">Personal profile verification</h2><p>Confirm your identity with KYC and show members that your personal profile has been identity-verified.</p></div></div>
 <div className="personal-verification-price-row"><div><strong>$10 USD</strong><span>One-time fee · no subscription</span></div><span className={`personal-verification-status ${verified ? 'verified' : ''}`}>{statusLabel}</span></div>
 {verified ? <div className="personal-verification-success"><strong>✓ Your profile is personally verified.</strong><p>Your verification badge is active. It confirms identity verification only and is not an endorsement.</p></div> : <>
 <ul className="personal-verification-benefits"><li>Secure KYC identity check</li><li>Verified badge after approval</li><li>Available to Free and Premium members</li></ul>
 {orderStatus === 'paid' || orderStatus === 'kyc_pending' ? <div className="personal-verification-next"><strong>Payment confirmed</strong><p>Your $10 payment is confirmed. Identity verification and staff approval are still required before the badge can appear.</p><span className="personal-verification-provider-note">Secure KYC provider connection is required to continue the identity check.</span></div> : status?.checkout_enabled ? <button className="button primary personal-verification-button" type="button" onClick={startCheckout} disabled={busy || !accessToken}>{busy ? 'Opening secure checkout…' : 'Get personally verified · $10'}</button> : <div className="personal-verification-next"><strong>Secure KYC is being connected</strong><p>Checkout is not open yet. OFSOCIO will not charge you until the identity provider flow is ready, so you can complete KYC after payment.</p></div>}
 <p className="personal-verification-disclaimer">Payment is for the verification process, not guaranteed approval. The badge appears only after KYC is approved. Do not send identity documents in chat or upload them to public storage.</p>
 </>}
 {message && <p className="personal-verification-message" role="status">{message}</p>}
 {error && <p className="personal-verification-error" role="alert">{error}</p>}
 <button className="personal-verification-refresh" type="button" onClick={refreshStatus} disabled={busy}>Refresh verification status</button>
 </section>;
}
