import type { z } from "zod";
import { createSession, hashPassword, verifyPassword } from "./auth";
import type { QueryExecutor } from "./db";
import { HttpError } from "./http";
import type {
  Post,
  User,
  createPostSchema,
  loginSchema,
  registerSchema,
} from "./schemas";
import { uuidSchema } from "./schemas";

type UserRow = {
  id: string;
  handle: string;
  display_name: string;
  created_at: Date | string;
  follower_count: string | number;
  following_count: string | number;
  followed_by_me: boolean;
};

type PostRow = {
  id: string;
  body: string;
  created_at: Date | string;
  author_id: string;
  author_handle: string;
  author_display_name: string;
  like_count: string | number;
  liked_by_me: boolean;
};

const toIso = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : value;

const mapUser = (row: UserRow): User => ({
  id: row.id,
  handle: row.handle,
  displayName: row.display_name,
  createdAt: toIso(row.created_at),
  followerCount: Number(row.follower_count),
  followingCount: Number(row.following_count),
  followedByMe: row.followed_by_me,
});

const mapPost = (row: PostRow): Post => ({
  id: row.id,
  body: row.body,
  createdAt: toIso(row.created_at),
  author: {
    id: row.author_id,
    handle: row.author_handle,
    displayName: row.author_display_name,
  },
  likeCount: Number(row.like_count),
  likedByMe: row.liked_by_me,
});

const USER_SELECT = `
  SELECT u.id, u.handle, u.display_name, u.created_at,
    (SELECT count(*) FROM follows WHERE following_id = u.id) AS follower_count,
    (SELECT count(*) FROM follows WHERE follower_id = u.id) AS following_count,
    EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) AS followed_by_me
  FROM users u`;

const POST_SELECT = `
  SELECT p.id, p.body, p.created_at,
    u.id AS author_id, u.handle AS author_handle, u.display_name AS author_display_name,
    (SELECT count(*) FROM likes WHERE post_id = p.id) AS like_count,
    EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = $1) AS liked_by_me
  FROM posts p
  JOIN users u ON u.id = p.author_id`;

function assertUuid(id: string, message: string): void {
  if (!uuidSchema.safeParse(id).success) {
    throw new HttpError(400, message);
  }
}

export async function getUserById(
  db: QueryExecutor,
  id: string,
  viewerId: string | null,
): Promise<User | null> {
  const { rows } = await db.query<UserRow>(`${USER_SELECT} WHERE u.id = $2`, [
    viewerId,
    id,
  ]);
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getUserByHandle(
  db: QueryExecutor,
  handle: string,
  viewerId: string | null,
): Promise<User | null> {
  const { rows } = await db.query<UserRow>(
    `${USER_SELECT} WHERE u.handle = $2`,
    [viewerId, handle.toLowerCase()],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function register(
  db: QueryExecutor,
  input: z.infer<typeof registerSchema>,
): Promise<{ user: User; token: string }> {
  const passwordHash = await hashPassword(input.password);
  try {
    const { rows } = await db.query<{ id: string }>(
      `INSERT INTO users (handle, display_name, password_hash)
       VALUES ($1, $2, $3) RETURNING id`,
      [input.handle, input.displayName, passwordHash],
    );
    const id = rows[0]!.id;
    const token = await createSession(db, id);
    const user = await getUserById(db, id, id);
    return { user: user!, token };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new HttpError(409, "账号已被使用，请换一个");
    }
    throw error;
  }
}

export async function login(
  db: QueryExecutor,
  input: z.infer<typeof loginSchema>,
): Promise<{ user: User; token: string }> {
  const { rows } = await db.query<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE handle = $1",
    [input.handle],
  );
  const row = rows[0];
  if (!row || !(await verifyPassword(input.password, row.password_hash))) {
    throw new HttpError(401, "账号或密码不正确");
  }
  const token = await createSession(db, row.id);
  const user = await getUserById(db, row.id, row.id);
  return { user: user!, token };
}

export async function getTimeline(
  db: QueryExecutor,
  viewerId: string,
): Promise<Post[]> {
  const { rows } = await db.query<PostRow>(
    `${POST_SELECT}
     WHERE p.author_id = $1
        OR EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = p.author_id)
     ORDER BY p.created_at DESC
     LIMIT 50`,
    [viewerId],
  );
  return rows.map(mapPost);
}

export async function getUserProfile(
  db: QueryExecutor,
  handle: string,
  viewerId: string | null,
): Promise<{ user: User; posts: Post[] }> {
  const user = await getUserByHandle(db, handle, viewerId);
  if (!user) throw new HttpError(404, "用户不存在");
  const { rows } = await db.query<PostRow>(
    `${POST_SELECT} WHERE p.author_id = $2 ORDER BY p.created_at DESC LIMIT 50`,
    [viewerId, user.id],
  );
  return { user, posts: rows.map(mapPost) };
}

export async function createPost(
  db: QueryExecutor,
  authorId: string,
  input: z.infer<typeof createPostSchema>,
): Promise<Post> {
  const { rows: inserted } = await db.query<{ id: string }>(
    "INSERT INTO posts (author_id, body) VALUES ($1, $2) RETURNING id",
    [authorId, input.body],
  );
  const { rows } = await db.query<PostRow>(`${POST_SELECT} WHERE p.id = $2`, [
    authorId,
    inserted[0]!.id,
  ]);
  return mapPost(rows[0]!);
}

export async function setLike(
  db: QueryExecutor,
  viewerId: string,
  postId: string,
  liked: boolean,
): Promise<Post> {
  assertUuid(postId, "帖子不存在");
  const { rows: exists } = await db.query<{ id: string }>(
    "SELECT id FROM posts WHERE id = $1",
    [postId],
  );
  if (!exists[0]) throw new HttpError(404, "帖子不存在");

  if (liked) {
    await db.query(
      "INSERT INTO likes (user_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [viewerId, postId],
    );
  } else {
    await db.query("DELETE FROM likes WHERE user_id = $1 AND post_id = $2", [
      viewerId,
      postId,
    ]);
  }

  const { rows } = await db.query<PostRow>(`${POST_SELECT} WHERE p.id = $2`, [
    viewerId,
    postId,
  ]);
  return mapPost(rows[0]!);
}

export async function setFollow(
  db: QueryExecutor,
  viewerId: string,
  targetId: string,
  follow: boolean,
): Promise<User> {
  assertUuid(targetId, "用户不存在");
  if (viewerId === targetId) {
    throw new HttpError(400, "不能关注自己");
  }
  const existing = await getUserById(db, targetId, viewerId);
  if (!existing) throw new HttpError(404, "用户不存在");

  if (follow) {
    await db.query(
      "INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [viewerId, targetId],
    );
  } else {
    await db.query(
      "DELETE FROM follows WHERE follower_id = $1 AND following_id = $2",
      [viewerId, targetId],
    );
  }

  return (await getUserById(db, targetId, viewerId))!;
}
