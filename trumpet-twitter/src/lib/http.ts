import { type NextRequest, NextResponse } from "next/server";
import type { z } from "zod";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function parseJson<T extends z.ZodType>(
  request: NextRequest,
  schema: T,
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new HttpError(400, "提交内容格式有误");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "参数有误");
  }
  return parsed.data;
}

export function apiHandler<C = unknown>(
  handler: (request: NextRequest, context: C) => Promise<Response>,
) {
  return async (request: NextRequest, context: C): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json(
          { error: { message: error.message } },
          { status: error.status },
        );
      }
      console.error(error);
      return NextResponse.json(
        { error: { message: "服务暂时不可用，请稍后再试" } },
        { status: 500 },
      );
    }
  };
}
