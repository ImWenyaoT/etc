import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { addScore, createScoreSchema, listScores } from "@/lib/scores";

export const runtime = "nodejs";

export async function GET() {
  try {
    const db = await getDb();
    const items = await listScores(db);
    return NextResponse.json({ items });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: { message: "暂时无法读取排行榜，请稍后再试。" } },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: { message: "提交内容有误，请检查。" } },
      { status: 400 },
    );
  }

  const parsed = createScoreSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { message: "昵称或得分格式有误。" } },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    const saved = await addScore(db, parsed.data);
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: { message: "保存失败，请稍后再试。" } },
      { status: 500 },
    );
  }
}
