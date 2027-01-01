import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BadgeCheck, ClipboardList, FileCheck2, HeartHandshake, LogOut, Package, Plus, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { isSupabaseConfigured, supabase } from './supabase.js';
import './styles.css';

const missions = [
  ['essential_resources', 'Essential resources'],
  ['employment', 'Employment'],
  ['disaster_response', 'Disaster response'],
];
const statusLabel = value => (value || '').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());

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
  const [region, setRegion] = useState('');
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

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session?.user) loadWorkspace(); else { setOrganisation(null); setNeeds([]); setResources([]); } }, [session]);

  async function loadWorkspace() {
    setBusy(true); setMessage('');
    try {
      const { data: orgs, error: orgError } = await supabase.from('organisations').select('id,name,organisation_type,region,verification_status').order('created_at', { ascending: true }).limit(1);
      if (orgError) throw orgError;
      const org = orgs?.[0] || null;
      setOrganisation(org);
      if (org) {
        const [{ data: needRows, error: needError }, { data: resourceRows, error: resourceError }] = await Promise.all([
          supabase.from('needs').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false }),
          supabase.from('resources').select('*').eq('organisation_id', org.id).order('created_at', { ascending: false }),
        ]);
        if (needError) throw needError;
        if (resourceError) throw resourceError;
        setNeeds(needRows || []); setResources(resourceRows || []);
      }
    } catch (error) { setMessage(error.message || 'Could not load workspace. Check your database policies.'); }
    finally { setBusy(false); }
  }

  async function authenticate(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setMessage('Account created. Check your email to confirm your address, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (error) { setMessage(error.message || 'Authentication failed.'); }
    finally { setBusy(false); }
  }

  async function createOrganisation(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const { data, error } = await supabase.rpc('create_organisation_with_owner', { p_name: orgName, p_type: orgType, p_region: region || null });
      if (error) throw error;
      setMessage('Organisation created. Loading your workspace…');
      await loadWorkspace();
    } catch (error) { setMessage(error.message || 'Could not create organisation. Apply the owner-bootstrap migration first.'); }
    finally { setBusy(false); }
  }

  async function createNeed(event) {
    event.preventDefault();
    if (!organisation) return;
    setBusy(true); setMessage('');
    try {
      const reference = `IL-${Date.now().toString().slice(-8)}`;
      const { error } = await supabase.from('needs').insert({
        reference_code: reference, organisation_id: organisation.id, mission, title,
        description, general_location: location, quantity_label: quantity || null,
        priority, created_by: session.user.id,
      });
      if (error) throw error;
      setTitle(''); setDescription(''); setLocation(''); setQuantity(''); setPriority('medium'); setShowCreate(false);
      await loadWorkspace(); setMessage('Need registered successfully.');
    } catch (error) { setMessage(error.message || 'Could not save the need.'); }
    finally { setBusy(false); }
  }

  const filteredNeeds = useMemo(() => filter === 'all' ? needs : needs.filter(n => n.mission === filter), [needs, filter]);
  const verified = needs.filter(n => n.status === 'verified').length;
  const active = needs.filter(n => !['verified', 'closed', 'cancelled'].includes(n.status)).length;

  if (!isSupabaseConfigured) return <SetupScreen />;
  if (!session) return <div className="auth-shell"><div className="auth-card"><Brand/><p className="eyebrow">SECURE WORKSPACE ACCESS</p><h1>{authMode === 'signin' ? 'Welcome back.' : 'Create your account.'}</h1><p className="muted">Sign in to access the HUMANITY OS coordination workspace.</p><form onSubmit={authenticate} className="form-stack">{authMode === 'signup' && <label>Your name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} required autoComplete="name"/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength="8" autoComplete={authMode==='signin'?'current-password':'new-password'}/></label><button className="primary" disabled={busy}>{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'}</button></form><button className="link-button" onClick={()=>{setAuthMode(authMode==='signin'?'signup':'signin');setMessage('')}}>{authMode==='signin'?'New here? Create an account':'Already registered? Sign in'}</button><Notice message={message}/><p className="safety">Your account is protected by Supabase authentication and database access policies.</p></div></div>;

  return <div className="shell"><aside className="sidebar"><Brand/><div className="nav-caption">WORKSPACE</div><div className="nav-current"><Activity size={17}/> Overview</div><div className="nav-current"><ClipboardList size={17}/> Needs & requests</div><div className="nav-current"><Package size={17}/> Resources</div><div className="nav-current"><FileCheck2 size={17}/> Evidence & outcomes</div><div className="sidebar-bottom"><div className="safe-card"><ShieldCheck size={18}/><b>Responsible impact</b><p>Use demonstration data until privacy and security reviews are complete.</p></div><button className="logout" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> Sign out</button></div></aside>
    <main className="main"><header className="topbar"><span>Workspace / <b>Overview</b></span><span className="live-pill">SUPABASE CONNECTED</span></header><div className="page"><div className="welcome"><div><p className="eyebrow">GLOBAL IMPACT COORDINATION</p><h1>Make action count.</h1><p className="muted">Connect real needs with resources, coordinated action and accountable outcomes.</p></div>{organisation && <button className="primary" onClick={()=>setShowCreate(true)}><Plus size={17}/> Register a need</button>}</div><Notice message={message}/>
    {!organisation ? <section className="panel setup-panel"><h2>Create your organisation workspace</h2><p className="muted">Your first organisation will be created with you as its owner.</p><form onSubmit={createOrganisation} className="form-stack"><label>Organisation name<input required value={orgName} onChange={e=>setOrgName(e.target.value)} placeholder="e.g. HUMANITY OS Pilot"/></label><label>Organisation type<select value={orgType} onChange={e=>setOrgType(e.target.value)}><option value="ngo">NGO</option><option value="business">Business</option><option value="government">Government</option><option value="community_group">Community group</option><option value="service_provider">Service provider</option><option value="other">Other</option></select></label><label>Region / province<input value={region} onChange={e=>setRegion(e.target.value)} placeholder="e.g. Gauteng"/></label><button className="primary" disabled={busy}>{busy?'Creating…':'Create organisation'}</button></form></section> : <><div className="org-line"><div><span className="muted">ORGANISATION</span><b>{organisation.name}</b></div><span className="status">{statusLabel(organisation.verification_status)}</span><button className="refresh" onClick={loadWorkspace} disabled={busy}><RefreshCw size={15}/> Refresh</button></div><div className="stats"><Stat icon={<ClipboardList/>} label="Registered needs" value={needs.length}/><Stat icon={<Activity/>} label="Active requests" value={active}/><Stat icon={<Package/>} label="Available resources" value={resources.filter(r=>r.availability_status==='available').length}/><Stat icon={<BadgeCheck/>} label="Verified outcomes" value={verified}/></div><section className="panel"><div className="panel-head"><div><h2>Needs & requests</h2><p className="muted">Records saved in your Supabase database.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All missions</option>{missions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>{busy && <p className="muted">Loading…</p>}{!busy && filteredNeeds.length===0 && <div className="empty">No needs yet. Register your first coordination request.</div>}<div className="need-list">{filteredNeeds.map(n=><article className="need" key={n.id}><div><b>{n.title}</b><span>{n.reference_code} · {statusLabel(n.mission)} · {n.general_location}</span><small>{n.quantity_label || 'Quantity not specified'} · Priority: {statusLabel(n.priority)}</small></div><span className={`status ${n.status}`}>{statusLabel(n.status)}</span></article>)}</div></section><section className="panel resource-panel"><div className="panel-head"><div><h2>Resources</h2><p className="muted">Your organisation's resource records.</p></div><span>{resources.length} records</span></div>{resources.length===0?<p className="empty">No resources registered yet. Resource registration is the next module.</p>:resources.map(r=><article className="need" key={r.id}><div><b>{r.title}</b><span>{statusLabel(r.resource_type)} · {r.general_location}</span><small>{r.quantity_label || 'Quantity not specified'}</small></div><span className="status">{statusLabel(r.availability_status)}</span></article>)}</section></>}
    <footer>HUMANITY OS · IMPACTLINK ONE <span>Version 0.2 · Controlled pilot foundation</span></footer></div></main>
    {showCreate && <div className="modal-backdrop"><section className="modal"><div className="panel-head"><h2>Register a need</h2><button className="close" onClick={()=>setShowCreate(false)}>×</button></div><form onSubmit={createNeed} className="form-stack"><label>Request title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Mission<select value={mission} onChange={e=>setMission(e.target.value)}>{missions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Description<textarea required rows="3" value={description} onChange={e=>setDescription(e.target.value)}/></label><label>General location<input required value={location} onChange={e=>setLocation(e.target.value)} placeholder="City / region only"/></label><label>Quantity / scope<input value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>Priority<select value={priority} onChange={e=>setPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><p className="safety">Do not enter beneficiary names, identity numbers, medical details or exact shelter locations.</p><button className="primary" disabled={busy}>{busy?'Saving…':'Save need'}</button></form></section></div>}</div>;
}
function Brand(){return <div className="brand"><div className="brand-mark"><HeartHandshake size={22}/></div><div><b>HUMANITY OS</b><span>IMPACTLINK ONE</span></div></div>}
function Notice({message}){return message?<div className="notice">{message}</div>:null}
function Stat({icon,label,value}){return <div className="stat"><div>{icon}</div><span>{label}</span><b>{value}</b></div>}
function SetupScreen(){return <div className="auth-shell"><div className="auth-card"><Brand/><h1>Connect your Supabase project.</h1><p className="muted">Create a local <code>.env.local</code> file using the values in <code>.env.example</code>, then restart the development server.</p><div className="notice">Use your Supabase Project URL and anon/public key. Never use or publish the service_role key.</div></div></div>}

createRoot(document.getElementById('root')).render(<App/>);
