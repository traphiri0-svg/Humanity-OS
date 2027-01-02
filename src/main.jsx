
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, BadgeCheck, ClipboardList, FileCheck2,
  HeartHandshake, LogOut, Package, Plus, RefreshCw,
  ShieldCheck, Users, X, Menu, AlertCircle,
  BriefcaseBusiness
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './supabase.js';
import './styles.css';

const missions = [
  ['essential_resources', 'Essential resources'],
  ['employment', 'Employment'],
  ['disaster_response', 'Disaster response']
];

const statusLabel = value =>
  (value || 'Not specified')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, c => c.toUpperCase());

function App() {
  const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');

  const [organisation, setOrganisation] = useState(null);
  const [membershipRole, setMembershipRole] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('ngo');
  const [country, setCountry] = useState('South Africa');

  const [needs, setNeeds] = useState([]);
  const [resources, setResources] = useState([]);
  const [donors, setDonors] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [evidenceList, setEvidenceList] = useState([]);
  const [allocations, setAllocations] = useState([]);

  const [activeTab, setActiveTab] = useState('overview');
  const [filter, setFilter] = useState('all');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [showDonor, setShowDonor] = useState(false);
  const [showResource, setShowResource] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);
  const [showAllocation, setShowAllocation] = useState(false);

  // Need form
  const [title, setTitle] = useState('');
  const [mission, setMission] = useState('essential_resources');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [priority, setPriority] = useState('medium');

  // Donor form
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorType, setDonorType] = useState('Individual');
  const [donorLocation, setDonorLocation] = useState('');

  // Resource form
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('essential_resources');
  const [resQty, setResQty] = useState('50');
  const [resLocation, setResLocation] = useState('');
  const [resDonorId, setResDonorId] = useState('');
  const [resDesc, setResDesc] = useState('');

  // Evidence form
  const [evAssignmentId, setEvAssignmentId] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evOutcome, setEvOutcome] = useState('delivered');

  // Allocation form
  const [allocNeedId, setAllocNeedId] = useState('');
  const [allocResourceId, setAllocResourceId] = useState('');
  const [allocQty, setAllocQty] = useState('1');
  const [allocNotes, setAllocNotes] = useState('');

  function notify(text, type = 'info') {
    setMessage(text);
    setMessageType(type);
  }

  useEffect(() => {
    if (!supabase) return;

    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        notify(error.message, 'error');
        return;
      }

      setSession(data.session);
    }

    checkSession();

    const { data } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadWorkspace();
    } else {
      clearWorkspace();
    }
  }, [session?.user?.id]);

  function clearWorkspace() {
    setOrganisation(null);
    setMembershipRole(null);
    setNeeds([]);
    setResources([]);
    setDonors([]);
    setAssignments([]);
    setEvidenceList([]);
    setAllocations([]);
  }

  async function loadWorkspace() {
    if (!supabase || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const { data: memberships, error: memberError } = await supabase
        .from('organisation_members')
        .select('organisation_id, role')
        .eq('user_id', session.user.id);

      if (memberError) throw memberError;

      const ids = (memberships || []).map(
        item => item.organisation_id
      );

      if (!ids.length) {
        clearWorkspace();
        return;
      }

      const { data: orgs, error: orgError } = await supabase
        .from('organisations')
        .select('id, name, organisation_type, country, created_at')
        .in('id', ids)
        .order('created_at', { ascending: true });

      if (orgError) throw orgError;

      const org = orgs?.[0] || null;

      if (!org) {
        clearWorkspace();
        return;
      }

      setOrganisation(org);

      const currentMembership = (memberships || []).find(
        item => item.organisation_id === org.id
      );

      setMembershipRole(currentMembership?.role || 'member');

      const queries = [
        [
          'Needs',
          supabase.from('needs')
            .select('*')
            .eq('organisation_id', org.id)
            .order('created_at', { ascending: false }),
          setNeeds
        ],
        [
          'Resources',
          supabase.from('resources')
            .select('*')
            .eq('organisation_id', org.id)
            .order('created_at', { ascending: false }),
          setResources
        ],
        [
          'Donors',
          supabase.from('donors')
            .select('*')
            .eq('organisation_id', org.id)
            .order('created_at', { ascending: false }),
          setDonors
        ],
        [
          'Assignments',
          supabase.from('assignments')
            .select('*')
            .eq('assigned_organisation_id', org.id)
            .order('created_at', { ascending: false }),
          setAssignments
        ],
        [
          'Evidence',
          supabase.from('evidence')
            .select('*')
            .eq('organisation_id', org.id)
            .order('created_at', { ascending: false }),
          setEvidenceList
        ],
        [
          'Allocations',
          supabase.from('allocations')
            .select('*')
            .order('created_at', { ascending: false }),
          setAllocations
        ]
      ];

      await Promise.all(
        queries.map(async ([label, query, setter]) => {
          try {
            const { data, error } = await query;

            if (error) {
              notify(`${label} could not load: ${error.message}`, 'error');
              setter([]);
              return;
            }

            setter(data || []);
          } catch (error) {
            notify(`${label} could not load: ${error.message}`, 'error');
            setter([]);
          }
        })
      );
    } catch (error) {
      notify(error.message || 'Could not load workspace.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function authenticate(e) {
    e.preventDefault();
    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() },
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        notify(
          data.session
            ? 'Account created successfully.'
            : 'Account created. Check your email to confirm.',
          'success'
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
      }
    } catch (error) {
      notify(error.message || 'Authentication failed.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createOrganisation(e) {
    e.preventDefault();
    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc(
        'create_organisation_with_owner',
        {
          p_name: orgName.trim(),
          p_type: orgType,
          p_country: country.trim()
        }
      );

      if (error) throw error;

      setOrgName('');
      await loadWorkspace();
      notify('Organisation created successfully.', 'success');
    } catch (error) {
      notify(error.message || 'Could not create organisation.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createNeed(e) {
    e.preventDefault();
    if (!organisation || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.from('needs').insert({
        reference_code: `IL-${Date.now().toString().slice(-8)}`,
        organisation_id: organisation.id,
        mission,
        title: title.trim(),
        description: description.trim(),
        general_location: location.trim(),
        quantity_label: quantity.trim() || null,
        priority,
        created_by: session.user.id
      });

      if (error) throw error;

      setTitle('');
      setDescription('');
      setLocation('');
      setQuantity('');
      setPriority('medium');
      setShowCreate(false);

      await loadWorkspace();
      notify('Need registered successfully.', 'success');
    } catch (error) {
      notify(error.message || 'Could not save need.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createDonor(e) {
    e.preventDefault();
    if (!organisation) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.from('donors').insert({
        organisation_id: organisation.id,
        name: donorName.trim(),
        donor_type: donorType,
        phone: donorPhone.trim() || null,
        email: donorEmail.trim() || null,
        location: donorLocation.trim() || null
      });

      if (error) throw error;

      setDonorName('');
      setDonorPhone('');
      setDonorEmail('');
      setDonorLocation('');
      setShowDonor(false);

      await loadWorkspace();
      notify('Donor registered successfully.', 'success');
    } catch (error) {
      notify(error.message || 'Could not save donor.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createResource(e) {
    e.preventDefault();
    if (!organisation || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const amount = Number(resQty);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Enter a valid resource quantity.');
      }

      const { error } = await supabase.from('resources').insert({
        organisation_id: organisation.id,
        title: resTitle.trim(),
        resource_type: resType,
        description: resDesc.trim() || `${amount} units`,
        general_location: resLocation.trim(),
        quantity_label: `${amount} units`,
        availability_status: 'available',
        donor_id: resDonorId || null,
        created_by: session.user.id
      });

      if (error) throw error;

      setResTitle('');
      setResQty('50');
      setResDesc('');
      setResDonorId('');
      setShowResource(false);

      await loadWorkspace();
      notify('Resource registered successfully.', 'success');
    } catch (error) {
      notify(error.message || 'Could not save resource.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createAllocation(e) {
    e.preventDefault();

    if (!organisation) return;

    const amount = Number(allocQty);

    if (!allocNeedId || !allocResourceId) {
      notify('Select a need and a resource.', 'error');
      return;
    }

    if (!Number.isInteger(amount) || amount < 1) {
      notify('Enter a valid whole-number quantity.', 'error');
      return;
    }

    const selectedNeed = needs.find(
      item => String(item.id) === String(allocNeedId)
    );

    const selectedResource = resources.find(
      item => String(item.id) === String(allocResourceId)
    );

    if (!selectedNeed || !selectedResource) {
      notify('Selected need or resource could not be found.', 'error');
      return;
    }

    if (selectedResource.availability_status !== 'available') {
      notify('This resource is not currently available.', 'error');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('allocations')
        .insert({
          need_id: selectedNeed.id,
          resource_id: selectedResource.id,
          quantity: amount,
          status: 'allocated',
          notes: allocNotes.trim() || null
        });

      if (error) throw error;

      setAllocNeedId('');
      setAllocResourceId('');
      setAllocQty('1');
      setAllocNotes('');
      setShowAllocation(false);

      await loadWorkspace();

      notify('Resource allocated successfully.', 'success');
    } catch (error) {
      notify(error.message || 'Could not save allocation.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function createEvidence(e) {
    e.preventDefault();

    if (!organisation) return;

    setBusy(true);
    setMessage('');

    try {
      if (!evTitle.trim()) {
        throw new Error('Enter an evidence title.');
      }

      const assignment = evAssignmentId
        ? assignments.find(
            item => String(item.id) === String(evAssignmentId)
          )
        : null;

      if (evAssignmentId && !assignment) {
        throw new Error('Selected assignment could not be found.');
      }

      const { error } = await supabase
        .from('evidence')
        .insert({
          organisation_id: organisation.id,
          assignment_id: assignment?.id || null,
          title: evTitle.trim(),
          description: evDesc.trim() || null,
          evidence_type: 'delivery_note',
          outcome_status: evOutcome,
          verification_status: 'pending'
        });

      if (error) throw error;

      setEvAssignmentId('');
      setEvTitle('');
      setEvDesc('');
      setEvOutcome('delivered');
      setShowEvidence(false);

      await loadWorkspace();

      notify(
        'Evidence submitted successfully. Awaiting verification.',
        'success'
      );
    } catch (error) {
      notify(error.message || 'Could not save evidence.', 'error');
    } finally {
      setBusy(false);
    }
  }

  // OWNER EVIDENCE VERIFICATION
  async function reviewEvidence(evidenceId, decision) {
    if (!organisation || !session?.user) {
      notify('You must be signed in to review evidence.', 'error');
      return;
    }

    if (membershipRole !== 'owner') {
      notify('Only organisation owners can verify evidence.', 'error');
      return;
    }

    if (!['verified', 'rejected'].includes(decision)) {
      notify('Invalid verification decision.', 'error');
      return;
    }

    const evidence = evidenceList.find(
      item => String(item.id) === String(evidenceId)
    );

    if (!evidence) {
      notify('Evidence record could not be found.', 'error');
      return;
    }

    if (evidence.verification_status !== 'pending') {
      notify('This evidence has already been reviewed.', 'error');
      return;
    }

    let reviewNote = '';
    let rejectionReason = '';

    if (decision === 'rejected') {
      rejectionReason = window.prompt(
        'Enter the reason for rejecting this evidence:'
      );

      if (rejectionReason === null) return;

      rejectionReason = rejectionReason.trim();

      if (!rejectionReason) {
        notify('A rejection reason is required.', 'error');
        return;
      }
    } else {
      reviewNote = window.prompt(
        'Optional verification note:',
        'Evidence reviewed and approved.'
      );

      if (reviewNote === null) return;

      reviewNote = reviewNote.trim();
    }

    setBusy(true);
    setMessage('');

    try {
      const updateData = {
        verification_status: decision,
        verified_by: session.user.id,
        verified_at: new Date().toISOString(),
        verification_note: reviewNote || null,
        rejection_reason: rejectionReason || null
      };

      const { data, error } = await supabase
        .from('evidence')
        .update(updateData)
        .eq('id', evidenceId)
        .eq('organisation_id', organisation.id)
        .eq('verification_status', 'pending')
        .select('id')
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          'No evidence was updated. Check your owner permissions and evidence status.'
        );
      }

      await loadWorkspace();

      notify(
        decision === 'verified'
          ? 'Evidence approved successfully.'
          : 'Evidence rejected. The reason has been recorded.',
        'success'
      );
    } catch (error) {
      notify(
        error.message || 'Could not update evidence verification.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  }

  async function matchResource(resourceId, needId) {
    if (!organisation) return;

    setBusy(true);
    setMessage('');

    try {
      const resource = resources.find(
        item => item.id === resourceId
      );

      if (!resource || resource.availability_status !== 'available') {
        throw new Error('This resource is no longer available.');
      }

      const { error } = await supabase.from('resource_matches').insert({
        organisation_id: organisation.id,
        need_id: needId,
        resource_id: resourceId,
        status: 'matched'
      });

      if (error) throw error;

      const { error: updateError } = await supabase
        .from('resources')
        .update({ availability_status: 'allocated' })
        .eq('id', resourceId)
        .eq('organisation_id', organisation.id)
        .eq('availability_status', 'available');

      if (updateError) throw updateError;

      await loadWorkspace();
      notify('Resource matched successfully.', 'success');
    } catch (error) {
      notify(`Match failed: ${error.message}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) notify(error.message, 'error');
  }

  const filteredNeeds = useMemo(
    () => filter === 'all'
      ? needs
      : needs.filter(item => item.mission === filter),
    [needs, filter]
  );

  const verified = evidenceList.filter(
    item => item.verification_status === 'verified'
  ).length;

  const pendingEvidence = evidenceList.filter(
    item => item.verification_status === 'pending'
  ).length;

  const rejectedEvidence = evidenceList.filter(
    item => item.verification_status === 'rejected'
  ).length;

  const active = needs.filter(
    item => !['verified', 'closed', 'cancelled'].includes(item.status)
  ).length;

  const available = resources.filter(
    item => item.availability_status === 'available'
  ).length;

  const navigation = [
    ['overview', 'Overview', Activity],
    ['needs', 'Needs & requests', ClipboardList],
    ['assignments', 'Assignments', BriefcaseBusiness],
    ['resources', 'Resources', Package],
    ['donors', 'Donors', Users],
    ['allocations', 'Allocations', Package],
    ['evidence', 'Evidence & outcomes', FileCheck2]
  ];

  if (!isSupabaseConfigured || !supabase) return <SetupScreen />;

  if (!session) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <Brand />
          <p className="eyebrow">SECURE WORKSPACE ACCESS</p>
          <h1>
            {authMode === 'signin'
              ? 'Welcome back.'
              : 'Create your account.'}
          </h1>
          <p className="muted">Sign in to access HUMANITY OS.</p>

          <form onSubmit={authenticate} className="form-stack">
            {authMode === 'signup' && (
              <label>
                Your name
                <input
                  required
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={
                  authMode === 'signin'
                    ? 'current-password'
                    : 'new-password'
                }
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy
                ? 'Please wait...'
                : authMode === 'signin'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <button
            className="link-button"
            onClick={() => {
              setAuthMode(
                authMode === 'signin' ? 'signup' : 'signin'
              );
              setMessage('');
            }}
          >
            {authMode === 'signin'
              ? 'New here? Create an account'
              : 'Already registered? Sign in'}
          </button>

          <Notice message={message} type={messageType} />

          <p className="safety">
            Protected by Supabase authentication and database policies.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
        <Brand />
        <div className="nav-caption">WORKSPACE</div>

        {navigation.map(([id, label, Icon]) => (
          <button
            key={id}
            className={`nav-current ${
              activeTab === id ? 'selected' : ''
            }`}
            onClick={() => {
              setActiveTab(id);
              setMobileMenu(false);
            }}
          >
            <Icon size={17} />
            {label}
            {id === 'resources' && ` (${resources.length})`}
            {id === 'donors' && ` (${donors.length})`}
            {id === 'assignments' && ` (${assignments.length})`}
            {id === 'evidence' && ` (${evidenceList.length})`}
            {id === 'allocations' && ` (${allocations.length})`}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="safe-card">
            <ShieldCheck size={18} />
            <b>Responsible impact</b>
            <p>
              Protect beneficiary information and maintain accountable records.
            </p>
          </div>

          <button className="logout" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="refresh"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu size={19} />
          </button>

          <span>
            Workspace / <b>{statusLabel(activeTab)}</b>
          </span>

          <span className="live-pill">SUPABASE CONNECTED</span>
        </header>

        <div className="page">
          <div className="welcome">
            <div>
              <p className="eyebrow">GLOBAL IMPACT COORDINATION</p>
              <h1>Make action count.</h1>
              <p className="muted">
                Connect community needs with resources, donors and accountable outcomes.
              </p>
            </div>

            {organisation && (
              <div className="action-buttons">
                <button
                  className="primary"
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={16} /> Register need
                </button>

                <button
                  className="primary"
                  onClick={() => setShowDonor(true)}
                >
                  <Plus size={16} /> Register donor
                </button>

                <button
                  className="primary"
                  onClick={() => setShowResource(true)}
                >
                  <Plus size={16} /> Register resource
                </button>

                <button
                  className="primary"
                  onClick={() => setShowEvidence(true)}
                >
                  <Plus size={16} /> Add evidence
                </button>

                <button
                  className="primary"
                  disabled={
                    needs.length === 0 ||
                    !resources.some(
                      r => r.availability_status === 'available'
                    )
                  }
                  onClick={() => setShowAllocation(true)}
                >
                  <Plus size={16} /> Allocate resource
                </button>
              </div>
            )}
          </div>

          <Notice message={message} type={messageType} />

          {!organisation ? (
            <section className="panel setup-panel">
              <h2>Create your organisation workspace</h2>
              <p className="muted">
                Your first organisation will be created with you as its owner.
              </p>

              <form
                onSubmit={createOrganisation}
                className="form-stack"
              >
                <label>
                  Organisation name
                  <input
                    required
                    value={orgName}
                    onChange={e => setOrgName(e.target.value)}
                    placeholder="HUMANITY OS Pilot"
                  />
                </label>

                <label>
                  Organisation type
                  <select
                    value={orgType}
                    onChange={e => setOrgType(e.target.value)}
                  >
                    <option value="ngo">NGO</option>
                    <option value="business">Business</option>
                    <option value="government">Government</option>
                    <option value="community_group">Community group</option>
                    <option value="service_provider">Service provider</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Country
                  <input
                    required
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                  />
                </label>

                <button className="primary" disabled={busy}>
                  {busy ? 'Creating...' : 'Create organisation'}
                </button>
              </form>
            </section>
          ) : (
            <>
              <div className="org-line">
                <div>
                  <span className="muted">ORGANISATION</span>
                  <b>{organisation.name}</b>
                </div>

                <span className="status">
                  {statusLabel(organisation.organisation_type)}
                  {' · '}
                  {organisation.country || 'Country not set'}
                  {' · '}
                  {statusLabel(membershipRole)}
                </span>

                <button
                  className="refresh"
                  onClick={loadWorkspace}
                  disabled={busy}
                >
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              <div className="stats">
                <Stat
                  icon={<ClipboardList />}
                  label="Registered needs"
                  value={needs.length}
                />
                <Stat
                  icon={<Activity />}
                  label="Active requests"
                  value={active}
                />
                <Stat
                  icon={<Package />}
                  label="Available resources"
                  value={available}
                />
                <Stat
                  icon={<Users />}
                  label="Donors"
                  value={donors.length}
                />
                <Stat
                  icon={<BriefcaseBusiness />}
                  label="Assignments"
                  value={assignments.length}
                />
                <Stat
                  icon={<Package />}
                  label="Allocations"
                  value={allocations.length}
                />
                <Stat
                  icon={<BadgeCheck />}
                  label="Verified outcomes"
                  value={verified}
                />
                <Stat
                  icon={<FileCheck2 />}
                  label="Evidence"
                  value={evidenceList.length}
                />
              </div>

              {(activeTab === 'overview' || activeTab === 'needs') && (
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Needs & requests</h2>
                      <p className="muted">
                        Community coordination requests.
                      </p>
                    </div>

                    <select
                      value={filter}
                      onChange={e => setFilter(e.target.value)}
                    >
                      <option value="all">All missions</option>
                      {missions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredNeeds.length === 0 ? (
                    <div className="empty">
                      No needs registered yet.
                    </div>
                  ) : filteredNeeds.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>
                        <span>
                          {item.reference_code} · {statusLabel(item.mission)}
                          {' · '}{item.general_location}
                        </span>
                        <small>
                          {item.quantity_label || 'Quantity not specified'}
                          {' · Priority: '}{statusLabel(item.priority)}
                        </small>
                      </div>
                      <span className="status">
                        {statusLabel(item.status)}
                      </span>
                    </article>
                  ))}
                </section>
              )}

              {(activeTab === 'overview' || activeTab === 'assignments') && (
                <section className="panel resource-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Assignments</h2>
                      <p className="muted">
                        Work allocated to your organisation.
                      </p>
                    </div>
                  </div>

                  {assignments.length === 0 ? (
                    <p className="empty">
                      No assignments are currently linked to this organisation.
                    </p>
                  ) : assignments.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title || 'Untitled assignment'}</b>
                        <span>
                          {item.description || 'No description provided'}
                        </span>
                        <small>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString()
                            : ''}
                        </small>
                      </div>
                      <span className="status">
                        {statusLabel(item.status)}
                      </span>
                    </article>
                  ))}
                </section>
              )}

              {(activeTab === 'overview' || activeTab === 'donors') && (
                <section className="panel resource-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Donors</h2>
                      <p className="muted">
                        People and organisations providing support.
                      </p>
                    </div>

                    <button
                      className="primary"
                      onClick={() => setShowDonor(true)}
                    >
                      <Plus size={15} /> Add donor
                    </button>
                  </div>

                  {donors.length === 0 ? (
                    <p className="empty">No donors registered yet.</p>
                  ) : donors.map(d => (
                    <article className="need" key={d.id}>
                      <div>
                        <b>{d.name}</b>
                        <span>
                          {statusLabel(d.donor_type)}
                          {' · '}{d.location || 'Location not specified'}
                        </span>
                        <small>
                          {d.phone || ''}
                          {d.email ? ` · ${d.email}` : ''}
                        </small>
                      </div>
                    </article>
                  ))}
                </section>
              )}

              {(activeTab === 'overview' || activeTab === 'resources') && (
                <section className="panel resource-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Resources</h2>
                      <p className="muted">
                        Manage donations and available resources.
                      </p>
                    </div>

                    <button
                      className="primary"
                      onClick={() => setShowResource(true)}
                    >
                      <Plus size={15} /> Add resource
                    </button>
                  </div>

                  {resources.length === 0 ? (
                    <p className="empty">No resources registered yet.</p>
                  ) : resources.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>
                        <span>
                          {statusLabel(item.resource_type)}
                          {' · '}{item.general_location}
                        </span>
                        <small>
                          {item.quantity_label || 'Quantity not specified'}
                          {' · '}{statusLabel(item.availability_status)}
                        </small>

                        {item.availability_status === 'available' && (
                          <div className="match-actions">
                            {needs
                              .filter(n =>
                                !['closed', 'cancelled', 'verified'].includes(n.status)
                              )
                              .map(n => (
                                <button
                                  key={n.id}
                                  className="refresh"
                                  disabled={busy}
                                  onClick={() => matchResource(item.id, n.id)}
                                >
                                  Match to: {n.title}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      <span className="status">
                        {statusLabel(item.availability_status)}
                      </span>
                    </article>
                  ))}
                </section>
              )}

              {(activeTab === 'overview' || activeTab === 'allocations') && (
                <section className="panel resource-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Resource allocations</h2>
                      <p className="muted">
                        Track resources assigned to community needs.
                      </p>
                    </div>

                    <button
                      className="primary"
                      disabled={
                        needs.length === 0 ||
                        !resources.some(
                          r => r.availability_status === 'available'
                        )
                      }
                      onClick={() => setShowAllocation(true)}
                    >
                      <Plus size={15} /> New allocation
                    </button>
                  </div>

                  {allocations.length === 0 ? (
                    <p className="empty">
                      No allocations registered yet.
                    </p>
                  ) : allocations.map(a => {
                    const need = needs.find(
                      n => String(n.id) === String(a.need_id)
                    );

                    const resource = resources.find(
                      r => String(r.id) === String(a.resource_id)
                    );

                    return (
                      <article className="need" key={a.id}>
                        <div>
                          <b>
                            {resource?.title || 'Resource'}
                            {' → '}
                            {need?.title || 'Need'}
                          </b>
                          <span>Quantity: {a.quantity}</span>
                          {a.notes && <small>{a.notes}</small>}
                        </div>

                        <span className="status">
                          {statusLabel(a.status)}
                        </span>
                      </article>
                    );
                  })}
                </section>
              )}

              {(activeTab === 'overview' || activeTab === 'evidence') && (
                <section className="panel resource-panel">
                  <div className="panel-head">
                    <div>
                      <h2>Evidence & outcomes</h2>
                      <p className="muted">
                        Track proof of delivery and verified impact.
                      </p>
                    </div>

                    <button
                      className="primary"
                      onClick={() => setShowEvidence(true)}
                    >
                      <Plus size={15} /> Add evidence
                    </button>
                  </div>

                  <div className="stats">
                    <Stat
                      icon={<FileCheck2 />}
                      label="Total evidence"
                      value={evidenceList.length}
                    />
                    <Stat
                      icon={<Activity />}
                      label="Pending verification"
                      value={pendingEvidence}
                    />
                    <Stat
                      icon={<BadgeCheck />}
                      label="Verified evidence"
                      value={verified}
                    />
                    <Stat
                      icon={<AlertCircle />}
                      label="Rejected evidence"
                      value={rejectedEvidence}
                    />
                  </div>

                  {membershipRole === 'owner' && (
                    <p className="safety">
                      Owner verification access is active. Review pending
                      evidence below.
                    </p>
                  )}

                  {evidenceList.length === 0 ? (
                    <p className="empty">
                      No evidence records yet.
                    </p>
                  ) : evidenceList.map(ev => {
                    const assignment = assignments.find(
                      item => String(item.id) === String(ev.assignment_id)
                    );

                    return (
                      <article className="need" key={ev.id}>
                        <div>
                          <b>{ev.title || 'Untitled evidence'}</b>

                          <span>
                            Outcome: {statusLabel(ev.outcome_status)}
                          </span>

                          <small>
                            Assignment: {assignment?.title || 'No assignment linked'}
                          </small>

                          {ev.description && (
                            <small>{ev.description}</small>
                          )}

                          {ev.verification_status === 'verified' && (
                            <div className="verification-details">
                              <small>
                                Approved by: {ev.verified_by || 'Recorded reviewer'}
                              </small>
                              {ev.verified_at && (
                                <small>
                                  Reviewed: {new Date(ev.verified_at).toLocaleString()}
                                </small>
                              )}
                              {ev.verification_note && (
                                <small>
                                  Note: {ev.verification_note}
                                </small>
                              )}
                            </div>
                          )}

                          {ev.verification_status === 'rejected' && (
                            <div className="verification-details">
                              <small>
                                Rejected by: {ev.verified_by || 'Recorded reviewer'}
                              </small>
                              {ev.verified_at && (
                                <small>
                                  Reviewed: {new Date(ev.verified_at).toLocaleString()}
                                </small>
                              )}
                              {ev.rejection_reason && (
                                <small>
                                  Rejection reason: {ev.rejection_reason}
                                </small>
                              )}
                            </div>
                          )}

                          {membershipRole === 'owner' &&
                            ev.verification_status === 'pending' && (
                              <div className="match-actions">
                                <button
                                  type="button"
                                  className="primary"
                                  disabled={busy}
                                  onClick={() => reviewEvidence(ev.id, 'verified')}
                                >
                                  <BadgeCheck size={15} /> Approve evidence
                                </button>

                                <button
                                  type="button"
                                  className="refresh"
                                  disabled={busy}
                                  onClick={() => reviewEvidence(ev.id, 'rejected')}
                                >
                                  <X size={15} /> Reject evidence
                                </button>
                              </div>
                            )}
                        </div>

                        <span className="status">
                          {statusLabel(ev.verification_status)}
                        </span>
                      </article>
                    );
                  })}
                </section>
              )}

              <footer>
                HUMANITY OS · IMPACTLINK ONE
                <span>Version 1.3 · Evidence verification</span>
              </footer>
            </>
          )}
        </div>
      </main>

      {showCreate && (
        <Modal
          title="Register a need"
          close={() => setShowCreate(false)}
        >
          <form onSubmit={createNeed} className="form-stack">
            <label>
              Request title
              <input
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </label>

            <label>
              Mission
              <select
                value={mission}
                onChange={e => setMission(e.target.value)}
              >
                {missions.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </label>

            <label>
              Description
              <textarea
                required
                rows="3"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </label>

            <label>
              General location
              <input
                required
                value={location}
                onChange={e => setLocation(e.target.value)}
              />
            </label>

            <label>
              Quantity / scope
              <input
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
              />
            </label>

            <label>
              Priority
              <select
                value={priority}
                onChange={e => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <p className="safety">
              Do not enter beneficiary names, identity numbers or sensitive personal information.
            </p>

            <button className="primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save need'}
            </button>
          </form>
        </Modal>
      )}

      {showDonor && (
        <Modal
          title="Register donor"
          close={() => setShowDonor(false)}
        >
          <form onSubmit={createDonor} className="form-stack">
            <label>
              Donor name
              <input
                required
                value={donorName}
                onChange={e => setDonorName(e.target.value)}
              />
            </label>

            <label>
              Donor type
              <select
                value={donorType}
                onChange={e => setDonorType(e.target.value)}
              >
                <option>Individual</option>
                <option>Business</option>
                <option>NGO</option>
                <option>Government</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Phone
              <input
                value={donorPhone}
                onChange={e => setDonorPhone(e.target.value)}
              />
            </label>

            <label>
              Email
              <input
                type="email"
                value={donorEmail}
                onChange={e => setDonorEmail(e.target.value)}
              />
            </label>

            <label>
              Location
              <input
                value={donorLocation}
                onChange={e => setDonorLocation(e.target.value)}
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save donor'}
            </button>
          </form>
        </Modal>
      )}

      {showResource && (
        <Modal
          title="Register resource"
          close={() => setShowResource(false)}
        >
          <form onSubmit={createResource} className="form-stack">
            <label>
              Resource title
              <input
                required
                value={resTitle}
                onChange={e => setResTitle(e.target.value)}
              />
            </label>

            <label>
              Category
              <select
                value={resType}
                onChange={e => setResType(e.target.value)}
              >
                <option value="essential_resources">Essential resources</option>
                <option value="food">Food</option>
                <option value="clothing">Clothing</option>
                <option value="education">Education</option>
                <option value="health">Health</option>
              </select>
            </label>

            <label>
              Quantity
              <input
                type="number"
                min="1"
                required
                value={resQty}
                onChange={e => setResQty(e.target.value)}
              />
            </label>

            <label>
              Donor
              <select
                value={resDonorId}
                onChange={e => setResDonorId(e.target.value)}
              >
                <option value="">No donor / Unknown</option>
                {donors.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </label>

            <label>
              Location
              <input
                required
                value={resLocation}
                onChange={e => setResLocation(e.target.value)}
              />
            </label>

            <label>
              Description
              <textarea
                rows="3"
                value={resDesc}
                onChange={e => setResDesc(e.target.value)}
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save resource'}
            </button>
          </form>
        </Modal>
      )}

      {showAllocation && (
        <Modal
          title="New resource allocation"
          close={() => setShowAllocation(false)}
        >
          <form onSubmit={createAllocation} className="form-stack">
            <label>
              Select need
              <select
                required
                value={allocNeedId}
                onChange={e => setAllocNeedId(e.target.value)}
              >
                <option value="">Select a need</option>
                {needs.map(n => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Select resource
              <select
                required
                value={allocResourceId}
                onChange={e => setAllocResourceId(e.target.value)}
              >
                <option value="">Select a resource</option>
                {resources
                  .filter(r => r.availability_status === 'available')
                  .map(r => (
                    <option key={r.id} value={r.id}>
                      {r.title} — {r.quantity_label || 'Quantity unspecified'}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Allocation quantity
              <input
                type="number"
                min="1"
                step="1"
                required
                value={allocQty}
                onChange={e => setAllocQty(e.target.value)}
              />
            </label>

            <label>
              Allocation notes
              <textarea
                rows="3"
                value={allocNotes}
                onChange={e => setAllocNotes(e.target.value)}
                placeholder="e.g. Stationery packs for 50 learners"
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save allocation'}
            </button>
          </form>
        </Modal>
      )}

      {showEvidence && (
        <Modal
          title="Add evidence"
          close={() => setShowEvidence(false)}
        >
          <form onSubmit={createEvidence} className="form-stack">
            <label>
              Related assignment (optional)
              <select
                value={evAssignmentId}
                onChange={e => setEvAssignmentId(e.target.value)}
              >
                <option value="">No assignment linked</option>
                {assignments.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.title || 'Untitled assignment'}
                    {' — '}
                    {statusLabel(item.status)}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Evidence title
              <input
                required
                value={evTitle}
                onChange={e => setEvTitle(e.target.value)}
                placeholder="e.g. School stationery delivered"
              />
            </label>

            <label>
              What happened?
              <textarea
                rows="3"
                value={evDesc}
                onChange={e => setEvDesc(e.target.value)}
                placeholder="Describe the delivery or outcome"
              />
            </label>

            <label>
              Outcome
              <select
                value={evOutcome}
                onChange={e => setEvOutcome(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="delivered">Delivered</option>
              </select>
            </label>

            <p className="safety">
              Submitted evidence will remain pending verification until reviewed.
              Do not include beneficiary identity numbers or sensitive personal information.
            </p>

            <button className="primary" disabled={busy}>
              {busy ? 'Saving...' : 'Submit evidence'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <HeartHandshake size={22} />
      </div>
      <div>
        <b>HUMANITY OS</b>
        <span>IMPACTLINK ONE</span>
      </div>
    </div>
  );
}

function Notice({ message, type = 'info' }) {
  if (!message) return null;

  return (
    <div className={`notice ${type}`}>
      {type === 'error' && <AlertCircle size={17} />}
      {message}
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <div>{icon}</div>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function Modal({ title, close, children }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section className="modal">
        <div className="panel-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="close"
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function SetupScreen() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <Brand />
        <h1>Connect your Supabase project.</h1>
        <p className="muted">
          Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
          in your deployment environment.
        </p>
        <div className="notice">
          Use your Supabase Project URL and publishable or anon key.
          Never expose your service_role key.
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
