import { requireAdminPage } from "@/lib/auth/session";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 const user=await requireAdminPage();
 return <div className="admin-root"><AdminSidebar user={{firstName:user.firstName,lastName:user.lastName,email:user.email}}/><div className="admin-main-wrap"><AdminTopbar userName={user.firstName}/><main className="admin-content">{children}</main></div></div>;
}
