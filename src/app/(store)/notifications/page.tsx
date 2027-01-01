import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { NotificationList } from "@/components/store/notification-list";

export default async function NotificationsPage() {
  const user = await getSessionUser();
  if (!user || !user.emailVerifiedAt) redirect("/login?next=%2Fnotifications");
  const notifications = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 80, select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true } });
  return <><section className="page-hero"><div className="container"><div className="breadcrumbs">Your space <span>·</span> Notifications</div><h1 className="page-title">A little update.</h1><p className="page-copy">Purchase confirmations, author notes and account updates in one place.</p></div></section><section className="section"><div className="container"><NotificationList items={notifications.map((item) => ({ ...item, readAt: item.readAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString() }))}/></div></section></>;
}
