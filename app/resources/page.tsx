"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function ResourcesPage() {
  const [resources, setResources] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);
  const [needs, setNeeds] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [quantity, setQuantity] = useState("50");
  const [category, setCategory] = useState("Essential resources");
  const [donorId, setDonorId] = useState("");
  const [location, setLocation] = useState("Orange Farm, Gauteng");

  async function load() {
    const { data: r } = await supabase.from("resources").select("*").order("created_at", { ascending: false });
    const { data: d } = await supabase.from("donors").select("*").order("created_at", { ascending: false });
    const { data: n } = await supabase.from("needs").select("*").order("created_at", { ascending: false });
    setResources(r || []); setDonors(d || []); setNeeds(n || []);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!title) return alert("Enter resource title");
    const { data: orgs } = await supabase.from("organisations").select("id").limit(1);
    const { error } = await supabase.from("resources").insert([{
      organisation_id: orgs?.[0]?.id, title, category,
      quantity: Number(quantity), quantity_label: quantity + " packs",
      location, status: "available", donor_id: donorId || null,
      description: quantity + " packs for learners"
    }]);
    if (error) alert(error.message);
    else { setTitle(""); load(); alert("Resource saved!"); }
  }

  async function matchToNeed(resourceId: string, needId: string) {
    const { data: orgs } = await supabase.from("organisations").select("id").limit(1);
    const { error } = await supabase.from("resource_matches").insert([{
      organisation_id: orgs?.[0]?.id, need_id: needId, resource_id: resourceId, status: "matched"
    }]);
    if (error) alert(error.message);
    else {
      await supabase.from("resources").update({ status: "allocated" }).eq("id", resourceId);
      alert("Matched to need!"); load();
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 600 }}>
      <h1>Resources</h1>
      <input placeholder="Resource title e.g. Stationery packs" value={title} onChange={e=>setTitle(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <input placeholder="Quantity (number)" value={quantity} onChange={e=>setQuantity(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <select value={category} onChange={e=>setCategory(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}}>
        <option>Essential resources</option><option>Food</option><option>Clothing</option><option>Education</option><option>Health</option>
      </select>
      <select value={donorId} onChange={e=>setDonorId(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}}>
        <option value="">Select donor (optional)</option>
        {donors.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <input placeholder="Location" value={location} onChange={e=>setLocation(e.target.value)} style={{display:"block",width:"100%",padding:10,marginBottom:8}} />
      <button onClick={save} style={{padding:"12px 20px",background:"#111",color:"#fff",borderRadius:8}}>Register resource</button>
      <h2 style={{marginTop:24}}>Available Resources ({resources.length})</h2>
      {resources.map(r=>(
        <div key={r.id} style={{border:"1px solid #ddd",padding:12,borderRadius:8,marginBottom:8}}>
          <b>{r.title}</b> — {r.category} • Qty: {r.quantity} • {r.status}<br/>
          {needs.map(n=>(
            <button key={n.id} onClick={()=>matchToNeed(r.id, n.id)} style={{marginTop:6,marginRight:6,padding:"6px 10px"}}>Match to: {n.title || "Need"}</button>
          ))}
        </div>
      ))}
    </div>
  );
}
