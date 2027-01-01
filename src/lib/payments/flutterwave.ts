import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/services/audit";

const FLW_BASE = "https://api.flutterwave.com/v3";

type FlutterwaveTransaction = {
  id: number | string;
  tx_ref: string;
  status: string;
  amount: number | string;
  currency: string;
  customer?: { email?: string };
};

function getSecret() {
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) throw new AppError("PAYMENTS_NOT_CONFIGURED", "Payments are not configured yet.", 503);
  return secret;
}

async function flutterwaveRequest(path: string, init: RequestInit) {
  const response = await fetch(`${FLW_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${getSecret()}`, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  const body = await response.json().catch(() => null) as { status?: string; message?: string; data?: unknown } | null;
  if (!response.ok || body?.status !== "success") {
    console.error("Flutterwave API error", { status: response.status, message: body?.message ?? "No message" });
    throw new AppError("PAYMENT_PROVIDER_ERROR", "The payment provider could not process this request. Please try again.", 502);
  }
  return body;
}

export async function initializeFlutterwavePayment(input: {
  reference: string;
  amount: string;
  currency: string;
  email: string;
  name: string;
  orderId: string;
}) {
  const body = await flutterwaveRequest("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.reference,
      amount: input.amount,
      currency: input.currency,
      redirect_url: new URL("/payment/return", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").toString(),
      customer: { email: input.email, name: input.name },
      customizations: {
        title: process.env.NEXT_PUBLIC_SITE_NAME ?? "The Author's Library",
        description: "Digital book purchase",
      },
      meta: { order_id: input.orderId },
    }),
  });
  const data = body.data as { link?: string } | undefined;
  if (!data?.link || !data.link.startsWith("https://")) throw new AppError("PAYMENT_LINK_MISSING", "The payment provider did not return a valid checkout link.", 502);
  return data.link;
}

export async function verifyFlutterwaveTransaction(transactionId: string | number): Promise<FlutterwaveTransaction> {
  if (!/^\d{1,30}$/.test(String(transactionId))) throw new AppError("INVALID_TRANSACTION", "Invalid payment transaction reference.", 400);
  const body = await flutterwaveRequest(`/transactions/${encodeURIComponent(String(transactionId))}/verify`, { method: "GET" });
  const transaction = body.data as FlutterwaveTransaction | undefined;
  if (!transaction?.id || !transaction.tx_ref) throw new AppError("PAYMENT_VERIFICATION_FAILED", "The payment could not be verified.", 502);
  return transaction;
}

export async function fulfilVerifiedTransaction(transaction: FlutterwaveTransaction, options?: { expectedUserId?: string; webhookEventId?: string }) {
  if (transaction.status.toLowerCase() !== "successful") {
    throw new AppError("PAYMENT_NOT_SUCCESSFUL", "This payment has not been completed successfully.", 409);
  }

  const order = await prisma.order.findUnique({
    where: { reference: transaction.tx_ref },
    include: { user: { select: { id: true, email: true } }, items: true },
  });
  if (!order) throw new AppError("ORDER_NOT_FOUND", "The order associated with this payment was not found.", 404);
  if (options?.expectedUserId && order.userId !== options.expectedUserId) throw new AppError("ORDER_NOT_FOUND", "The order associated with this payment was not found.", 404);
  if (transaction.currency.toUpperCase() !== order.currency) throw new AppError("PAYMENT_CURRENCY_MISMATCH", "The payment currency does not match this order.", 409);
  const paidAmount = Number(transaction.amount);
  const expectedAmount = Number(order.total);
  if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - expectedAmount) > 0.01) {
    await writeAudit({ action: "PAYMENT_AMOUNT_MISMATCH", entityType: "Order", entityId: order.id, metadata: { expectedAmount, currency: order.currency } });
    throw new AppError("PAYMENT_AMOUNT_MISMATCH", "The verified payment amount does not match the order. Contact support.", 409);
  }

  const transactionId = String(transaction.id);
  const webhookEventId = options?.webhookEventId ?? `verify:${transactionId}`;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: { provider: "FLUTTERWAVE", providerEventId: webhookEventId, payloadHash: "0".repeat(64), processedAt: new Date() },
      });

      const currentOrder = await tx.order.findUnique({ where: { id: order.id }, include: { items: true } });
      if (!currentOrder) throw new AppError("ORDER_NOT_FOUND", "Order not found.", 404);
      if (currentOrder.status === "PAID") {
        const existingPayment = await tx.payment.findFirst({ where: { orderId: currentOrder.id, providerTransactionId: transactionId } });
        if (!existingPayment) throw new AppError("ORDER_ALREADY_PAID", "This order has already been paid using another transaction.", 409);
        return;
      }
      if (currentOrder.status !== "PENDING") throw new AppError("ORDER_NOT_PAYABLE", "This order can no longer be paid.", 409);

      const payment = await tx.payment.findFirst({ where: { orderId: currentOrder.id, provider: "FLUTTERWAVE" }, orderBy: { createdAt: "desc" } });
      if (!payment) throw new AppError("PAYMENT_RECORD_MISSING", "Payment record not found.", 409);
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "SUCCESSFUL", providerTransactionId: transactionId, providerReference: transaction.tx_ref, verifiedAt: new Date(), rawStatus: transaction.status },
      });
      await tx.order.update({ where: { id: currentOrder.id }, data: { status: "PAID", paidAt: new Date() } });

      const orderItems = await tx.orderItem.findMany({ where: { orderId: currentOrder.id }, select: { includedBookIds: true } });
      const bookIds = new Set<string>();
      for (const item of orderItems) item.includedBookIds.forEach((bookId) => bookIds.add(bookId));
      const ids = [...bookIds];
      if (ids.length) {
        await tx.bookEntitlement.createMany({ data: ids.map((bookId) => ({ userId: currentOrder.userId, bookId, orderId: currentOrder.id })), skipDuplicates: true });
        await tx.libraryItem.createMany({ data: ids.map((bookId) => ({ userId: currentOrder.userId, bookId })), skipDuplicates: true });
      }
      if (currentOrder.discountCodeId) {
        await tx.discountRedemption.updateMany({
          where: { discountCodeId: currentOrder.discountCodeId, orderId: currentOrder.id, status: "RESERVED" },
          data: { status: "REDEEMED", redeemedAt: new Date(), reservedUntil: null },
        });
      }
      await tx.notification.create({
        data: { userId: currentOrder.userId, type: "PURCHASE", title: "Your books are ready", body: "Your purchase is confirmed and your library has been updated.", href: "/library" },
      });
      await tx.auditLog.create({
        data: { actorId: currentOrder.userId, action: "PAYMENT_FULFILLED", entityType: "Order", entityId: currentOrder.id, metadata: { provider: "FLUTTERWAVE", transactionId } },
      });
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const paid = await prisma.order.findUnique({ where: { id: order.id }, select: { status: true } });
      if (paid?.status === "PAID") return { status: "already-fulfilled" as const, orderId: order.id };
    }
    throw error;
  }
  return { status: "fulfilled" as const, orderId: order.id };
}

export function newOrderReference() {
  return `AL-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`;
}
