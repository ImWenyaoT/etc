import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler, parseJson } from "@/lib/http";
import { registerSchema } from "@/lib/schemas";
import { register } from "@/lib/service";

export const runtime = "nodejs";

export const POST = apiHandler(async (request) => {
  const input = await parseJson(request, registerSchema);
  const { user, token } = await register(await getDb(), input);
  const response = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(response, token);
  return response;
});
