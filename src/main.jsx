import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BadgeCheck, ClipboardList, FileCheck2, HeartHandshake, LogOut, Package, Plus, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { isSupabaseConfigured, supabase } from './supabase.js';
import './styles.css';

const missions = [['essential_resources','Essential resources'],['employment','Employment'],['disaster_response','Disaster response']];
const statusLabel = value => (value || 'Not specified').replaceAll('_',' ').replace(/\b\w/g, c => c.toUpperCase());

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
  const [donors, setDonors] = useState([]);
  const [evidenceList, setEvidenceList] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showDonor, setShowDonor] = useState(false);
  const [showResource, setShowResource] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);
  const [title, setTitle] = useState('');
  const [mission, setMission] = useState('essential_resources');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [priority, setPriority] = useState('medium');
  const [filter, setFilter] = useState('all');
  // Donor form
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorType, setDonorType] = useState('Individual');
  const [donorLocation, setDonorLocation] = useState('Orange Farm, Gauteng');
  // Resource form
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('essential_resources');
  const [resQty, setResQty] = useState('50');
  const [resLocation, setResLocation] = useState('Orange Farm, Gauteng');
  const [resDonorId, setResDonorId] = useState('');
  const [resDesc, setResDesc] = useState('');
  // Evidence form
  const [evNeedId, setEvNeedId] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evOutcome, setEvOutcome] = useState('delivered');

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) { setMessage(error.message); return; }
      setSession(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (session?.user) loadWorkspace();
    else { setOrganisation(null); setNeeds([]); setResources([]); setDonors([]); setEvidenceList([]); }
  }, [session?.user?.id]);

  async function loadWorkspace() {
    if (!supabase || !session?.user) return;
    setBusy(true); setMessage('');
    try {
      const { data: memberships, error: memberError } = await supabase.from('organisation_members').select('organisation_id, role').eq('user_id', session.user.id);
      if (memberError) throw memberError;
      const organisationIds = (memberships || []).map(i => i.organisation_id);
      if (!organisationIds.length) { setOrganisation(null); setNeeds([]); setResources([]); setDonors([]); setEvidenceList([]); return; }
      const { data: orgs, error: orgError } = await supabase.from('organisations').select('id, name, organisation_type, country, created_at').in('id', organisationIds).order('created_at', { ascending: true });
      if (orgError) throw orgError;
      const org = orgs?.[0] || null; setOrganisation(org);
      if (!org) { setNeeds([]); setResources([]); setDonors([]); setEvidenceList([]); return; }
      const [{ data: needRows, error: needError }, { data: resourceRows, error: resourceError }, { data: donorRows }, { data: evidenceRows }] = await Promise.all([
        supabase.from('needs').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false }),
        supabase.from('resources').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false }),
        supabase.from('donors').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false }),
        supabase.from('evidence').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false })
      ]);
      if (needError) throw needError;
      if (resourceError) throw resourceError;
      setNeeds(needRows || []); setResources(resourceRows || []); setDonors(donorRows || []); setEvidenceList(evidenceRows || []);
    } catch (e) { setMessage(e.message || 'Could not load workspace.'); } finally { setBusy(false); }
  }

  async function authenticate(e) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setMessage(data.session ? 'Account created successfully.' : 'Account created. Check email to confirm, then sign in.');
      } else { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; }
    } catch (e) { setMessage(e.message || 'Authentication failed.'); } finally { setBusy(false); }
  }

  async function createOrganisation(e) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.rpc('create_organisation_with_owner', { p_name: orgName.trim(), p_type: orgType, p_region: country.trim() });
      if (error) throw error;
      setOrgName(''); setMessage('Organisation created.'); await loadWorkspace();
    } catch (e) { setMessage(e.message || 'Could not create organisation.'); } finally { setBusy(false); }
  }

  async function createNeed(e) {
    e.preventDefault(); if (!supabase || !organisation || !session?.user) return;
    setBusy(true); setMessage('');
    try {
      const reference = `IL-${Date.now().toString().slice(-8)}`;
      const { error } = await supabase.from('needs').insert({ reference_code: reference, organisation_id: organisation.id, mission, title: title.trim(), description: description.trim(), general_location: location.trim(), quantity_label: quantity.trim() || null, priority, created_by: session.user.id });
      if (error) throw error;
      setTitle(''); setDescription(''); setLocation(''); setQuantity(''); setPriority('medium'); setShowCreate(false);
      await loadWorkspace(); setMessage('Need registered successfully.');
    } catch (e) { setMessage(e.message || 'Could not save need.'); } finally { setBusy(false); }
  }

  async function createDonor(e) {
    e.preventDefault(); if (!supabase || !organisation) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.from('donors').insert({ organisation_id: organisation.id, name: donorName.trim(), donor_type: donorType, phone: donorPhone.trim() || null, email: donorEmail.trim() || null, location: donorLocation.trim() || null });
      if (error) throw error;
      setDonorName(''); setDonorPhone(''); setDonorEmail(''); setDonorLocation('Orange Farm, Gauteng'); setShowDonor(false);
      await loadWorkspace(); setMessage('Donor registered successfully.');
    } catch (e) { setMessage('Donor save failed: ' + (e.message || '') + ' — Make sure the donors table exists in Supabase.'); } finally { setBusy(false); }
  }

  async function createResource(e) {
    e.preventDefault(); if (!supabase || !organisation) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.from('resources').insert({ organisation_id: organisation.id, title: resTitle.trim(), resource_type: resType, description: resDesc.trim() || (resQty + ' packs'), general_location: resLocation.trim(), quantity_label: resQty + ' packs', availability_status: 'available', donor_id: resDonorId || null, created_by: session.user?.id });
      if (error) throw error;
      setResTitle(''); setResQty('50'); setResDesc(''); setResDonorId(''); setShowResource(false);
      await loadWorkspace(); setMessage('Resource registered successfully.');
    } catch (e) { setMessage(e.message || 'Could not save resource.'); } finally { setBusy(false); }
  }

  async function createEvidence(e) {
    e.preventDefault(); if (!supabase || !organisation) return;
    setBusy(true); setMessage('');
    try {
      if (!evNeedId || !evTitle.trim()) throw new Error('Pick a Need and add a Title.');
      const { error } = await supabase.from('evidence').insert({ organisation_id: organisation.id, need_id: evNeedId, title: evTitle.trim(), description: evDesc.trim() || null, evidence_type: 'delivery_note', outcome_status: evOutcome, verification_status: evOutcome === 'verified' ? 'verified' : 'pending' });
      if (error) throw error;
      setEvNeedId(''); setEvTitle(''); setEvDesc(''); setEvOutcome('delivered'); setShowEvidence(false);
      await loadWorkspace(); setMessage('Evidence saved successfully.');
    } catch (e) { setMessage(e.message || 'Could not save evidence.'); } finally { setBusy(false); }
  }

  async function matchResource(resourceId, needId) {
    if (!supabase || !organisation) return;
    try {
      const { error } = await supabase.from('resource_matches').insert({ organisation_id: organisation.id, need_id: needId, resource_id: resourceId, status: 'matched' });
      if (error) throw error;
      await supabase.from('resources').update({ availability_status: 'allocated' }).eq('id', resourceId);
      await loadWorkspace(); setMessage('Resource matched to need!');
    } catch (e) { setMessage('Match failed: ' + e.message + ' — Make sure resource_matches table exists.'); }
  }

  async function signOut() { if (!supabase) return; const { error } = await supabase.auth.signOut(); if (error) setMessage(error.message); }

  const filteredNeeds = useMemo(() => filter === 'all' ? needs : needs.filter(i => i.mission === filter), [needs, filter]);
  const verified = needs.filter(i => i.status === 'verified').length;
  const active = needs.filter(i => !['verified','closed','cancelled'].includes(i.status)).length;

  if (!isSupabaseConfigured || !supabase) return <SetupScreen />;
  if (!session) {
    return (
      <div className="auth-shell"><div className="auth-card"><Brand />
        <p className="eyebrow">SECURE WORKSPACE ACCESS</p>
        <h1>{authMode === 'signin' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p className="muted">Sign in to access the HUMANITY OS coordination workspace.</p>
        <form onSubmit={authenticate} className="form-stack">
          {authMode === 'signup' && (<label>Your name<input value={displayName} onChange={e => setDisplayName(e.target.value)} required autoComplete="name" /></label>)}
          <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength="8" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} /></label>
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'}</button>
        </form>
        <button className="link-button" onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setMessage(''); }}>{authMode === 'signin' ? 'New here? Create an account' : 'Already registered? Sign in'}</button>
        <Notice message={message} /><p className="safety">Your account is protected by Supabase authentication and database access policies.</p>
      </div></div>
    );
  }

  return (
    <div className="shell">
      <aside className="sidebar"><Brand />
        <div className="nav-caption">WORKSPACE</div>
        <div className="nav-current"><Activity size={17} /> Overview</div>
        <div className="nav-current"><ClipboardList size={17} /> Needs & requests</div>
        <div className="nav-current"><Package size={17} /> Resources ({resources.length})</div>
        <div className="nav-current"><Users size={17} /> Donors ({donors.length})</div>
        <div className="nav-current"><FileCheck2 size={17} /> Evidence & outcomes ({evidenceList.length})</div>
        <div className="sidebar-bottom"><div className="safe-card"><ShieldCheck size={18} /><b>Responsible impact</b><p>Use demonstration data until privacy and security reviews are complete.</p></div>
        <button className="logout" onClick={signOut}><LogOut size={16} /> Sign out</button></div>
      </aside>
      <main className="main">
        <header className="topbar"><span>Workspace / <b>Overview</b></span><span className="live-pill">SUPABASE CONNECTED</span></header>
        <div className="page">
          <div className="welcome"><div><p className="eyebrow">GLOBAL IMPACT COORDINATION</p><h1>Make action count.</h1><p className="muted">Connect real needs with resources, coordinated action and accountable outcomes.</p></div>
            {organisation && (<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="primary" onClick={() => setShowCreate(true)}><Plus size={17} /> Register a need</button>
              <button className="primary" onClick={() => setShowDonor(true)}><Plus size={17} /> Register donor</button>
              <button className="primary" onClick={() => setShowResource(true)}><Plus size={17} /> Register resource</button>
              <button className="primary" onClick={() => setShowEvidence(true)}><Plus size={17} /> Add evidence</button>
            </div>)}
          </div>
          <Notice message={message} />
          {!organisation ? (
            <section className="panel setup-panel"><h2>Create your organisation workspace</h2><p className="muted">Your first organisation will be created with you as its owner.</p>
              <form onSubmit={createOrganisation} className="form-stack">
                <label>Organisation name<input required value={orgName} onChange={e => setOrgName(e.target.value)} placeholder="e.g. HUMANITY OS Pilot" /></label>
                <label>Organisation type<select value={orgType} onChange={e => setOrgType(e.target.value)}><option value="ngo">NGO</option><option value="business">Business</option><option value="government">Government</option><option value="community_group">Community group</option><option value="service_provider">Service provider</option><option value="other">Other</option></select></label>
                <label>Country<input required value={country} onChange={e => setCountry(e.target.value)} placeholder="e.g. South Africa" /></label>
                <button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create organisation'}</button>
              </form></section>
          ) : (<>
            <div className="org-line"><div><span className="muted">ORGANISATION</span><b>{organisation.name}</b></div><span className="status">{statusLabel(organisation.organisation_type)} {' · '} {organisation.country || 'Country not set'}</span><button className="refresh" onClick={loadWorkspace} disabled={busy}><RefreshCw size={15} /> Refresh</button></div>
            <div className="stats">
              <Stat icon={<ClipboardList />} label="Registered needs" value={needs.length} />
              <Stat icon={<Activity />} label="Active requests" value={active} />
              <Stat icon={<Package />} label="Available resources" value={resources.filter(i => i.availability_status === 'available').length} />
              <Stat icon={<Users />} label="Donors" value={donors.length} />
              <Stat icon={<BadgeCheck />} label="Verified outcomes" value={verified} />
              <Stat icon={<FileCheck2 />} label="Evidence" value={evidenceList.length} />
            </div>
            <section className="panel"><div className="panel-head"><div><h2>Needs & requests</h2><p className="muted">Records saved in your Supabase database.</p></div>
              <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All missions</option>{missions.map(([v,l]) => (<option key={v} value={v}>{l}</option>))}</select></div>
              {busy && <p className="muted">Loading…</p>}
              {!busy && filteredNeeds.length === 0 && (<div className="empty">No needs yet. Register your first coordination request.</div>)}
              <div className="need-list">{filteredNeeds.map(item => (<article className="need" key={item.id}><div><b>{item.title}</b><span>{item.reference_code} {' · '} {statusLabel(item.mission)} {' · '} {item.general_location}</span><small>{item.quantity_label || 'Quantity not specified'} {' · Priority: '} {statusLabel(item.priority)}</small></div><span className={`status ${item.status || ''}`}>{statusLabel(item.status)}</span></article>))}</div>
            </section>
            <section className="panel resource-panel"><div className="panel-head"><div><h2>Donors</h2><p className="muted">Donors who provide resources.</p></div><button className="primary" onClick={() => setShowDonor(true)}><Plus size={15} /> Add donor</button></div>
              {donors.length === 0 ? (<p className="empty">No donors yet. Register your first donor.</p>) : donors.map(d => (<article className="need" key={d.id}><div><b>{d.name}</b><span>{statusLabel(d.donor_type)} {' · '} {d.location || ''}</span><small>{d.phone || ''} {d.email ? ' · ' + d.email : ''}</small></div><span className="status">{statusLabel(d.donor_type)}</span></article>))}
            </section>
            <section className="panel resource-panel"><div className="panel-head"><div><h2>Resources</h2><p className="muted">Your organisation's resource records.</p></div><button className="primary" onClick={() => setShowResource(true)}><Plus size={15} /> Add resource</button></div>
              {resources.length === 0 ? (<p className="empty">No resources registered yet. Tap Add resource.</p>) : resources.map(item => (<article className="need" key={item.id}><div><b>{item.title}</b><span>{statusLabel(item.resource_type)} {' · '} {item.general_location}</span><small>{item.quantity_label || 'Quantity not specified'} {' · '} {statusLabel(item.availability_status)}</small><div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>{needs.filter(n => n.status !== 'closed').map(n => (<button key={n.id} className="refresh" onClick={() => matchResource(item.id, n.id)}>Match to: {n.title}</button>))}</div></div><span className="status">{statusLabel(item.availability_status)}</span></article>))}
            </section>
            <section className="panel resource-panel"><div className="panel-head"><div><h2>Evidence & Outcomes</h2><p className="muted">Proof that delivery happened.</p></div><button className="primary" onClick={() => setShowEvidence(true)}><Plus size={15} /> Add evidence</button></div>
              {evidenceList.length === 0 ? (<p className="empty">No evidence yet. Tap Add evidence after delivery.</p>) : evidenceList.map(ev => (<article className="need" key={ev.id}><div><b>{ev.title}</b><span>{statusLabel(ev.outcome_status)} {' · '} {needs.find(n => n.id === ev.need_id)?.title || ''}</span><small>{ev.description || ''}</small></div><span className="status">{statusLabel(ev.outcome_status)}</span></article>))}
            </section>
          </>)}
          <footer>HUMANITY OS · IMPACTLINK ONE<span>Version 0.4 · Evidence module</span></footer>
        </div>
      </main>
      {showCreate && (<div className="modal-backdrop"><section className="modal"><div className="panel-head"><h2>Register a need</h2><button className="close" onClick={() => setShowCreate(false)}>×</button></div>
        <form onSubmit={createNeed} className="form-stack">
          <label>Request title<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
          <label>Mission<select value={mission} onChange={e => setMission(e.target.value)}>{missions.map(([v,l]) => (<option key={v} value={v}>{l}</option>))}</select></label>
          <label>Description<textarea required rows="3" value={description} onChange={e => setDescription(e.target.value)} /></label>
          <label>General location<input required value={location} onChange={e => setLocation(e.target.value)} placeholder="City / region only" /></label>
          <label>Quantity / scope<input value={quantity} onChange={e => setQuantity(e.target.value)} /></label>
          <label>Priority<select value={priority} onChange={e => setPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <p className="safety">Do not enter beneficiary names, identity numbers, medical details or exact shelter locations.</p>
          <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save need'}</button>
        </form></section></div>)}
      {showDonor && (<div className="modal-backdrop"><section className="modal"><div className="panel-head"><h2>      {showResource && (<div className="modal-backdrop"><section className="modal"><div className="panel-head"><h2>Register resource</h2><button className="close" onClick={() => setShowResource(false)}>×</button></div>
        <form onSubmit={createResource} className="form-stack">
          <label>Resource title<input required value={resTitle} onChange={e => setResTitle(e.target.value)} placeholder="e.g. Stationery packs" /></label>
          <label>Category<select value={resType} onChange={e => setResType(e.target.value)}><option value="essential_resources">Essential resources</option><option value="food">Food</option><option value="clothing">Clothing</option><option value="education">Education</option><option value="health">Health</option></select></label>
          <label>Quantity (number)<input value={resQty} onChange={e => setResQty(e.target.value)} /></label>
          <label>Donor (optional)<select value={resDonorId} onChange={e => setResDonorId(e.target.value)}><option value="">No donor / Unknown</option>{donors.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}</select></label>
          <label>Location<input value={resLocation} onChange={e => setResLocation(e.target.value)} /></label>
          <label>Description<textarea rows="2" value={resDesc} onChange={e => setResDesc(e.target.value)} /></label>
          <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save resource'}</button>
        </form></section></div>)}
      {showEvidence && (<div className="modal-backdrop"><section className="modal"><div className="panel-head"><h2>Add evidence</h2><button className="close" onClick={() => setShowEvidence(false)}>×</button></div>
        <form onSubmit={createEvidence} className="form-stack">
          <label>Need<select required value={evNeedId} onChange={e => setEvNeedId(e.target.value)}><option value="">Select Need</option>{needs.map(n => (<option key={n.id} value={n.id}>{n.title}</option>))}</select></label>
          <label>Title<input required value={evTitle} onChange={e => setEvTitle(e.target.value)} placeholder="e.g. Stationery delivered to Grade 4" /></label>
          <label>What happened?<Textarea rows="3" value={evDesc} onChange={e => setEvDesc(e.target.value)} placeholder="How many learners? Where? When?" /></label>
          <label>Outcome<select value={evOutcome} onChange={e => setEvOutcome(e.target.value)}><option value="delivered">Delivered</option><option value="verified">Verified</option><option value="pending">Pending</option></select></label>
          <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save evidence'}</button>
        </form></section></div>)}
    </div>
  );
}
function Brand() { return (<div className="brand"><div className="brand-mark"><HeartHandshake size={22} /></div><div><b>HUMANITY OS</b><span>IMPACTLINK ONE</span></div></div>); }
function Notice({ message }) { return message ? <div className="notice">{message}</div> : null; }
function Stat({ icon, label, value }) { return (<div className="stat"><div>{icon}</div><span>{label}</span><b>{value}</b></div>); }
function SetupScreen() { return (<div className="auth-shell"><div className="auth-card"><Brand /><h1>Connect your Supabase project.</h1><p className="muted">Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your deployment environment.</p><div className="notice">Use your Supabase Project URL and anon/publishable key. Never use or publish the service_role key.</div></div></div>); }
createRoot(document.getElementById('root')).render(<App />);
