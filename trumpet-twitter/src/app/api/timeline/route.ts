import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";
import { getTimeline } from "@/lib/service";

export const runtime = "nodejs";

export const GET = apiHandler(async (request) => {
  const db = await getDb();
  const userId = await requireUserId(db, request);
  const items = await getTimeline(db, userId);
  return NextResponse.json({ items });
});
