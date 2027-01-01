import { getSessionUser } from "@/lib/auth/session";
import { PaymentReturnClient } from "@/components/store/payment-return-client";

export default async function PaymentReturnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, user] = await Promise.all([searchParams, getSessionUser()]);
  const transactionId = typeof params.transaction_id === "string" ? params.transaction_id : typeof params.id === "string" ? params.id : "";
  const providerStatus = typeof params.status === "string" ? params.status : "";
  return <PaymentReturnClient transactionId={transactionId} providerStatus={providerStatus} signedIn={Boolean(user?.emailVerifiedAt)}/>;
}
