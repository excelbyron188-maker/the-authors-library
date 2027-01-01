import { prisma } from "@/lib/db/prisma";
import { DiscountManager } from "@/components/admin/discount-manager";
export default async function AdminDiscountsPage() {
  const items = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { redemptions: true } } } });
  return <><div className="admin-page-head"><div><div className="admin-eyebrow">COMMERCE</div><h1 className="admin-page-title">Discounts.</h1><p className="admin-page-copy">Create controlled offers and monitor redemption activity.</p></div></div><DiscountManager items={items.map((item) => ({ ...item, value: item.value.toString(), minimumPurchase: item.minimumPurchase?.toString() ?? null, startsAt: item.startsAt?.toISOString() ?? null, expiresAt: item.expiresAt?.toISOString() ?? null }))}/></>;
}
