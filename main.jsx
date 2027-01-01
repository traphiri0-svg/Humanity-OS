import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowUpRight, BadgeCheck, BriefcaseBusiness, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, FileCheck2, Filter, HeartHandshake, LifeBuoy, MapPin, Package, Plus, Search, ShieldCheck, Users, X } from 'lucide-react';
import './styles.css';

const initialNeeds = [
  { id: 'IL-1001', title: 'Food parcels for 25 households', mission: 'Essential resources', organisation: 'Hope Community Network', location: 'Johannesburg, Gauteng', description: 'Request for shelf-stable food parcels for households referred by a local community organisation.', quantity: '25 parcels', priority: 'High', status: 'Matching', evidence: 0, created: 'Today' },
  { id: 'IL-1002', title: 'Entry-level digital skills placements', mission: 'Employment', organisation: 'Future Skills Hub', location: 'Soweto, Gauteng', description: 'Connect 10 job seekers with supervised, paid digital administration tasks.', quantity: '10 placements', priority: 'Medium', status: 'Assigned', evidence: 1, created: 'Yesterday' },
  { id: 'IL-1003', title: 'Emergency blankets and water', mission: 'Disaster response', organisation: 'Community Response Group', location: 'Ekurhuleni, Gauteng', description: 'Preparedness request for emergency supplies. This is a demonstration record, not a live emergency alert.', quantity: '40 kits', priority: 'High', status: 'Evidence submitted', evidence: 2, created: 'Yesterday' }
];
const resources = [
  { name: 'FreshStart Wholesale', type: 'Food and essentials', quantity: '30 food parcels', location: 'Johannesburg', contact: 'merchant@example.org' },
  { name: 'Digital Pathways', type: 'Skills and work', quantity: '12 supervised placements', location: 'Soweto', contact: 'partner@example.org' },
  { name: 'ReadyRelief Supplies', type: 'Emergency supplies', quantity: '50 response kits', location: 'Ekurhuleni', contact: 'relief@example.org' }
];
const missions = ['All missions', 'Essential resources', 'Employment', 'Disaster response'];
const statusClass = (s) => s.toLowerCase().replaceAll(' ', '-');

function App() {
  const [needs, setNeeds] = useState(initialNeeds);
  const [activeMission, setActiveMission] = useState('All missions');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(initialNeeds[0]);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ title: '', mission: 'Essential resources', organisation: '', location: '', description: '', quantity: '', priority: 'Medium' });
  const [evidenceNote, setEvidenceNote] = useState('');
  const [resourceChoice, setResourceChoice] = useState('');
  const [section, setSection] = useState('Overview');

  const filtered = useMemo(() => needs.filter(n => (activeMission === 'All missions' || n.mission === activeMission) && `${n.title} ${n.organisation} ${n.location} ${n.id}`.toLowerCase().includes(query.toLowerCase())), [needs, activeMission, query]);
  const total = needs.length;
  const active = needs.filter(n => n.status !== 'Verified').length;
  const verified = needs.filter(n => n.status === 'Verified').length;
  const documented = needs.filter(n => ['Evidence submitted', 'Verified'].includes(n.status)).length;

  function notify(message) { setToast(message); window.setTimeout(() => setToast(''), 2800); }
  function createNeed(e) {
    e.preventDefault();
    const item = { ...form, id: `IL-${1000 + needs.length + 1}`, status: 'Open', evidence: 0, created: 'Just now' };
    setNeeds(prev => [item, ...prev]); setSelected(item); setShowCreate(false);
    setForm({ title: '', mission: 'Essential resources', organisation: '', location: '', description: '', quantity: '', priority: 'Medium' });
    notify('Demonstration need created.');
  }
  function updateStatus(id, status, evidenceCount) {
    setNeeds(prev => prev.map(n => n.id === id ? { ...n, status, evidence: evidenceCount ?? n.evidence } : n));
    setSelected(prev => prev?.id === id ? { ...prev, status, evidence: evidenceCount ?? prev.evidence } : prev);
    notify(`Record updated: ${status}.`);
  }
  const selectedFresh = needs.find(n => n.id === selected?.id) || selected;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><HeartHandshake size={23}/></div><div><strong>HUMANITY OS</strong><span>IMPACTLINK ONE</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      {['Overview', 'Needs & requests', 'Resources', 'Assignments', 'Evidence & outcomes'].map((s, i) => <button key={s} className={`nav-item ${section === s ? 'active' : ''}`} onClick={() => setSection(s)}>{[<Activity/>, <ClipboardList/>, <Package/>, <Users/>, <FileCheck2/>][i]}<span>{s}</span>{s === 'Needs & requests' && <b>{needs.length}</b>}</button>)}
      <div className="sidebar-bottom"><div className="pilot-card"><div className="pilot-icon"><ShieldCheck size={17}/></div><strong>Responsible impact</strong><p>Demo workspace. No real emergency response or beneficiary data.</p></div><div className="user-mini"><div className="avatar">HO</div><div><strong>HUMANITY OS</strong><span>Demo administrator</span></div></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="crumb">Workspace <ChevronRight size={14}/> <b>{section}</b></div><div className="top-actions"><span className="demo-pill"><span/> DEMO MODE</span><button className="icon-btn" title="Help" onClick={() => notify('This prototype uses sample data only.')}><LifeBuoy size={18}/></button><div className="avatar small">HO</div></div></header>
      <div className="page-wrap">
        <div className="welcome-row"><div><div className="eyebrow">GLOBAL IMPACT COORDINATION</div><h1>{section === 'Overview' ? 'Make action count.' : section}</h1><p className="subhead">Connect real needs with resources, coordinated action and accountable outcomes.</p></div><button className="primary-btn" onClick={() => setShowCreate(true)}><Plus size={17}/> Register a need</button></div>
        <div className="notice"><CircleAlert size={17}/><span><b>Prototype notice:</b> All records are illustrative. Do not enter personal, medical, precise location or live emergency information.</span></div>
        <section className="stats-grid">
          <Stat icon={<ClipboardList/>} label="Registered needs" value={total} detail="Across all pilot missions" tone="blue"/>
          <Stat icon={<Activity/>} label="Active requests" value={active} detail="Not yet verified as complete" tone="purple"/>
          <Stat icon={<FileCheck2/>} label="Evidence submitted" value={documented} detail="Documented, not automatically verified" tone="amber"/>
          <Stat icon={<BadgeCheck/>} label="Verified outcomes" value={verified} detail="Passed review process" tone="green"/>
        </section>
        <section className="content-grid">
          <div className="panel requests-panel">
            <div className="panel-heading"><div><h2>Needs & requests</h2><p>Track the requests moving through the impact network.</p></div><button className="text-btn" onClick={() => setSection('Needs & requests')}>View all <ArrowUpRight size={15}/></button></div>
            <div className="filters"><div className="searchbox"><Search size={16}/><input placeholder="Search requests, organisations..." value={query} onChange={e => setQuery(e.target.value)}/></div><div className="filter-select"><Filter size={15}/><select value={activeMission} onChange={e => setActiveMission(e.target.value)}>{missions.map(m => <option key={m}>{m}</option>)}</select></div></div>
            <div className="request-list">{filtered.map(n => <button key={n.id} className={`request-row ${selectedFresh?.id === n.id ? 'selected' : ''}`} onClick={() => setSelected(n)}><div className={`request-icon ${n.mission === 'Employment' ? 'employment' : n.mission === 'Disaster response' ? 'disaster' : 'food'}`}>{n.mission === 'Employment' ? <BriefcaseBusiness size={19}/> : n.mission === 'Disaster response' ? <LifeBuoy size={19}/> : <Package size={19}/>}</div><div className="request-main"><div className="request-title-line"><strong>{n.title}</strong><span className={`status ${statusClass(n.status)}`}>{n.status}</span></div><span className="request-meta">{n.organisation} · {n.id}</span><span className="request-location"><MapPin size={12}/>{n.location}</span></div><ChevronRight className="row-chevron" size={17}/></button>)}{filtered.length === 0 && <div className="empty">No matching requests. Try another search or mission.</div>}</div>
          </div>
          <div className="panel detail-panel">
            <div className="panel-heading"><div><h2>Request details</h2><p>Selected coordination record</p></div><span className="record-id">{selectedFresh?.id || '—'}</span></div>
            {selectedFresh && <><div className="detail-tag">{selectedFresh.mission}</div><h3 className="detail-title">{selectedFresh.title}</h3><p className="detail-description">{selectedFresh.description}</p><div className="detail-facts"><div><span>Organisation</span><b>{selectedFresh.organisation}</b></div><div><span>Location</span><b>{selectedFresh.location}</b></div><div><span>Quantity / scope</span><b>{selectedFresh.quantity}</b></div><div><span>Priority</span><b>{selectedFresh.priority}</b></div></div><div className="progress-block"><div className="progress-label"><span>Evidence records</span><b>{selectedFresh.evidence}</b></div><div className="progress-track"><div style={{width: `${Math.min(selectedFresh.evidence * 33, 100)}%`}}/></div><small>Evidence count is not a delivery or impact percentage.</small></div><div className="detail-actions"><label>Match a resource<select value={resourceChoice} onChange={e => setResourceChoice(e.target.value)}><option value="">Select available resource</option>{resources.map(r => <option key={r.name} value={r.name}>{r.name} — {r.quantity}</option>)}</select></label><button className="secondary-btn" disabled={!resourceChoice} onClick={() => {updateStatus(selectedFresh.id, 'Matching'); notify(`${resourceChoice} linked in demo only.`); setResourceChoice('')}}>Link resource</button><label>Update workflow<select value={selectedFresh.status} onChange={e => updateStatus(selectedFresh.id, e.target.value)}><option>Open</option><option>Matching</option><option>Assigned</option><option>Evidence submitted</option><option>Verified</option><option>Disputed</option></select></label><div className="evidence-entry"><input value={evidenceNote} onChange={e => setEvidenceNote(e.target.value)} placeholder="Evidence note (demo only)"/><button className="secondary-btn" onClick={() => {if (!evidenceNote.trim()) return notify('Enter a short demonstration evidence note.'); updateStatus(selectedFresh.id, 'Evidence submitted', selectedFresh.evidence + 1); setEvidenceNote('')}}>Add evidence</button></div><p className="micro-note">Only an authorised reviewer should mark an outcome Verified after checking evidence and resolving disputes.</p></div></>}
          </div>
        </section>
        <section className="lower-grid"><div className="panel"><div className="panel-heading"><div><h2>Three pilot missions</h2><p>One shared coordination engine.</p></div></div><div className="mission-cards"><Mission icon={<Package/>} title="Essential resources" count={needs.filter(n=>n.mission==='Essential resources').length} color="food"/><Mission icon={<BriefcaseBusiness/>} title="Employment" count={needs.filter(n=>n.mission==='Employment').length} color="employment"/><Mission icon={<LifeBuoy/>} title="Disaster response" count={needs.filter(n=>n.mission==='Disaster response').length} color="disaster"/></div></div><div className="panel resource-panel"><div className="panel-heading"><div><h2>Available resources</h2><p>Sample partner directory</p></div><span className="available-label">{resources.length} examples</span></div>{resources.map(r=><div className="resource-row" key={r.name}><div className="resource-dot"><Package size={15}/></div><div><b>{r.name}</b><span>{r.type} · {r.location}</span></div><small>{r.quantity}</small></div>)}</div></section>
        <footer>HUMANITY OS · IMPACTLINK ONE <span>Prototype v0.1 · Sample data · Not for live emergency operations</span></footer>
      </div>
    </main>
    {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW COORDINATION RECORD</div><h2>Register a need</h2></div><button className="icon-btn" onClick={() => setShowCreate(false)}><X size={19}/></button></div><form onSubmit={createNeed}><label>Request title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Food parcels for 20 households"/></label><div className="form-two"><label>Mission<select value={form.mission} onChange={e=>setForm({...form,mission:e.target.value})}><option>Essential resources</option><option>Employment</option><option>Disaster response</option></select></label><label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label></div><label>Organisation<input required value={form.organisation} onChange={e=>setForm({...form,organisation:e.target.value})} placeholder="Organisation name"/></label><label>General location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="City / region only"/></label><label>Quantity or scope<input value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})} placeholder="e.g. 20 parcels / 5 placements"/></label><label>Description<textarea required rows="3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe the need without including personal or sensitive data."/></label><div className="form-warning"><ShieldCheck size={16}/> Demo only. Do not enter names of vulnerable people, identity numbers, medical details or exact shelter locations.</div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setShowCreate(false)}>Cancel</button><button className="primary-btn" type="submit">Create demo request</button></div></form></div></div>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
function Stat({icon,label,value,detail,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></div> }
function Mission({icon,title,count,color}) { return <div className="mission-card"><div className={`mission-icon ${color}`}>{icon}</div><div><b>{title}</b><span>{count} demo requests</span></div><ChevronRight size={16}/></div> }

createRoot(document.getElementById('root')).render(<App/>);
