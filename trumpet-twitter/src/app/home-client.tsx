"use client";

import { useCallback, useEffect, useState } from "react";
import type { Post, User } from "@/lib/schemas";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  const res = await fetch(`/api${path}`, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers,
  });
  if (res.status === 204) return undefined as T;
  const data = (await res.json()) as { error?: { message?: string } } & T;
  if (!res.ok) throw new Error(data.error?.message ?? "请求失败");
  return data;
}

async function fetchSession(): Promise<{ user: User | null; posts: Post[] }> {
  const me = await api<{ user: User | null }>("/me");
  if (!me.user) return { user: null, posts: [] };
  const feed = await api<{ items: Post[] }>("/timeline");
  return { user: me.user, posts: feed.items };
}

export default function HomeClient() {
  const [viewer, setViewer] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");

  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState("");
  const [searchHandle, setSearchHandle] = useState("");
  const [profile, setProfile] = useState<{ user: User; posts: Post[] } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const loadSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchSession();
      setViewer(next.user);
      setPosts(next.posts);
      if (!next.user) setProfile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchSession()
      .then((next) => {
        if (!active) return;
        setViewer(next.user);
        setPosts(next.posts);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "加载失败");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const path = authMode === "login" ? "/auth/login" : "/auth/register";
      const body =
        authMode === "login"
          ? { handle, password }
          : { handle, displayName, password };
      await api<{ user: User }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setPassword("");
      await loadSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePost = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !draft.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { post } = await api<{ post: Post }>("/posts", {
        method: "POST",
        body: JSON.stringify({ body: draft }),
      });
      setDraft("");
      setPosts((prev) => [post, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布失败");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLike = async (post: Post) => {
    setError(null);
    try {
      const { post: updated } = await api<{ post: Post }>(
        `/posts/${post.id}/like`,
        { method: post.likedByMe ? "DELETE" : "POST" },
      );
      const patch = (list: Post[]) =>
        list.map((item) => (item.id === updated.id ? updated : item));
      setPosts(patch);
      setProfile((curr) =>
        curr ? { ...curr, posts: patch(curr.posts) } : null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "点赞失败");
    }
  };

  const openProfile = async (targetHandle: string) => {
    const clean = targetHandle.trim().replace(/^@/, "");
    if (!clean) return;
    setError(null);
    try {
      const data = await api<{ user: User; posts: Post[] }>(
        `/users/${encodeURIComponent(clean)}`,
      );
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "未找到该用户");
    }
  };

  const handleToggleFollow = async (target: User) => {
    setError(null);
    try {
      const { user: updated } = await api<{ user: User }>(
        `/users/${target.id}/follow`,
        { method: target.followedByMe ? "DELETE" : "POST" },
      );
      setProfile((curr) => (curr ? { ...curr, user: updated } : null));
      const feed = await api<{ items: Post[] }>("/timeline");
      setPosts(feed.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "关注操作失败");
    }
  };

  const handleLogout = async () => {
    await api<void>("/auth/logout", { method: "POST" });
    setViewer(null);
    setPosts([]);
    setProfile(null);
  };

  if (loading) {
    return (
      <main
        role="status"
        className="flex min-h-svh items-center justify-center"
      >
        加载中...
      </main>
    );
  }

  if (!viewer) {
    return (
      <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-4">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h1 className="text-2xl font-bold">Trumpet</h1>
          <p className="mt-1 text-sm text-slate-500">
            {authMode === "login" ? "登录你的账号" : "创建一个新账号"}
          </p>

          <form
            onSubmit={(e) => void handleAuth(e)}
            className="mt-5 flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <label htmlFor="handle" className="text-sm font-medium">
                账号
              </label>
              <input
                id="handle"
                name="handle"
                type="text"
                required
                minLength={3}
                maxLength={20}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>

            {authMode === "register" && (
              <div className="flex flex-col gap-1">
                <label htmlFor="displayName" className="text-sm font-medium">
                  昵称
                </label>
                <input
                  id="displayName"
                  name="displayName"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="password" className="text-sm font-medium">
                密码
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={
                  authMode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {authMode === "login" ? "登录" : "注册"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setAuthMode((m) => (m === "login" ? "register" : "login"));
              setError(null);
            }}
            className="mt-4 text-sm text-blue-600 hover:underline"
          >
            {authMode === "login" ? "没有账号？去注册" : "已有账号？去登录"}
          </button>
        </section>
      </main>
    );
  }

  const shownPosts = profile ? profile.posts : posts;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setProfile(null)}
            className="text-xl font-bold hover:text-blue-600"
          >
            Trumpet
          </button>
          <span className="text-sm text-slate-500">@{viewer.handle}</span>
        </div>

        <div className="flex items-center gap-2">
          <search>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void openProfile(searchHandle);
              }}
              className="flex gap-1.5"
            >
              <label htmlFor="find-user" className="sr-only">
                查找用户账号
              </label>
              <input
                id="find-user"
                name="handle"
                type="search"
                placeholder="查找 @账号"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={searchHandle}
                onChange={(e) => setSearchHandle(e.target.value)}
                className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
              >
                查看
              </button>
            </form>
          </search>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          >
            退出
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {error}
        </p>
      )}

      {profile ? (
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => setProfile(null)}
                className="mb-2 text-xs text-blue-600 hover:underline"
              >
                ← 返回时间线
              </button>
              <h1 className="text-xl font-bold">{profile.user.displayName}</h1>
              <p className="text-sm text-slate-500">@{profile.user.handle}</p>
              <p className="mt-2 text-xs text-slate-600">
                粉丝 {profile.user.followerCount} · 关注{" "}
                {profile.user.followingCount}
              </p>
            </div>
            {viewer.id !== profile.user.id && (
              <button
                type="button"
                onClick={() => void handleToggleFollow(profile.user)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                {profile.user.followedByMe ? "取消关注" : "关注"}
              </button>
            )}
          </div>
        </section>
      ) : (
        <form
          onSubmit={(e) => void handleCreatePost(e)}
          className="mb-6 rounded-xl border border-slate-200 bg-white p-4"
        >
          <label htmlFor="post-body" className="sr-only">
            发布新帖子
          </label>
          <textarea
            id="post-body"
            name="body"
            rows={3}
            maxLength={280}
            required
            placeholder="分享此刻的想法..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full resize-y rounded-lg border border-slate-200 p-2.5 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">{draft.length}/280</span>
            <button
              type="submit"
              disabled={busy || !draft.trim()}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-40"
            >
              发布
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        {shownPosts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            暂无帖子
          </p>
        ) : (
          shownPosts.map((post) => (
            <article
              key={post.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => void openProfile(post.author.handle)}
                  className="font-medium text-slate-900 hover:underline"
                >
                  {post.author.displayName}{" "}
                  <span className="font-normal text-slate-500">
                    @{post.author.handle}
                  </span>
                </button>
                <time dateTime={post.createdAt}>
                  {new Date(post.createdAt).toLocaleString("zh-CN")}
                </time>
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{post.body}</p>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => void handleToggleLike(post)}
                  className={`rounded-md border px-2.5 py-1 text-xs ${
                    post.likedByMe
                      ? "border-rose-300 bg-rose-50 text-rose-600"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {post.likedByMe ? "已赞" : "点赞"} · {post.likeCount}
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
