import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";
import { getUserById } from "@/lib/service";

export const runtime = "nodejs";

export const GET = apiHandler(async (request) => {
  const db = await getDb();
  const userId = await getSessionUserId(db, request);
  const user = userId ? await getUserById(db, userId, userId) : null;
  return NextResponse.json({ user });
});
