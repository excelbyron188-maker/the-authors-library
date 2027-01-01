import { AppError } from "./errors";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  const expectedOrigin = new URL(request.url).origin;

  if (origin && origin !== expectedOrigin) {
    throw new AppError("INVALID_ORIGIN", "Request origin is not allowed.", 403);
  }
  if (!origin && fetchSite === "cross-site") {
    throw new AppError("INVALID_ORIGIN", "Cross-site requests are not allowed.", 403);
  }
}
