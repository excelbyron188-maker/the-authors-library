"use client";
import { usePathname } from "next/navigation";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
const names: Record<string,string>={"/admin":"Overview","/admin/analytics":"Analytics","/admin/books":"Books","/admin/collections":"Collections","/admin/quotes":"Quotes","/admin/orders":"Orders","/admin/customers":"Readers","/admin/activity":"Activity log","/admin/settings":"Settings"};
export function AdminTopbar({userName}:{userName:string}){const path=usePathname();const route=Object.keys(names).sort((a,b)=>b.length-a.length).find(k=>path===k||path.startsWith(k+"/"));const label=route?names[route]:"Publishing studio";return <header className="admin-topbar"><div className="admin-topbar-left"><div><div className="admin-topbar-title">{label}</div><div className="admin-topbar-sub">Good to see you, {userName}. Your studio is ready.</div></div></div><div className="admin-topbar-actions"><span className="admin-secure-label"><span/> Private workspace</span><Link href="/" target="_blank" className="admin-top-icon" title="View storefront"><ExternalLink size={17}/></Link></div></header>;}
