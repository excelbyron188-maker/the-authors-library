import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function apiError(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: issue?.message ?? "Please check the information you entered.",
          field: issue?.path.join(".") ?? null,
        },
      },
      { status: 400 },
    );
  }
  console.error("Unhandled API error", error instanceof Error ? error.message : "Unknown error");
  return Response.json(
    { error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}
