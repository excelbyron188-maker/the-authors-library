"use client";
import { useEffect, useState } from "react";
import { Save, Image as ImageIcon, Globe2 } from "lucide-react";
import { toast } from "sonner";

const pages = [
  { key: "home", label: "Homepage", fields: [["eyebrow","Hero eyebrow"],["title","Hero headline"],["subtitle","Hero description"],["primaryButton","Primary button text"],["secondaryButton","Secondary button text"],["heroImageUrl","Hero image URL"],["introTitle","Books section heading"],["introSubtitle","Books section description"],["collectionsTitle","Collections heading"],["collectionsSubtitle","Collections description"],["bottomTitle","Bottom call-to-action heading"],["bottomSubtitle","Bottom call-to-action description"]] },
  { key: "books", label: "Books catalogue", fields: [["title","Page heading"],["subtitle","Page description"]] },
  { key: "collections", label: "Collections", fields: [["title","Page heading"],["subtitle","Page description"]] },
  { key: "bundles", label: "Bundles", fields: [["title","Page heading"],["subtitle","Page description"]] },
  { key: "quotes", label: "Quotes", fields: [["title","Page heading"],["subtitle","Page description"]] },
  { key: "announcements", label: "Announcements", fields: [["title","Page heading"],["subtitle","Page description"]] },
  { key: "help", label: "Help", fields: [["title","Page heading"],["subtitle","Page description"],["body","Help page content"]] },
  { key: "privacy", label: "Privacy policy", fields: [["title","Page heading"],["subtitle","Page description"],["body","Policy content"]] },
  { key: "terms", label: "Terms of use", fields: [["title","Page heading"],["subtitle","Page description"],["body","Terms content"]] },
] as const;

type Pages = Record<string, Record<string, string>>;
export function SiteContentEditor() {
  const [values,setValues] = useState<Pages>({});
  const [active,setActive] = useState("home");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  useEffect(() => { fetch("/api/admin/site-content").then(async r => { const j=await r.json(); if(!r.ok) throw new Error(j?.error?.message ?? "Could not load content."); setValues(j.data?.pages ?? {}); }).catch(e=>toast.error(e instanceof Error?e.message:"Could not load content.")).finally(()=>setLoading(false)); }, []);
  const page = pages.find(p=>p.key===active)!;
  function update(key:string,value:string){setValues(old=>({...old,[active]:{...(old[active]??{}),[key]:value}}));}
  async function save(){setSaving(true);try{const r=await fetch("/api/admin/site-content",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({pages:values})});const j=await r.json();if(!r.ok)throw new Error(j?.error?.message??"Could not save content.");toast.success("Website content saved.");}catch(e){toast.error(e instanceof Error?e.message:"Save failed.");}finally{setSaving(false);}}
  return <div className="site-content-editor">
    <div className="site-content-tabs">{pages.map(p=><button key={p.key} type="button" className={active===p.key?"active":""} onClick={()=>setActive(p.key)}>{p.label}</button>)}</div>
    <section className="admin-card site-content-card">
      <div className="editor-section-title"><span>WEBSITE CONTENT</span><h2>Edit {page.label.toLowerCase()}.</h2><p>Changes are saved to the site content store and displayed on the public website.</p></div>
      {loading?<p>Loading saved content…</p>:page.fields.map(([key,label])=><div className="form-field" key={key}><label htmlFor={`content-${key}`}>{label}</label>{key.toLowerCase().includes("subtitle")||key==="body"||key==="title"||key==="introTitle"||key==="collectionsTitle"||key==="bottomTitle"?<textarea id={`content-${key}`} className="textarea" rows={key==="body"?9:3} value={values[active]?.[key]??""} onChange={e=>update(key,e.target.value)} placeholder={`Enter ${label.toLowerCase()}…`}/>:<input id={`content-${key}`} className="input" value={values[active]?.[key]??""} onChange={e=>update(key,e.target.value)} placeholder={key==="heroImageUrl"?"Paste an HTTPS image URL from your media library":`Enter ${label.toLowerCase()}…`}/>} {key==="heroImageUrl"&&<span className="form-hint"><ImageIcon size={13}/> Use a publicly accessible HTTPS image URL. Image upload can be added to this editor as a dedicated media picker.</span>}</div>)}
      <div className="admin-form-footer"><span className="form-hint"><Globe2 size={14}/> Save to update the website content.</span><button type="button" className="button button-primary" disabled={loading||saving} onClick={()=>void save()}><Save size={15}/>{saving?"Saving…":"Save changes"}</button></div>
    </section>
  </div>;
}
