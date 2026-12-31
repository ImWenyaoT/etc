import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";
import { getUserProfile } from "@/lib/service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** GET /api/users/[handle] returns the user profile and their latest posts. */
export const GET = apiHandler<Params>(async (request, { params }) => {
  const db = await getDb();
  const viewerId = await getSessionUserId(db, request);
  const { id: handle } = await params;
  const data = await getUserProfile(db, handle, viewerId);
  return NextResponse.json(data);
});
