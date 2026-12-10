
import React, { useCallback, useEffect, useState } from 'react';

const roleOptions = ['user', 'moderator', 'support', 'kyc_reviewer', 'admin', 'super_admin'];
const restrictionOptions = [
  { value: 'account_access', label: 'Account and profile access' },
  { value: 'posting', label: 'Posting and content creation' },
  { value: 'messaging', label: 'Messaging' }
];

const pretty = value => String(value || '').replaceAll('_', ' ');
const formatDate = value => value ? new Date(value).toLocaleString() : '—';

const isActiveRestriction = restriction => {
  const now = Date.now();
  return !restriction.lifted_at &&
    new Date(restriction.starts_at).getTime() <= now &&
    (!restriction.ends_at || new Date(restriction.ends_at).getTime() > now);
};

export default function StaffAdminDashboard({
  supabase,
  currentUser,
  role = 'admin',
  onNotice
}) {
  const [section, setSection] = useState('Overview');
  const [summary, setSummary] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [auditRows, setAuditRows] = useState([]);
  const [reports, setReports] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [status, setStatus] = useState('Loading secure admin workspace…');

  const [selectedMember, setSelectedMember] = useState(null);
  const [restrictionHistory, setRestrictionHistory] = useState([]);
  const [restrictionType, setRestrictionType] = useState('posting');
  const [restrictionReason, setRestrictionReason] = useState('');
  const [restrictionDuration, setRestrictionDuration] = useState('permanent');
  const [restrictionExpiry, setRestrictionExpiry] = useState('');

  const isSuperAdmin = role === 'super_admin';

  const loadSummary = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_dashboard_summary');
    if (error) throw error;
    setSummary(data || {});
  }, [supabase]);

  const loadMembers = useCallback(async (search = appliedSearch) => {
    const { data, error } = await supabase.rpc('admin_list_members', {
      p_search: search.trim() || null,
      p_limit: 50,
      p_offset: 0
    });
    if (error) throw error;
    setMembers(data || []);
  }, [supabase, appliedSearch]);

  const loadReports = useCallback(async () => {
    const { data, error } = await supabase
      .from('content_reports')
      .select('id,reporter_id,target_type,target_id,reason,status,created_at')
      .in('status', ['open', 'reviewing'])
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) throw error;
    setReports(data || []);
  }, [supabase]);

  const loadAudit = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_list_staff_audit', {
      p_limit: 50
    });
    if (error) throw error;
    setAuditRows(data || []);
  }, [supabase]);

  const refresh = useCallback(async () => {
    setStatus('Refreshing admin workspace…');

    try {
      await Promise.all([
        loadSummary(),
        loadMembers(),
        loadAudit(),
        loadReports()
      ]);

      setStatus(
        'Admin workspace connected. Privileged changes are checked and audited by Supabase.'
      );
    } catch (error) {
      setStatus(`Admin data could not load: ${error.message}. Confirm the required admin migrations and staff permissions.`);
    }
  }, [loadSummary, loadMembers, loadAudit, loadReports]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function searchMembers(event) {
    event.preventDefault();
    const search = memberSearch.trim();
    setAppliedSearch(search);
    setStatus('Searching members…');

    try {
      await loadMembers(search);
      setStatus('Member search complete.');
    } catch (error) {
      setStatus(`Member search failed: ${error.message}`);
    }
  }

  async function reviewReport(report, nextStatus) {
    setBusyId(report.id);
    setStatus('Saving content report decision…');

    try {
      const { error } = await supabase.rpc('admin_dashboard_review_report', {
        p_report_id: report.id,
        p_status: nextStatus,
        p_reason_category: 'admin_dashboard_review'
      });

      if (error) throw error;

      setStatus(`Report marked ${pretty(nextStatus)} and audited.`);
      await Promise.all([loadReports(), loadSummary(), loadAudit()]);
    } catch (error) {
      setStatus(`Report review failed: ${error.message}`);
    } finally {
      setBusyId('');
    }
  }

  async function changeRole(member, nextRole) {
    if (nextRole === member.role) return;

    const isElevated = ['admin', 'super_admin'].includes(nextRole);

    if (isElevated && !isSuperAdmin) {
      setStatus('Only a super administrator can grant admin or super-admin roles.');
      return;
    }

    if (member.member_id === currentUser?.id) {
      setStatus('You cannot change your own staff role from this panel.');
      return;
    }

    const prompt = `Change ${member.display_name || member.username || member.email || member.member_id} from ${pretty(member.role)} to ${pretty(nextRole)}? This action will be audited.`;

    if (!window.confirm(prompt)) return;

    setBusyId(member.member_id);
    setStatus('Saving role change…');

    try {
      const { error } = await supabase.rpc('admin_set_member_role', {
        p_user_id: member.member_id,
        p_role: nextRole,
        p_reason: 'Changed from Ofsocio Admin Dashboard'
      });

      if (error) throw error;

      setStatus(`Member role updated to ${pretty(nextRole)} and recorded in the audit log.`);
      await Promise.all([loadMembers(), loadAudit(), loadSummary()]);
      onNotice?.('Member role updated and audited.');
    } catch (error) {
      setStatus(`Role change failed: ${error.message}`);
    } finally {
      setBusyId('');
    }
  }

  async function openRestrictions(member) {
    setSelectedMember(member);
    setRestrictionHistory([]);
    setStatus('Loading member restriction history…');

    try {
      const { data, error } = await supabase.rpc(
        'admin_list_member_restrictions',
        { p_user_id: member.member_id }
      );

      if (error) throw error;

      setRestrictionHistory(data || []);
      setStatus(`Restriction history loaded for ${member.display_name || member.username || member.email || 'member'}.`);
    } catch (error) {
      setStatus(`Could not load restriction history: ${error.message}`);
    }
  }

  async function applyRestriction(event) {
    event.preventDefault();

    if (!selectedMember) return;

    if (selectedMember.member_id === currentUser?.id) {
      setStatus('You cannot restrict your own account.');
      return;
    }

    const reason = restrictionReason.trim();

    if (reason.length < 3 || reason.length > 100) {
      setStatus('Enter a reason between 3 and 100 characters.');
      return;
    }

    if (
      restrictionDuration === 'temporary' &&
      !restrictionExpiry
    ) {
      setStatus('Select an expiry date for a temporary restriction.');
      return;
    }

    let endsAt = null;

    if (restrictionDuration === 'temporary') {
      const expiryDate = new Date(restrictionExpiry);

      if (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate.getTime() <= Date.now()
      ) {
        setStatus('The restriction expiry must be a future date and time.');
        return;
      }

      endsAt = expiryDate.toISOString();
    }

    const confirmed = window.confirm(
      `Apply ${pretty(restrictionType)} restriction to ${selectedMember.display_name || selectedMember.username || selectedMember.email || selectedMember.member_id}? This action will be recorded in the staff audit log.`
    );

    if (!confirmed) return;

    setBusyId(selectedMember.member_id);
    setStatus('Applying account restriction…');

    try {
      const { error } = await supabase.rpc('admin_apply_account_restriction', {
        p_user_id: selectedMember.member_id,
        p_restriction_type: restrictionType,
        p_reason_category: reason,
        p_ends_at: endsAt
      });

      if (error) throw error;

      setRestrictionReason('');
      setRestrictionExpiry('');
      setRestrictionDuration('permanent');

      const { data, error: historyError } = await supabase.rpc(
        'admin_list_member_restrictions',
        { p_user_id: selectedMember.member_id }
      );

      if (historyError) throw historyError;

      setRestrictionHistory(data || []);

      await Promise.all([loadAudit(), loadMembers(), loadSummary()]);

      setStatus('Restriction applied successfully and recorded in the staff audit log.');
      onNotice?.('Account restriction applied and audited.');
    } catch (error) {
      setStatus(`Restriction failed: ${error.message}`);
    } finally {
      setBusyId('');
    }
  }

  async function liftRestriction(restriction) {
    if (!selectedMember || !isActiveRestriction(restriction)) return;

    const confirmed = window.confirm(
      `Lift the ${pretty(restriction.restriction_type)} restriction on this member? This action will be audited.`
    );

    if (!confirmed) return;

    setBusyId(restriction.id);
    setStatus('Lifting account restriction…');

    try {
      const { error } = await supabase.rpc('admin_lift_account_restriction', {
        p_restriction_id: restriction.id,
        p_reason_category: 'Lifted from Ofsocio Admin Dashboard'
      });

      if (error) throw error;

      const { data, error: historyError } = await supabase.rpc(
        'admin_list_member_restrictions',
        { p_user_id: selectedMember.member_id }
      );

      if (historyError) throw historyError;

      setRestrictionHistory(data || []);

      await Promise.all([loadAudit(), loadMembers(), loadSummary()]);

      setStatus('Restriction lifted successfully and recorded in the staff audit log.');
      onNotice?.('Member restriction lifted and audited.');
    } catch (error) {
      setStatus(`Could not lift restriction: ${error.message}`);
    } finally {
      setBusyId('');
    }
  }

  const metrics = [
    ['Members', summary?.members_total],
    ['Posts', summary?.posts_total],
    ['Open reports', summary?.reports_open],
    ['Support queue', summary?.tickets_open],
    ['Premium active', summary?.premium_active],
    ['Pending ads', summary?.ads_pending]
  ];

  return (
    <section className="staff-admin-dashboard">
      <div className="view-heading staff-admin-heading">
        <div>
          <div className="eyebrow">OFSOCIO · SECURE STAFF WORKSPACE</div>
          <h1>Admin Dashboard</h1>
          <p>Member operations, staff access and platform oversight.</p>
        </div>

        <button
          type="button"
          className="button outline small-button"
          onClick={refresh}
          disabled={Boolean(busyId)}
        >
          Refresh data
        </button>
      </div>

      <div className="live-profile-tabs staff-admin-tabs" role="tablist" aria-label="Admin sections">
        {['Overview', 'Members & roles', 'Content reports', 'Audit log'].map(item => (
          <button
            type="button"
            role="tab"
            aria-selected={section === item}
            key={item}
            className={section === item ? 'active' : ''}
            onClick={() => setSection(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {section === 'Overview' && (
        <>
          <div className="staff-admin-metrics">
            {metrics.map(([label, value]) => (
              <article className="panel staff-admin-metric" key={label}>
                <span>{label}</span>
                <strong>{Number(value || 0).toLocaleString()}</strong>
              </article>
            ))}
          </div>

          <section className="panel staff-admin-info">
            <h2>Operations overview</h2>
            <p>
              Search member accounts, manage staff roles, review content reports
              and apply supported account restrictions. Customer-service agents
              handle member tickets from the Customer Service workspace.
            </p>
            <p className="staff-admin-security-note">
              Restriction actions are checked by Supabase and recorded in the
              staff audit log. They do not automatically delete member accounts.
            </p>
          </section>
        </>
      )}

      {section === 'Members & roles' && (
        <section className="panel staff-admin-members">
          <div className="staff-admin-section-head">
            <div>
              <h2>Member directory</h2>
              <p>Search accounts, manage roles and review account restrictions.</p>
            </div>
            <span className="staff-admin-count">{members.length} shown</span>
          </div>

          <form className="staff-admin-search" onSubmit={searchMembers}>
            <input
              value={memberSearch}
              onChange={event => setMemberSearch(event.target.value)}
              placeholder="Search by name, username or email"
              aria-label="Search members"
            />
            <button className="button primary" type="submit">Search</button>
          </form>

          {members.length ? (
            <div className="staff-admin-member-list">
              {members.map(member => (
                <article className="staff-admin-member" key={member.member_id}>
                  <div className="staff-admin-member-details">
                    <strong>{member.display_name || member.username || 'Ofsocio member'}</strong>
                    <span>
                      {member.username ? `@${member.username} · ` : ''}
                      {member.email || member.member_id}
                    </span>
                    <small>
                      Joined {formatDate(member.created_at)} · Current role: {pretty(member.role)}
                    </small>
                  </div>

                  <div className="staff-admin-role-control">
                    <label htmlFor={`staff-role-${member.member_id}`}>Access role</label>
                    <select
                      id={`staff-role-${member.member_id}`}
                      value={member.role || 'user'}
                      disabled={
                        busyId === member.member_id ||
                        member.member_id === currentUser?.id ||
                        (!isSuperAdmin && ['admin', 'super_admin'].includes(member.role))
                      }
                      onChange={event => changeRole(member, event.target.value)}
                    >
                      {roleOptions.map(option => (
                        <option
                          value={option}
                          key={option}
                          disabled={!isSuperAdmin && ['admin', 'super_admin'].includes(option)}
                        >
                          {pretty(option)}
                        </option>
                      ))}
                    </select>
                    {member.member_id === currentUser?.id && <small>Your own role is locked.</small>}
                  </div>

                  <div className="staff-admin-restriction-actions">
                    <button
                      type="button"
                      className="button outline small-button"
                      disabled={Boolean(busyId)}
                      onClick={() => openRestrictions(member)}
                    >
                      Manage restrictions
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No members found for this search.</div>
          )}

          <p className="staff-admin-security-note">
            Role and restriction permissions are enforced by Supabase. Only a
            super administrator can grant admin or super-admin roles.
          </p>

          {selectedMember && (
            <section className="staff-admin-restrictions panel">
              <div className="staff-admin-section-head">
                <div>
                  <h2>Account restrictions</h2>
                  <p>
                    Member: {selectedMember.display_name || selectedMember.username || selectedMember.email || selectedMember.member_id}
                  </p>
                </div>

                <button
                  type="button"
                  className="button outline small-button"
                  onClick={() => {
                    setSelectedMember(null);
                    setRestrictionHistory([]);
                  }}
                >
                  Close
                </button>
              </div>

              <form className="staff-admin-restriction-form" onSubmit={applyRestriction}>
                <div>
                  <label htmlFor="restriction-type">Restriction type</label>
                  <select
                    id="restriction-type"
                    value={restrictionType}
                    onChange={event => setRestrictionType(event.target.value)}
                  >
                    {restrictionOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="restriction-duration">Duration</label>
                  <select
                    id="restriction-duration"
                    value={restrictionDuration}
                    onChange={event => setRestrictionDuration(event.target.value)}
                  >
                    <option value="permanent">Until manually lifted</option>
                    <option value="temporary">Temporary restriction</option>
                  </select>
                </div>

                {restrictionDuration === 'temporary' && (
                  <div>
                    <label htmlFor="restriction-expiry">Expiry date and time</label>
                    <input
                      id="restriction-expiry"
                      type="datetime-local"
                      value={restrictionExpiry}
                      onChange={event => setRestrictionExpiry(event.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="staff-admin-restriction-reason">
                  <label htmlFor="restriction-reason">Reason (3–100 characters)</label>
                  <input
                    id="restriction-reason"
                    value={restrictionReason}
                    onChange={event => setRestrictionReason(event.target.value)}
                    minLength={3}
                    maxLength={100}
                    required
                    placeholder="Enter a clear reason for this restriction"
                  />
                </div>

                <button
                  type="submit"
                  className="button primary"
                  disabled={Boolean(busyId) || selectedMember.member_id === currentUser?.id}
                >
                  Apply restriction
                </button>
              </form>

              {selectedMember.member_id === currentUser?.id && (
                <p className="staff-admin-security-note">
                  You cannot apply restrictions to your own account.
                </p>
              )}

              <div className="staff-admin-restriction-history">
                <h3>Restriction history</h3>

                {restrictionHistory.length ? (
                  restrictionHistory.map(item => (
                    <article className="staff-admin-restriction-item" key={item.id}>
                      <div>
                        <strong>{pretty(item.restriction_type)}</strong>
                        <span>{item.reason_category}</span>
                        <small>
                          Started: {formatDate(item.starts_at)}
                          {' · '}
                          Expires: {item.ends_at ? formatDate(item.ends_at) : 'No expiry'}
                        </small>
                        <small>
                          {item.lifted_at
                            ? `Lifted: ${formatDate(item.lifted_at)}`
                            : isActiveRestriction(item)
                              ? 'Currently active'
                              : 'Expired or not yet active'}
                        </small>
                      </div>

                      {isActiveRestriction(item) && (
                        <button
                          type="button"
                          className="button outline small-button"
                          disabled={Boolean(busyId)}
                          onClick={() => liftRestriction(item)}
                        >
                          Lift restriction
                        </button>
                      )}
                    </article>
                  ))
                ) : (
                  <div className="staff-admin-restriction-empty">
                    No restriction history found for this member.
                  </div>
                )}
              </div>
            </section>
          )}
        </section>
      )}

      {section === 'Content reports' && (
        <section className="panel staff-admin-audit">
          <div className="staff-admin-section-head">
            <div>
              <h2>Content reports</h2>
              <p>Review member reports and record a decision.</p>
            </div>
            <span className="staff-admin-count">{reports.length} open</span>
          </div>

          {reports.length ? (
            <div className="staff-admin-audit-list">
              {reports.map(report => (
                <article className="staff-admin-audit-row" key={report.id}>
                  <div>
                    <strong>{pretty(report.target_type)} · {pretty(report.status)}</strong>
                    <span>{report.reason}</span>
                    <small>{formatDate(report.created_at)} · Target {report.target_id}</small>
                  </div>

                  <div className="staff-admin-report-actions">
                    <button
                      type="button"
                      className="button outline small-button"
                      disabled={busyId === report.id}
                      onClick={() => reviewReport(report, 'reviewing')}
                    >
                      Mark reviewing
                    </button>
                    <button
                      type="button"
                      className="button outline small-button"
                      disabled={busyId === report.id}
                      onClick={() => reviewReport(report, 'dismissed')}
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      className="button primary small-button"
                      disabled={busyId === report.id}
                      onClick={() => reviewReport(report, 'resolved')}
                    >
                      Resolve
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No open content reports.</div>
          )}
        </section>
      )}

      {section === 'Audit log' && (
        <section className="panel staff-admin-audit">
          <div className="staff-admin-section-head">
            <div>
              <h2>Staff audit log</h2>
              <p>Recent privileged actions recorded by the database.</p>
            </div>
            <button
              type="button"
              className="button outline small-button"
              onClick={loadAudit}
            >
              Reload
            </button>
          </div>

          {auditRows.length ? (
            <div className="staff-admin-audit-list">
              {auditRows.map(row => (
                <article className="staff-admin-audit-row" key={row.id}>
                  <div>
                    <strong>{pretty(row.action)}</strong>
                    <span>{pretty(row.actor_role)} · {row.actor_id}</span>
                    <small>
                      {formatDate(row.created_at)} · {row.entity_type}
                      {row.entity_id ? ` · ${row.entity_id}` : ''}
                    </small>
                  </div>
                  <details>
                    <summary>Details</summary>
                    <pre>{JSON.stringify(row.details || {}, null, 2)}</pre>
                  </details>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No staff audit entries yet.</div>
          )}
        </section>
      )}

      <p className="staff-admin-status" role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
