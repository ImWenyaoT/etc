import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest, NextResponse } from "next/server";
import type { QueryExecutor } from "./db";
import { HttpError } from "./http";
import { uuidSchema } from "./schemas";

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = "session_id";
const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const derived = (await scryptAsync(
    password,
    salt,
    expected.length,
  )) as Buffer;
  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  );
}

export async function createSession(
  db: QueryExecutor,
  userId: string,
): Promise<string> {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  const { rows } = await db.query<{ id: string }>(
    "INSERT INTO sessions (user_id, expires_at) VALUES ($1, $2) RETURNING id",
    [userId, expiresAt.toISOString()],
  );
  return rows[0]!.id;
}

export async function deleteSession(
  db: QueryExecutor,
  sessionId: string | undefined,
): Promise<void> {
  if (!sessionId || !uuidSchema.safeParse(sessionId).success) return;
  await db.query("DELETE FROM sessions WHERE id = $1", [sessionId]);
}

export async function getSessionUserId(
  db: QueryExecutor,
  request: NextRequest,
): Promise<string | null> {
  const sid = request.cookies.get(SESSION_COOKIE)?.value;
  if (!sid || !uuidSchema.safeParse(sid).success) return null;
  const { rows } = await db.query<{ user_id: string }>(
    "SELECT user_id FROM sessions WHERE id = $1 AND expires_at > now()",
    [sid],
  );
  return rows[0]?.user_id ?? null;
}

export async function requireUserId(
  db: QueryExecutor,
  request: NextRequest,
): Promise<string> {
  const id = await getSessionUserId(db, request);
  if (!id) throw new HttpError(401, "请先登录");
  return id;
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 0,
  });
}
