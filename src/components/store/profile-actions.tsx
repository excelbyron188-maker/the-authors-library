"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
export function ProfileActions() { const router = useRouter(); async function logout() { const response = await fetch("/api/auth/logout", { method: "POST" }); if (!response.ok) { toast.error("Could not sign out. Please retry."); return; } toast.success("Signed out."); router.replace("/"); router.refresh(); } return <button className="profile-link-card profile-logout" onClick={logout}><LogOut/><span><strong>Sign out</strong><small>End this account session</small></span></button>; }
