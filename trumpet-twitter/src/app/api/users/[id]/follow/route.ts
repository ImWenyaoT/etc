import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";
import { setFollow } from "@/lib/service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export const POST = apiHandler<Params>(async (request, { params }) => {
  const db = await getDb();
  const viewerId = await requireUserId(db, request);
  const { id } = await params;
  const user = await setFollow(db, viewerId, id, true);
  return NextResponse.json({ user });
});

export const DELETE = apiHandler<Params>(async (request, { params }) => {
  const db = await getDb();
  const viewerId = await requireUserId(db, request);
  const { id } = await params;
  const user = await setFollow(db, viewerId, id, false);
  return NextResponse.json({ user });
});
