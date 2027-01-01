import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { ProfileSettingsForm } from "@/components/store/profile-settings-form";
export default async function ProfileSettingsPage() { const user = await getSessionUser(); if (!user) redirect("/login?next=%2Fprofile%2Fsettings"); return <><section className="page-hero"><div className="container"><h1 className="page-title">Account settings</h1><p className="page-copy">Manage your profile details and preferred reading timezone.</p></div></section><section className="section"><div className="container-narrow"><ProfileSettingsForm user={{ firstName: user.firstName, lastName: user.lastName, username: user.username, timezone: user.timezone }} /></div></section></>; }
