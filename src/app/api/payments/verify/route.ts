import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { verifyFlutterwaveTransaction, fulfilVerifiedTransaction } from "@/lib/payments/flutterwave";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

const schema = z.object({ transactionId: z.union([z.string(), z.number()]) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = schema.parse(await request.json());
    const transaction = await verifyFlutterwaveTransaction(body.transactionId);
    const result = await fulfilVerifiedTransaction(transaction, { expectedUserId: user.id });
    return NextResponse.json({ data: { message: "Payment verified.", ...result } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
