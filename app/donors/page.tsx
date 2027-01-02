"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function DonorsPage() {
  const [donors, setDonors] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("Orange Farm, Gauteng");
  const [type, setType] = useState("Individual");

  async function load() {
    const { data } = await supabase.from("donors").select("*").order("created_at", { ascending: false });
    setDonors(data || []);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!name) return alert("Enter donor name");
    const { data: orgs } = await supabase.from("organisations").select("id").limit(1);
    const { error } = await supabase.from("donors").insert([{
      organisation_id: orgs?.[0]?.id,
      name, donor_type: type, phone, email, location
    }]);
    if (error) alert(error.message);
    else { setName(""); setPhone(""); setEmail(""); load(); alert("Donor saved!"); }
  }

  return (
    <div style={{ padding: 20, maxWidth: 600 }}>
      <h1>Donors</h1>
      <input placeholder="Donor name" value={name} onChange={e=>setName(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <select value={type} onChange={e=>setType(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}}>
        <option>Individual</option><option>Business</option><option>Church</option><option>School</option><option>NGO</option>
      </select>
      <input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <input placeholder="Location" value={location} onChange={e=>setLocation(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <button onClick={save} style={{padding:"12px 20px",background:"#111",color:"#fff",borderRadius:8}}>Register donor</button>
      <h2 style={{marginTop:24}}>Registered Donors ({donors.length})</h2>
      {donors.map(d=>(
        <div key={d.id} style={{border:"1px solid #ddd",padding:12,borderRadius:8,marginBottom:8}}>
          <b>{d.name}</b> — {d.donor_type}<br/>{d.phone} • {d.email}<br/>{d.location}
        </div>
      ))}
    </div>
  );
}
