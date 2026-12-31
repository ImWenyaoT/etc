import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler } from "@/lib/http";
import { setLike } from "@/lib/service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export const POST = apiHandler<Params>(async (request, { params }) => {
  const db = await getDb();
  const userId = await requireUserId(db, request);
  const { id } = await params;
  const post = await setLike(db, userId, id, true);
  return NextResponse.json({ post });
});

export const DELETE = apiHandler<Params>(async (request, { params }) => {
  const db = await getDb();
  const userId = await requireUserId(db, request);
  const { id } = await params;
  const post = await setLike(db, userId, id, false);
  return NextResponse.json({ post });
});
