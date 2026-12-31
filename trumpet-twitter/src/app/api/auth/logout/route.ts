import { NextResponse } from "next/server";
import { clearSessionCookie, deleteSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";

export const runtime = "nodejs";

export const POST = apiHandler(async (request) => {
  await deleteSession(await getDb(), request.cookies.get("session_id")?.value);
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);
  return response;
});
