import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler, parseJson } from "@/lib/http";
import { loginSchema } from "@/lib/schemas";
import { login } from "@/lib/service";

export const runtime = "nodejs";

export const POST = apiHandler(async (request) => {
  const input = await parseJson(request, loginSchema);
  const { user, token } = await login(await getDb(), input);
  const response = NextResponse.json({ user });
  setSessionCookie(response, token);
  return response;
});
