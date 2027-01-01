import "server-only";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/security/errors";
import { initializeFlutterwavePayment, newOrderReference } from "@/lib/payments/flutterwave";

function money(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function releaseExpiredDiscountReservations() {
  const expired = await prisma.discountRedemption.findMany({
    where: { status: "RESERVED", reservedUntil: { lte: new Date() } },
    select: { id: true, discountCodeId: true, orderId: true },
    take: 100,
  });
  for (const reservation of expired) {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.discountRedemption.updateMany({ where: { id: reservation.id, status: "RESERVED" }, data: { status: "RELEASED", releasedAt: new Date(), reservedUntil: null } });
      if (changed.count) {
        await tx.discountCode.update({ where: { id: reservation.discountCodeId }, data: { redeemedCount: { decrement: 1 } } });
        await tx.order.updateMany({ where: { id: reservation.orderId, status: "PENDING" }, data: { status: "CANCELLED", cancelledAt: new Date() } });
        await tx.payment.updateMany({ where: { orderId: reservation.orderId, status: { in: ["INITIALIZED", "PENDING"] } }, data: { status: "FAILED" } });
      }
    });
  }
}

export async function createCheckout(input: {
  user: { id: string; email: string; firstName: string; lastName: string };
  items: Array<{ type: "BOOK" | "BUNDLE"; id: string }>;
  discountCode?: string;
}) {
  await releaseExpiredDiscountReservations();
  const uniqueKeys = input.items.map((item) => `${item.type}:${item.id}`);
  if (new Set(uniqueKeys).size !== uniqueKeys.length) throw new AppError("DUPLICATE_ITEMS", "Remove duplicate items before checkout.");

  const lineItems: Array<{ type: "BOOK" | "BUNDLE"; id: string; title: string; price: number; bookIds: string[] }> = [];
  for (const item of input.items) {
    if (item.type === "BOOK") {
      const book = await prisma.book.findFirst({ where: { id: item.id, status: "PUBLISHED" }, select: { id: true, title: true, price: true, currency: true } });
      if (!book) throw new AppError("ITEM_UNAVAILABLE", "One of the selected books is no longer available.", 409);
      if (await prisma.bookEntitlement.findFirst({ where: { userId: input.user.id, bookId: book.id, revokedAt: null } })) {
        throw new AppError("ALREADY_OWNED", `You already own “${book.title}”.`, 409);
      }
      lineItems.push({ type: "BOOK", id: book.id, title: book.title, price: Number(book.price), bookIds: [book.id] });
    } else {
      const bundle = await prisma.bundle.findFirst({
        where: { id: item.id, status: "PUBLISHED", books: { some: { book: { status: "PUBLISHED" } } } },
        include: { books: { where: { book: { status: "PUBLISHED" } }, select: { bookId: true } } },
      });
      if (!bundle) throw new AppError("ITEM_UNAVAILABLE", "One of the selected bundles is no longer available.", 409);
      const bookIds = bundle.books.map((book) => book.bookId);
      const alreadyOwned = await prisma.bookEntitlement.count({ where: { userId: input.user.id, bookId: { in: bookIds }, revokedAt: null } });
      if (alreadyOwned === bookIds.length) throw new AppError("ALREADY_OWNED", `You already own every book in “${bundle.name}”.`, 409);
      if (alreadyOwned > 0) throw new AppError("BUNDLE_PARTIALLY_OWNED", `You already own part of “${bundle.name}”. Remove the bundle to avoid paying twice for books in your library.`, 409);
      lineItems.push({ type: "BUNDLE", id: bundle.id, title: bundle.name, price: Number(bundle.price), bookIds });
    }
  }

  const currency = (process.env.FLW_CURRENCY ?? "NGN").toUpperCase();
  const catalogCurrency = await Promise.all(input.items.map(async (item) => {
    if (item.type === "BOOK") return (await prisma.book.findUnique({ where: { id: item.id }, select: { currency: true } }))?.currency;
    return (await prisma.bundle.findUnique({ where: { id: item.id }, select: { currency: true } }))?.currency;
  }));
  if (catalogCurrency.some((value) => value !== currency)) throw new AppError("CURRENCY_UNSUPPORTED", `The catalogue currency must match configured payment currency (${currency}).`, 409);

  const subtotal = money(lineItems.reduce((sum, item) => sum + item.price, 0));
  let discountAmount = 0;
  let discount: { id: string; type: "PERCENTAGE" | "FIXED"; value: number; eligibleAmount: number; maxRedemptions: number | null; maxPerUser: number | null } | null = null;

  if (input.discountCode) {
    const code = await prisma.discountCode.findUnique({
      where: { code: input.discountCode.toUpperCase() },
      include: { books: true, bundles: true },
    });
    const now = new Date();
    if (!code || !code.isActive || (code.startsAt && code.startsAt > now) || (code.expiresAt && code.expiresAt < now)) {
      throw new AppError("INVALID_DISCOUNT", "This discount code is invalid or expired.", 400);
    }
    if (code.currency && code.currency !== currency) throw new AppError("INVALID_DISCOUNT", "This discount code is not valid for this currency.", 400);
    if (code.minimumPurchase && subtotal < Number(code.minimumPurchase)) throw new AppError("MINIMUM_PURCHASE", "Your order does not meet the minimum purchase for this code.", 400);
    const bookLinks = new Set(code.books.map((entry) => entry.bookId));
    const bundleLinks = new Set(code.bundles.map((entry) => entry.bundleId));
    const restricted = bookLinks.size > 0 || bundleLinks.size > 0;
    const eligibleAmount = lineItems.reduce((sum, item) => {
      const eligible = !restricted || (item.type === "BOOK" ? bookLinks.has(item.id) : bundleLinks.has(item.id));
      return sum + (eligible ? item.price : 0);
    }, 0);
    if (eligibleAmount <= 0) throw new AppError("DISCOUNT_NOT_APPLICABLE", "This code does not apply to the selected items.", 400);
    const perUser = await prisma.discountRedemption.count({ where: { discountCodeId: code.id, userId: input.user.id, status: { in: ["RESERVED", "REDEEMED"] } } });
    if (code.maxRedemptionsPerUser !== null && perUser >= code.maxRedemptionsPerUser) throw new AppError("DISCOUNT_LIMIT_REACHED", "You have already used this discount the maximum number of times.", 409);
    if (code.maxRedemptions !== null && code.redeemedCount >= code.maxRedemptions) throw new AppError("DISCOUNT_LIMIT_REACHED", "This discount code has reached its usage limit.", 409);
    const value = Number(code.value);
    discountAmount = code.type === "PERCENTAGE" ? eligibleAmount * Math.min(value, 100) / 100 : Math.min(value, eligibleAmount);
    discountAmount = money(discountAmount);
    discount = { id: code.id, type: code.type, value, eligibleAmount, maxRedemptions: code.maxRedemptions, maxPerUser: code.maxRedemptionsPerUser };
  }

  const total = money(Math.max(0, subtotal - discountAmount));
  if (total <= 0) throw new AppError("INVALID_TOTAL", "The final order total must be greater than zero.", 400);
  const reference = newOrderReference();
  const order = await prisma.$transaction(async (tx) => {
    if (discount) {
      const updated = discount.maxRedemptions === null
        ? await tx.discountCode.updateMany({ where: { id: discount.id, isActive: true }, data: { redeemedCount: { increment: 1 } } })
        : await tx.discountCode.updateMany({ where: { id: discount.id, isActive: true, redeemedCount: { lt: discount.maxRedemptions } }, data: { redeemedCount: { increment: 1 } } });
      if (updated.count !== 1) throw new AppError("DISCOUNT_LIMIT_REACHED", "This discount code has just reached its usage limit. Please retry without it.", 409);
    }
    const created = await tx.order.create({
      data: {
        reference,
        userId: input.user.id,
        subtotal,
        discountAmount,
        total,
        currency,
        discountCodeId: discount?.id,
        items: { create: lineItems.map((item) => ({
          itemType: item.type,
          titleSnapshot: item.title,
          unitPrice: item.price,
          quantity: 1,
          lineTotal: item.price,
          includedBookIds: item.bookIds,
          bookId: item.type === "BOOK" ? item.id : null,
          bundleId: item.type === "BUNDLE" ? item.id : null,
        })) },
      },
    });
    if (discount) {
      await tx.discountRedemption.create({
        data: { discountCodeId: discount.id, userId: input.user.id, orderId: created.id, amount: discountAmount, status: "RESERVED", reservedUntil: new Date(Date.now() + 20 * 60 * 1000) },
      });
    }
    await tx.payment.create({ data: { orderId: created.id, amount: total, currency, status: "INITIALIZED", provider: "FLUTTERWAVE", providerReference: reference } });
    return created;
  });

  try {
    const checkoutUrl = await initializeFlutterwavePayment({
      reference,
      amount: total.toFixed(2),
      currency,
      email: input.user.email,
      name: `${input.user.firstName} ${input.user.lastName}`,
      orderId: order.id,
    });
    await prisma.payment.updateMany({ where: { orderId: order.id }, data: { checkoutUrl, status: "PENDING" } });
    return { orderId: order.id, reference, amount: total, currency, checkoutUrl };
  } catch (error) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
      await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: "FAILED" } });
      if (discount) {
        const released = await tx.discountRedemption.updateMany({ where: { orderId: order.id, status: "RESERVED" }, data: { status: "RELEASED", releasedAt: new Date(), reservedUntil: null } });
        if (released.count) await tx.discountCode.update({ where: { id: discount.id }, data: { redeemedCount: { decrement: 1 } } });
      }
    });
    throw error;
  }
}
