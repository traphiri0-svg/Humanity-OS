import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

function App() {
  const [user, setUser] = useState(null);
  const [orgId, setOrgId] = useState('');
  const [orgs, setOrgs] = useState([]);
  const [page, setPage] = useState('dashboard');
  const [needs, setNeeds] = useState([]);
  const [resources, setResources] = useState([]);
  const [donors, setDonors] = useState([]);
  const [evidence, setEvidence] = useState([]);
  const [msg, setMsg] = useState('');

  // Auth + Orgs
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user || null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('organisation_members').select('organisation_id, organisations(id, name)').eq('user_id', user.id);
      const list = (data || []).map(d => ({ id: d.organisation_id, name: d.organisations?.name || d.organisation_id }));
      setOrgs(list);
      if (list[0] && !orgId) setOrgId(list[0].id);
    })();
  }, [user]);

  const loadAll = async () => {
    if (!orgId) return;
    const n = await supabase.from('needs').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false });
    const r = await supabase.from('resources').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false });
    const d = await supabase.from('donors').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false });
    const e = await supabase.from('evidence').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false });
    setNeeds(n.data || []); setResources(r.data || []); setDonors(d.data || []); setEvidence(e.data || []);
  };
  useEffect(() => { loadAll(); }, [orgId]);

  if (!user) return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>HUMANITY OS</h1><p>Please log in to continue.</p>
      <button onClick={() => supabase.auth.signInWithOAuth({ provider: 'google' })} style={{ padding: 10, background: '#111', color: '#fff', borderRadius: 8 }}>Login with Google</button>
    </div>
  );

  const menu = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'needs', label: 'Needs' },
    { id: 'donors', label: 'Donors' },
    { id: 'resources', label: 'Resources' },
    { id: 'evidence', label: 'Evidence & Outcomes' },
  ];

  const availableResources = resources.filter(r => (r.availability_status || 'available') === 'available');

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif', background: '#f6f7f9' }}>
      <div style={{ width: 220, background: '#111827', color: '#fff', padding: 16 }}>
        <h2>HUMANITY OS</h2>
        <select value={orgId} onChange={e => setOrgId(e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 12 }}>
          {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        {menu.map(m => (
          <div key={m.id} onClick={() => setPage(m.id)} style={{ padding: 10, borderRadius: 8, cursor: 'pointer', background: page === m.id ? '#2563eb' : 'transparent', marginBottom: 6 }}>{m.label}</div>
        ))}
        <button onClick={() => supabase.auth.signOut()} style={{ marginTop: 20, padding: 8, width: '100%' }}>Logout</button>
      </div>

      <div style={{ flex: 1, padding: 20 }}>
        {msg && <p>{msg}</p>}

        {page === 'dashboard' && (
          <div>
            <h1>Dashboard</h1>
            <div style={{ display: 'flex', gap: 12 }}>
              <Card title="Registered needs" value={needs.length} />
              <Card title="Available resources" value={availableResources.length} />
              <Card title="Donors" value={donors.length} />
              <Card title="Evidence" value={evidence.length} />
            </div>
            <button onClick={loadAll} style={{ marginTop: 12, padding: 8 }}>Refresh</button>
            <h3>Recent Needs</h3>
            {needs.slice(0, 5).map(n => <div key={n.id} style={box}><b>{n.title}</b> — {n.description} • {n.status}</div>)}
          </div>
        )}

        {page === 'needs' && <NeedsPage supabase={supabase} orgId={orgId} needs={needs} onDone={loadAll} setMsg={setMsg} />}
        {page === 'donors' && <DonorsPage supabase={supabase} orgId={orgId} donors={donors} onDone={loadAll} setMsg={setMsg} />}
        {page === 'resources' && <ResourcesPage supabase={supabase} orgId={orgId} resources={resources} needs={needs} onDone={loadAll} setMsg={setMsg} />}
        {page === 'evidence' && <EvidencePage supabase={supabase} orgId={orgId} evidence={evidence} needs={needs} onDone={loadAll} setMsg={setMsg} />}
      </div>
    </div>
  );
}

function Card({ title, value }) {
  return <div style={{ background: '#fff', padding: 16, borderRadius: 12, minWidth: 150 }}><div>{title}</div><h2>{value}</h2></div>;
}
const box = { background: '#fff', padding: 12, borderRadius: 10, marginBottom: 8 };
const input = { padding: 8, width: '100%', boxSizing: 'border-box' };

function NeedsPage({ supabase, orgId, needs, onDone, setMsg }) {
  const [form, setForm] = useState({ title: '', description: '', category: 'education', urgency: 'medium' });
  const submit = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('needs').insert([{ organisation_id: orgId, title: form.title, description: form.description, category: form.category, urgency: form.urgency, status: 'open' }]);
    if (error) setMsg('Error: ' + error.message); else { setMsg('Need created.'); setForm({ title: '', description: '', category: 'education', urgency: 'medium' }); onDone(); }
  };
  return <div><h2>Needs</h2>
    <form onSubmit={submit} style={{ display: 'grid', gap: 8, maxWidth: 500, background: '#fff', padding: 16, borderRadius: 12 }}>
      <input style={input} placeholder="Title - e.g. School stationery" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
      <textarea style={input} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
      <button style={{ padding: 10, background: '#2563eb', color: '#fff', border: 0, borderRadius: 8 }}>Add Need</button>
    </form>
    <h3>All Needs ({needs.length})</h3>
    {needs.map(n => <div key={n.id} style={box}><b>{n.title}</b> — {n.description} • {n.status}</div>)}
  </div>;
}

function DonorsPage({ supabase, orgId, donors, onDone, setMsg }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', donor_type: 'individual' });
  const submit = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('donors').insert([{ organisation_id: orgId, name: form.name, email: form.email, phone: form.phone, donor_type: form.donor_type }]);
    if (error) setMsg('Error: ' + error.message); else { setMsg('Donor registered successfully.'); setForm({ name: '', email: '', phone: '', donor_type: 'individual' }); onDone(); }
  };
  return <div><h2>Donors</h2>
    <form onSubmit={submit} style={{ display: 'grid', gap: 8, maxWidth: 500, background: '#fff', padding: 16, borderRadius: 12 }}>
      <input style={input} placeholder="Donor Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
      <input style={input} placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
      <input style={input} placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
      <select style={input} value={form.donor_type} onChange={e => setForm({ ...form, donor_type: e.target.value })}><option value="individual">Individual</option><option value="organisation">Organisation</option><option value="business">Business</option></select>
      <button style={{ padding: 10, background: '#2563eb', color: '#fff', border: 0, borderRadius: 8 }}>Register Donor</button>
    </form>
    <h3>Donors ({donors.length})</h3>
    {donors.map(d => <div key={d.id} style={box}><b>{d.name}</b> — {d.email} • {d.donor_type}</div>)}
  </div>;
}

function ResourcesPage({ supabase, orgId, resources, needs, onDone, setMsg }) {
  const [form, setForm] = useState({ title: '', description: '', quantity: 1, unit: 'packs', donor_id: '' });
  const [donors, setDonors] = useState([]);
  useEffect(() => { sup
