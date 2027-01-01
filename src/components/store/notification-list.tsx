"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";

type Item = { id: string; title: string; body: string; href: string | null; readAt: string | null; createdAt: string };
export function NotificationList({ items }: { items: Item[] }) {
  const [rows, setRows] = useState(items);
  async function markRead(id: string) {
    const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notificationId: id, read: true }) });
    if (!response.ok) { toast.error("This notification could not be updated."); return; }
    setRows((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
  }
  async function markAll() {
    const unread = rows.filter((item) => !item.readAt);
    for (const item of unread) await markRead(item.id);
  }
  return <div className="notification-list">
    <div className="notification-toolbar"><span>{rows.filter((item) => !item.readAt).length} unread</span><button className="button button-secondary button-small" onClick={() => void markAll()}><CheckCheck size={14}/> Mark all read</button></div>
    {rows.length ? rows.map((item) => <article className={`notification-row ${item.readAt ? "" : "notification-unread"}`} key={item.id}><span className="notification-icon"><Bell size={17}/></span><div className="notification-content"><div className="notification-title-row"><strong>{item.title}</strong><time>{new Date(item.createdAt).toLocaleString()}</time></div><p>{item.body}</p><div className="notification-actions">{item.href && <Link href={item.href}>Open <span aria-hidden="true">→</span></Link>}{!item.readAt && <button onClick={() => void markRead(item.id)}>Mark as read</button>}</div></div></article>) : <div className="empty-state"><h3>You're all caught up</h3><p>Important updates and purchase confirmations will appear here.</p></div>}
  </div>;
}
