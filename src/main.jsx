import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  BadgeCheck,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck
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

  const [organisation, setOrganisation] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('ngo');
  const [country, setCountry] = useState('South Africa');

  const [needs, setNeeds] = useState([]);
  const [resources, setResources] = useState([]);

  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [mission, setMission] = useState('essential_resources');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');

  // Authentication session
  useEffect(() => {
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      setSession(data.session);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load organisation workspace
  useEffect(() => {
    if (session?.user) {
      loadWorkspace();
    } else {
      setOrganisation(null);
      setNeeds([]);
      setResources([]);
    }
  }, [session?.user?.id]);

  async function loadWorkspace() {
    if (!supabase || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      // Find the signed-in user's organisation membership
      const { data: memberships, error: memberError } =
        await supabase
          .from('organisation_members')
          .select('organisation_id, role')
          .eq('user_id', session.user.id);

      if (memberError) throw memberError;

      const organisationIds =
        (memberships || []).map(item => item.organisation_id);

      if (organisationIds.length === 0) {
        setOrganisation(null);
        setNeeds([]);
        setResources([]);
        return;
      }

      // IMPORTANT: Only select columns that exist in your database
      const { data: orgs, error: orgError } =
        await supabase
          .from('organisations')
          .select(
            'id, name, organisation_type, country, created_at'
          )
          .in('id', organisationIds)
          .order('created_at', { ascending: true });

      if (orgError) throw orgError;

      const org = orgs?.[0] || null;

      setOrganisation(org);

      if (!org) {
        setNeeds([]);
        setResources([]);
        return;
      }

      const [
        { data: needRows, error: needError },
        { data: resourceRows, error: resourceError }
      ] = await Promise.all([
        supabase
          .from('needs')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false }),

        supabase
          .from('resources')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false })
      ]);

      if (needError) throw needError;
      if (resourceError) throw resourceError;

      setNeeds(needRows || []);
      setResources(resourceRows || []);

    } catch (error) {
      setMessage(
        error.message || 'Could not load your organisation workspace.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Sign up and sign in
  async function authenticate(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName
            },
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            'Account created. Check your email to confirm your address, then sign in.'
          );
        } else {
          setMessage('Account created successfully.');
        }

      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }

    } catch (error) {
      setMessage(error.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  // Create organisation through secure Supabase RPC
  async function createOrganisation(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc(
        'create_organisation_with_owner',
        {
          p_name: orgName.trim(),
          p_type: orgType,
          // The SQL function still names this parameter p_region.
          // Its value is saved into the database's country column.
          p_region: country.trim()
        }
      );

      if (error) throw error;

      setOrgName('');
      setMessage('Organisation created successfully.');

      await loadWorkspace();

    } catch (error) {
      setMessage(
        error.message || 'Could not create your organisation.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Register a need
  async function createNeed(event) {
    event.preventDefault();

    if (!supabase || !organisation || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const reference =
        `IL-${Date.now().toString().slice(-8)}`;

      const { error } = await supabase
        .from('needs')
        .insert({
          reference_code: reference,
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

      setMessage('Need registered successfully.');

    } catch (error) {
      setMessage(error.message || 'Could not save the need.');
    } finally {
      setBusy(false);
    }
  }

  // Dashboard calculations
  const filteredNeeds = useMemo(
    () =>
      filter === 'all'
        ? needs
        : needs.filter(item => item.mission === filter),
    [needs, filter]
  );

  const verified = needs.filter(
    item => item.status === 'verified'
  ).length;

  const active = needs.filter(
    item =>
      !['verified', 'closed', 'cancelled'].includes(item.status)
  ).length;

  async function signOut() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
  }

  // Supabase setup screen
  if (!isSupabaseConfigured || !supabase) {
    return <SetupScreen />;
  }

  // Authentication screen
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

          <p className="muted">
            Sign in to access the HUMANITY OS coordination workspace.
          </p>

          <form onSubmit={authenticate} className="form-stack">
            {authMode === 'signup' && (
              <label>
                Your name
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength="8"
                autoComplete={
                  authMode === 'signin'
                    ? 'current-password'
                    : 'new-password'
                }
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy
                ? 'Please wait…'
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

          <Notice message={message} />

          <p className="safety">
            Your account is protected by Supabase authentication
            and database access policies.
          </p>
        </div>
      </div>
    );
  }

  // Main workspace
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />

        <div className="nav-caption">WORKSPACE</div>

        <div className="nav-current">
          <Activity size={17} /> Overview
        </div>

        <div className="nav-current">
          <ClipboardList size={17} /> Needs & requests
        </div>

        <div className="nav-current">
          <Package size={17} /> Resources
        </div>

        <div className="nav-current">
          <FileCheck2 size={17} /> Evidence & outcomes
        </div>

        <div className="sidebar-bottom">
          <div className="safe-card">
            <ShieldCheck size={18} />
            <b>Responsible impact</b>
            <p>
              Use demonstration data until privacy and security
              reviews are complete.
            </p>
          </div>

          <button className="logout" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span>
            Workspace / <b>Overview</b>
          </span>

          <span className="live-pill">
            SUPABASE CONNECTED
          </span>
        </header>

        <div className="page">
          <div className="welcome">
            <div>
              <p className="eyebrow">
                GLOBAL IMPACT COORDINATION
              </p>

              <h1>Make action count.</h1>

              <p className="muted">
                Connect real needs with resources, coordinated
                action and accountable outcomes.
              </p>
            </div>

            {organisation && (
              <button
                className="primary"
                onClick={() => setShowCreate(true)}
              >
                <Plus size={17} /> Register a need
              </button>
            )}
          </div>

          <Notice message={message} />

          {!organisation ? (
            <section className="panel setup-panel">
              <h2>Create your organisation workspace</h2>

              <p className="muted">
                Your first organisation will be created with
                you as its owner.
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
                    placeholder="e.g. HUMANITY OS Pilot"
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
                    <option value="community_group">
                      Community group
                    </option>
                    <option value="service_provider">
                      Service provider
                    </option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Country
                  <input
                    required
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                    placeholder="e.g. South Africa"
                  />
                </label>

                <button className="primary" disabled={busy}>
                  {busy ? 'Creating…' : 'Create organisation'}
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
                  value={
                    resources.filter(
                      item =>
                        item.availability_status === 'available'
                    ).length
                  }
                />

                <Stat
                  icon={<BadgeCheck />}
                  label="Verified outcomes"
                  value={verified}
                />
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Needs & requests</h2>
                    <p className="muted">
                      Records saved in your Supabase database.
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

                {busy && <p className="muted">Loading…</p>}

                {!busy && filteredNeeds.length === 0 && (
                  <div className="empty">
                    No needs yet. Register your first
                    coordination request.
                  </div>
                )}

                <div className="need-list">
                  {filteredNeeds.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {item.reference_code}
                          {' · '}
                          {statusLabel(item.mission)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                          {' · Priority: '}
                          {statusLabel(item.priority)}
                        </small>
                      </div>

                      <span className={`status ${item.status || ''}`}>
                        {statusLabel(item.status)}
                      </span>
                    </article>
                  ))}
                </div>
              </section>

              <section className="panel resource-panel">
                <div className="panel-head">
                  <div>
                    <h2>Resources</h2>
                    <p className="muted">
                      Your organisation's resource records.
                    </p>
                  </div>

                  <span>{resources.length} records</span>
                </div>

                {resources.length === 0 ? (
                  <p className="empty">
                    No resources registered yet. Resource
                    registration is the next module.
                  </p>
                ) : (
                  resources.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {statusLabel(item.resource_type)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                        </small>
                      </div>

                      <span className="status">
                        {statusLabel(item.availability_status)}
                      </span>
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          <footer>
            HUMANITY OS · IMPACTLINK ONE
            <span>Version 0.2 · Controlled pilot foundation</span>
          </footer>
        </div>
      </main>

      {showCreate && (
        <div className="modal-backdrop">
          <section className="modal">
            <div className="panel-head">
              <h2>Register a need</h2>

              <button
                className="close"
                onClick={() => setShowCreate(false)}
              >
                ×
              </button>
            </div>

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
                  {missions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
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
                  placeholder="City / region only"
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
                Do not enter beneficiary names, identity numbers,
                medical details or exact shelter locations.
              </p>

              <button className="primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save need'}
              </button>
            </form>
          </section>
        </div>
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

function Notice({ message }) {
  return message
    ? <div className="notice">{message}</div>
    : null;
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

function SetupScreen() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <Brand />

        <h1>Connect your Supabase project.</h1>

        <p className="muted">
          Configure VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY in your deployment environment.
        </p>

        <div className="notice">
          Use your Supabase Project URL and anon/publishable key.
          Never use or publish the service_role key.
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  BadgeCheck,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck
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

  const [organisation, setOrganisation] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('ngo');
  const [country, setCountry] = useState('South Africa');

  const [needs, setNeeds] = useState([]);
  const [resources, setResources] = useState([]);

  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [mission, setMission] = useState('essential_resources');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');

  // Authentication session
  useEffect(() => {
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      setSession(data.session);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load organisation workspace
  useEffect(() => {
    if (session?.user) {
      loadWorkspace();
    } else {
      setOrganisation(null);
      setNeeds([]);
      setResources([]);
    }
  }, [session?.user?.id]);

  async function loadWorkspace() {
    if (!supabase || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      // Find the signed-in user's organisation membership
      const { data: memberships, error: memberError } =
        await supabase
          .from('organisation_members')
          .select('organisation_id, role')
          .eq('user_id', session.user.id);

      if (memberError) throw memberError;

      const organisationIds =
        (memberships || []).map(item => item.organisation_id);

      if (organisationIds.length === 0) {
        setOrganisation(null);
        setNeeds([]);
        setResources([]);
        return;
      }

      // IMPORTANT: Only select columns that exist in your database
      const { data: orgs, error: orgError } =
        await supabase
          .from('organisations')
          .select(
            'id, name, organisation_type, country, created_at'
          )
          .in('id', organisationIds)
          .order('created_at', { ascending: true });

      if (orgError) throw orgError;

      const org = orgs?.[0] || null;

      setOrganisation(org);

      if (!org) {
        setNeeds([]);
        setResources([]);
        return;
      }

      const [
        { data: needRows, error: needError },
        { data: resourceRows, error: resourceError }
      ] = await Promise.all([
        supabase
          .from('needs')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false }),

        supabase
          .from('resources')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false })
      ]);

      if (needError) throw needError;
      if (resourceError) throw resourceError;

      setNeeds(needRows || []);
      setResources(resourceRows || []);

    } catch (error) {
      setMessage(
        error.message || 'Could not load your organisation workspace.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Sign up and sign in
  async function authenticate(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName
            },
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            'Account created. Check your email to confirm your address, then sign in.'
          );
        } else {
          setMessage('Account created successfully.');
        }

      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }

    } catch (error) {
      setMessage(error.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  // Create organisation through secure Supabase RPC
  async function createOrganisation(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc(
        'create_organisation_with_owner',
        {
          p_name: orgName.trim(),
          p_type: orgType,
          // The SQL function still names this parameter p_region.
          // Its value is saved into the database's country column.
          p_region: country.trim()
        }
      );

      if (error) throw error;

      setOrgName('');
      setMessage('Organisation created successfully.');

      await loadWorkspace();

    } catch (error) {
      setMessage(
        error.message || 'Could not create your organisation.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Register a need
  async function createNeed(event) {
    event.preventDefault();

    if (!supabase || !organisation || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const reference =
        `IL-${Date.now().toString().slice(-8)}`;

      const { error } = await supabase
        .from('needs')
        .insert({
          reference_code: reference,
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

      setMessage('Need registered successfully.');

    } catch (error) {
      setMessage(error.message || 'Could not save the need.');
    } finally {
      setBusy(false);
    }
  }

  // Dashboard calculations
  const filteredNeeds = useMemo(
    () =>
      filter === 'all'
        ? needs
        : needs.filter(item => item.mission === filter),
    [needs, filter]
  );

  const verified = needs.filter(
    item => item.status === 'verified'
  ).length;

  const active = needs.filter(
    item =>
      !['verified', 'closed', 'cancelled'].includes(item.status)
  ).length;

  async function signOut() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
  }

  // Supabase setup screen
  if (!isSupabaseConfigured || !supabase) {
    return <SetupScreen />;
  }

  // Authentication screen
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

          <p className="muted">
            Sign in to access the HUMANITY OS coordination workspace.
          </p>

          <form onSubmit={authenticate} className="form-stack">
            {authMode === 'signup' && (
              <label>
                Your name
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength="8"
                autoComplete={
                  authMode === 'signin'
                    ? 'current-password'
                    : 'new-password'
                }
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy
                ? 'Please wait…'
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

          <Notice message={message} />

          <p className="safety">
            Your account is protected by Supabase authentication
            and database access policies.
          </p>
        </div>
      </div>
    );
  }

  // Main workspace
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />

        <div className="nav-caption">WORKSPACE</div>

        <div className="nav-current">
          <Activity size={17} /> Overview
        </div>

        <div className="nav-current">
          <ClipboardList size={17} /> Needs & requests
        </div>

        <div className="nav-current">
          <Package size={17} /> Resources
        </div>

        <div className="nav-current">
          <FileCheck2 size={17} /> Evidence & outcomes
        </div>

        <div className="sidebar-bottom">
          <div className="safe-card">
            <ShieldCheck size={18} />
            <b>Responsible impact</b>
            <p>
              Use demonstration data until privacy and security
              reviews are complete.
            </p>
          </div>

          <button className="logout" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span>
            Workspace / <b>Overview</b>
          </span>

          <span className="live-pill">
            SUPABASE CONNECTED
          </span>
        </header>

        <div className="page">
          <div className="welcome">
            <div>
              <p className="eyebrow">
                GLOBAL IMPACT COORDINATION
              </p>

              <h1>Make action count.</h1>

              <p className="muted">
                Connect real needs with resources, coordinated
                action and accountable outcomes.
              </p>
            </div>

            {organisation && (
              <button
                className="primary"
                onClick={() => setShowCreate(true)}
              >
                <Plus size={17} /> Register a need
              </button>
            )}
          </div>

          <Notice message={message} />

          {!organisation ? (
            <section className="panel setup-panel">
              <h2>Create your organisation workspace</h2>

              <p className="muted">
                Your first organisation will be created with
                you as its owner.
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
                    placeholder="e.g. HUMANITY OS Pilot"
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
                    <option value="community_group">
                      Community group
                    </option>
                    <option value="service_provider">
                      Service provider
                    </option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Country
                  <input
                    required
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                    placeholder="e.g. South Africa"
                  />
                </label>

                <button className="primary" disabled={busy}>
                  {busy ? 'Creating…' : 'Create organisation'}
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
                  value={
                    resources.filter(
                      item =>
                        item.availability_status === 'available'
                    ).length
                  }
                />

                <Stat
                  icon={<BadgeCheck />}
                  label="Verified outcomes"
                  value={verified}
                />
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Needs & requests</h2>
                    <p className="muted">
                      Records saved in your Supabase database.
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

                {busy && <p className="muted">Loading…</p>}

                {!busy && filteredNeeds.length === 0 && (
                  <div className="empty">
                    No needs yet. Register your first
                    coordination request.
                  </div>
                )}

                <div className="need-list">
                  {filteredNeeds.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {item.reference_code}
                          {' · '}
                          {statusLabel(item.mission)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                          {' · Priority: '}
                          {statusLabel(item.priority)}
                        </small>
                      </div>

                      <span className={`status ${item.status || ''}`}>
                        {statusLabel(item.status)}
                      </span>
                    </article>
                  ))}
                </div>
              </section>

              <section className="panel resource-panel">
                <div className="panel-head">
                  <div>
                    <h2>Resources</h2>
                    <p className="muted">
                      Your organisation's resource records.
                    </p>
                  </div>

                  <span>{resources.length} records</span>
                </div>

                {resources.length === 0 ? (
                  <p className="empty">
                    No resources registered yet. Resource
                    registration is the next module.
                  </p>
                ) : (
                  resources.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {statusLabel(item.resource_type)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                        </small>
                      </div>

                      <span className="status">
                        {statusLabel(item.availability_status)}
                      </span>
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          <footer>
            HUMANITY OS · IMPACTLINK ONE
            <span>Version 0.2 · Controlled pilot foundation</span>
          </footer>
        </div>
      </main>

      {showCreate && (
        <div className="modal-backdrop">
          <section className="modal">
            <div className="panel-head">
              <h2>Register a need</h2>

              <button
                className="close"
                onClick={() => setShowCreate(false)}
              >
                ×
              </button>
            </div>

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
                  {missions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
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
                  placeholder="City / region only"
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
                Do not enter beneficiary names, identity numbers,
                medical details or exact shelter locations.
              </p>

              <button className="primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save need'}
              </button>
            </form>
          </section>
        </div>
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

function Notice({ message }) {
  return message
    ? <div className="notice">{message}</div>
    : null;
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

function SetupScreen() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <Brand />

        <h1>Connect your Supabase project.</h1>

        <p className="muted">
          Configure VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY in your deployment environment.
        </p>

        <div className="notice">
          Use your Supabase Project URL and anon/publishable key.
          Never use or publish the service_role key.
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  BadgeCheck,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck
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

  const [organisation, setOrganisation] = useState(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('ngo');
  const [country, setCountry] = useState('South Africa');

  const [needs, setNeeds] = useState([]);
  const [resources, setResources] = useState([]);

  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [mission, setMission] = useState('essential_resources');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');

  // Authentication session
  useEffect(() => {
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        setMessage(error.message);
        return;
      }

      setSession(data.session);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
      });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load organisation workspace
  useEffect(() => {
    if (session?.user) {
      loadWorkspace();
    } else {
      setOrganisation(null);
      setNeeds([]);
      setResources([]);
    }
  }, [session?.user?.id]);

  async function loadWorkspace() {
    if (!supabase || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      // Find the signed-in user's organisation membership
      const { data: memberships, error: memberError } =
        await supabase
          .from('organisation_members')
          .select('organisation_id, role')
          .eq('user_id', session.user.id);

      if (memberError) throw memberError;

      const organisationIds =
        (memberships || []).map(item => item.organisation_id);

      if (organisationIds.length === 0) {
        setOrganisation(null);
        setNeeds([]);
        setResources([]);
        return;
      }

      // IMPORTANT: Only select columns that exist in your database
      const { data: orgs, error: orgError } =
        await supabase
          .from('organisations')
          .select(
            'id, name, organisation_type, country, created_at'
          )
          .in('id', organisationIds)
          .order('created_at', { ascending: true });

      if (orgError) throw orgError;

      const org = orgs?.[0] || null;

      setOrganisation(org);

      if (!org) {
        setNeeds([]);
        setResources([]);
        return;
      }

      const [
        { data: needRows, error: needError },
        { data: resourceRows, error: resourceError }
      ] = await Promise.all([
        supabase
          .from('needs')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false }),

        supabase
          .from('resources')
          .select('*')
          .eq('organisation_id', org.id)
          .order('created_at', { ascending: false })
      ]);

      if (needError) throw needError;
      if (resourceError) throw resourceError;

      setNeeds(needRows || []);
      setResources(resourceRows || []);

    } catch (error) {
      setMessage(
        error.message || 'Could not load your organisation workspace.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Sign up and sign in
  async function authenticate(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName
            },
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            'Account created. Check your email to confirm your address, then sign in.'
          );
        } else {
          setMessage('Account created successfully.');
        }

      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }

    } catch (error) {
      setMessage(error.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  // Create organisation through secure Supabase RPC
  async function createOrganisation(event) {
    event.preventDefault();

    if (!supabase) return;

    setBusy(true);
    setMessage('');

    try {
      const { error } = await supabase.rpc(
        'create_organisation_with_owner',
        {
          p_name: orgName.trim(),
          p_type: orgType,
          // The SQL function still names this parameter p_region.
          // Its value is saved into the database's country column.
          p_region: country.trim()
        }
      );

      if (error) throw error;

      setOrgName('');
      setMessage('Organisation created successfully.');

      await loadWorkspace();

    } catch (error) {
      setMessage(
        error.message || 'Could not create your organisation.'
      );
    } finally {
      setBusy(false);
    }
  }

  // Register a need
  async function createNeed(event) {
    event.preventDefault();

    if (!supabase || !organisation || !session?.user) return;

    setBusy(true);
    setMessage('');

    try {
      const reference =
        `IL-${Date.now().toString().slice(-8)}`;

      const { error } = await supabase
        .from('needs')
        .insert({
          reference_code: reference,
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

      setMessage('Need registered successfully.');

    } catch (error) {
      setMessage(error.message || 'Could not save the need.');
    } finally {
      setBusy(false);
    }
  }

  // Dashboard calculations
  const filteredNeeds = useMemo(
    () =>
      filter === 'all'
        ? needs
        : needs.filter(item => item.mission === filter),
    [needs, filter]
  );

  const verified = needs.filter(
    item => item.status === 'verified'
  ).length;

  const active = needs.filter(
    item =>
      !['verified', 'closed', 'cancelled'].includes(item.status)
  ).length;

  async function signOut() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
  }

  // Supabase setup screen
  if (!isSupabaseConfigured || !supabase) {
    return <SetupScreen />;
  }

  // Authentication screen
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

          <p className="muted">
            Sign in to access the HUMANITY OS coordination workspace.
          </p>

          <form onSubmit={authenticate} className="form-stack">
            {authMode === 'signup' && (
              <label>
                Your name
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength="8"
                autoComplete={
                  authMode === 'signin'
                    ? 'current-password'
                    : 'new-password'
                }
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy
                ? 'Please wait…'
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

          <Notice message={message} />

          <p className="safety">
            Your account is protected by Supabase authentication
            and database access policies.
          </p>
        </div>
      </div>
    );
  }

  // Main workspace
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />

        <div className="nav-caption">WORKSPACE</div>

        <div className="nav-current">
          <Activity size={17} /> Overview
        </div>

        <div className="nav-current">
          <ClipboardList size={17} /> Needs & requests
        </div>

        <div className="nav-current">
          <Package size={17} /> Resources
        </div>

        <div className="nav-current">
          <FileCheck2 size={17} /> Evidence & outcomes
        </div>

        <div className="sidebar-bottom">
          <div className="safe-card">
            <ShieldCheck size={18} />
            <b>Responsible impact</b>
            <p>
              Use demonstration data until privacy and security
              reviews are complete.
            </p>
          </div>

          <button className="logout" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span>
            Workspace / <b>Overview</b>
          </span>

          <span className="live-pill">
            SUPABASE CONNECTED
          </span>
        </header>

        <div className="page">
          <div className="welcome">
            <div>
              <p className="eyebrow">
                GLOBAL IMPACT COORDINATION
              </p>

              <h1>Make action count.</h1>

              <p className="muted">
                Connect real needs with resources, coordinated
                action and accountable outcomes.
              </p>
            </div>

            {organisation && (
              <button
                className="primary"
                onClick={() => setShowCreate(true)}
              >
                <Plus size={17} /> Register a need
              </button>
            )}
          </div>

          <Notice message={message} />

          {!organisation ? (
            <section className="panel setup-panel">
              <h2>Create your organisation workspace</h2>

              <p className="muted">
                Your first organisation will be created with
                you as its owner.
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
                    placeholder="e.g. HUMANITY OS Pilot"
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
                    <option value="community_group">
                      Community group
                    </option>
                    <option value="service_provider">
                      Service provider
                    </option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Country
                  <input
                    required
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                    placeholder="e.g. South Africa"
                  />
                </label>

                <button className="primary" disabled={busy}>
                  {busy ? 'Creating…' : 'Create organisation'}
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
                  value={
                    resources.filter(
                      item =>
                        item.availability_status === 'available'
                    ).length
                  }
                />

                <Stat
                  icon={<BadgeCheck />}
                  label="Verified outcomes"
                  value={verified}
                />
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Needs & requests</h2>
                    <p className="muted">
                      Records saved in your Supabase database.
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

                {busy && <p className="muted">Loading…</p>}

                {!busy && filteredNeeds.length === 0 && (
                  <div className="empty">
                    No needs yet. Register your first
                    coordination request.
                  </div>
                )}

                <div className="need-list">
                  {filteredNeeds.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {item.reference_code}
                          {' · '}
                          {statusLabel(item.mission)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                          {' · Priority: '}
                          {statusLabel(item.priority)}
                        </small>
                      </div>

                      <span className={`status ${item.status || ''}`}>
                        {statusLabel(item.status)}
                      </span>
                    </article>
                  ))}
                </div>
              </section>

              <section className="panel resource-panel">
                <div className="panel-head">
                  <div>
                    <h2>Resources</h2>
                    <p className="muted">
                      Your organisation's resource records.
                    </p>
                  </div>

                  <span>{resources.length} records</span>
                </div>

                {resources.length === 0 ? (
                  <p className="empty">
                    No resources registered yet. Resource
                    registration is the next module.
                  </p>
                ) : (
                  resources.map(item => (
                    <article className="need" key={item.id}>
                      <div>
                        <b>{item.title}</b>

                        <span>
                          {statusLabel(item.resource_type)}
                          {' · '}
                          {item.general_location}
                        </span>

                        <small>
                          {item.quantity_label ||
                            'Quantity not specified'}
                        </small>
                      </div>

                      <span className="status">
                        {statusLabel(item.availability_status)}
                      </span>
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          <footer>
            HUMANITY OS · IMPACTLINK ONE
            <span>Version 0.2 · Controlled pilot foundation</span>
          </footer>
        </div>
      </main>

      {showCreate && (
        <div className="modal-backdrop">
          <section className="modal">
            <div className="panel-head">
              <h2>Register a need</h2>

              <button
                className="close"
                onClick={() => setShowCreate(false)}
              >
                ×
              </button>
            </div>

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
                  {missions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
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
                  placeholder="City / region only"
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
                Do not enter beneficiary names, identity numbers,
                medical details or exact shelter locations.
              </p>

              <button className="primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save need'}
              </button>
            </form>
          </section>
        </div>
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

function Notice({ message }) {
  return message
    ? <div className="notice">{message}</div>
    : null;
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

function SetupScreen() {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <Brand />

        <h1>Connect your Supabase project.</h1>

        <p className="muted">
          Configure VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY in your deployment environment.
        </p>

        <div className="notice">
          Use your Supabase Project URL and anon/publishable key.
          Never use or publish the service_role key.
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
