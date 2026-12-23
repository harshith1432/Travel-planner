import { z, type ZodType } from "zod";

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue.path.join(".");
  throw new HttpError(400, field ? `${field}: ${issue.message}` : issue.message);
}

export { z };
