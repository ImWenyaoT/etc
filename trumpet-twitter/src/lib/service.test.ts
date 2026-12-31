import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initSchema } from "./db";
import {
  createPost,
  getTimeline,
  getUserProfile,
  login,
  register,
  setFollow,
  setLike,
} from "./service";

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await initSchema(db);
});

afterEach(async () => {
  await db.close();
});

describe("trumpet PostgreSQL service", () => {
  it("handles register, login, follow, timeline, and like", async () => {
    const alice = await register(db, {
      handle: "alice",
      displayName: "Alice",
      password: "password123",
    });
    const bob = await register(db, {
      handle: "bob",
      displayName: "Bob",
      password: "password123",
    });

    await expect(
      register(db, {
        handle: "alice",
        displayName: "Dup",
        password: "password123",
      }),
    ).rejects.toThrow("账号已被使用");

    const loggedIn = await login(db, {
      handle: "alice",
      password: "password123",
    });
    expect(loggedIn.user.id).toBe(alice.user.id);

    const bobPost = await createPost(db, bob.user.id, { body: "Hello PG!" });
    expect(await getTimeline(db, alice.user.id)).toHaveLength(0);

    const followed = await setFollow(db, alice.user.id, bob.user.id, true);
    expect(followed.followedByMe).toBe(true);
    expect(followed.followerCount).toBe(1);

    const feed = await getTimeline(db, alice.user.id);
    expect(feed.map((p) => p.id)).toEqual([bobPost.id]);

    const liked = await setLike(db, alice.user.id, bobPost.id, true);
    expect(liked.likeCount).toBe(1);
    expect(liked.likedByMe).toBe(true);

    const unliked = await setLike(db, alice.user.id, bobPost.id, false);
    expect(unliked.likeCount).toBe(0);
    expect(unliked.likedByMe).toBe(false);

    const profile = await getUserProfile(db, "bob", alice.user.id);
    expect(profile.user.handle).toBe("bob");
    expect(profile.posts).toHaveLength(1);
  });
});
