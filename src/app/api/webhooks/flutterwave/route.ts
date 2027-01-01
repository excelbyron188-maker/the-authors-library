import { NextResponse } from "next/server";
import { constantTimeEqual, sha256 } from "@/lib/security/crypto";
import { verifyFlutterwaveTransaction, fulfilVerifiedTransaction } from "@/lib/payments/flutterwave";
import { apiError, AppError } from "@/lib/security/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const secretHash = process.env.FLW_SECRET_HASH;
    if (!secretHash) throw new AppError("WEBHOOK_NOT_CONFIGURED", "Payment webhook is not configured.", 503);
    const receivedHash = request.headers.get("verif-hash") ?? "";
    if (!constantTimeEqual(receivedHash, secretHash)) throw new AppError("INVALID_WEBHOOK_SIGNATURE", "Webhook signature is invalid.", 401);

    const rawBody = await request.text();
    if (rawBody.length > 256_000) throw new AppError("WEBHOOK_TOO_LARGE", "Webhook payload is too large.", 413);
    const payload = JSON.parse(rawBody) as { event?: string; data?: { id?: string | number; status?: string } };
    const transactionId = payload.data?.id;
    if (!transactionId) throw new AppError("INVALID_WEBHOOK", "Webhook transaction ID is missing.", 400);

    const transaction = await verifyFlutterwaveTransaction(transactionId);
    if (transaction.status.toLowerCase() !== "successful") {
      return NextResponse.json({ data: { received: true, status: "not-successful" } });
    }
    const outcome = await fulfilVerifiedTransaction(transaction, { webhookEventId: `webhook:${transactionId}:${sha256(rawBody).slice(0, 12)}` });
    return NextResponse.json({ data: { received: true, status: outcome.status } });
  } catch (error) {
    return apiError(error);
  }
}
