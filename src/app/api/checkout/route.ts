import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { createCheckout } from "@/lib/services/checkout";
import { checkoutSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { apiError } from "@/lib/security/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = checkoutSchema.parse(await request.json());
    const checkout = await createCheckout({
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
      items: body.items,
      discountCode: body.discountCode,
    });
    return NextResponse.json({ data: checkout }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiError(error); }
}
