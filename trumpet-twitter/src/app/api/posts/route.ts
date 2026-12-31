import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { apiHandler, parseJson } from "@/lib/http";
import { createPostSchema } from "@/lib/schemas";
import { createPost } from "@/lib/service";

export const runtime = "nodejs";

export const POST = apiHandler(async (request) => {
  const db = await getDb();
  const userId = await requireUserId(db, request);
  const input = await parseJson(request, createPostSchema);
  const post = await createPost(db, userId, input);
  return NextResponse.json({ post }, { status: 201 });
});
