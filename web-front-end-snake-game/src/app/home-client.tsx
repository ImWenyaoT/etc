"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GRID_SIZE,
  TICK_MS,
  createGame,
  setDirection,
  stepGame,
  togglePause,
  type Direction,
  type GameState,
} from "@/game/snake";
import type { ScoreEntry } from "@/lib/scores";

const KEY_TO_DIR: Record<string, Direction> = {
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowDown: "down",
  s: "down",
  S: "down",
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
};

const STATUS_LABEL: Record<GameState["status"], string> = {
  idle: "按回车或点击开始",
  running: "游戏中",
  paused: "已暂停",
  "game-over": "本局结束",
};

function drawBoard(canvas: HTMLCanvasElement, state: GameState): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = canvas.width;
  const cell = size / state.gridSize;

  ctx.fillStyle = "#07110f";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(126, 242, 203, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= state.gridSize; i++) {
    const pos = Math.round(i * cell) + 0.5;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  ctx.fillStyle = "#ff6b5f";
  ctx.beginPath();
  ctx.arc(
    state.food.x * cell + cell / 2,
    state.food.y * cell + cell / 2,
    cell * 0.3,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  state.snake.forEach((part, index) => {
    const pad = 2;
    ctx.fillStyle = index === 0 ? "#7ef2cb" : "#15c986";
    ctx.fillRect(
      part.x * cell + pad,
      part.y * cell + pad,
      cell - pad * 2,
      cell - pad * 2,
    );
  });
}

export default function HomeClient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState<GameState>(() => createGame(GRID_SIZE));
  const stateRef = useRef(hud);

  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [name, setName] = useState("玩家");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const sync = useCallback((next: GameState) => {
    const prev = stateRef.current;
    stateRef.current = next;
    if (next.score !== prev.score || next.status !== prev.status) {
      setHud(next);
    }
  }, []);

  const fetchScores = useCallback(async () => {
    try {
      const res = await fetch("/api/scores", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as { items?: ScoreEntry[] };
      return Array.isArray(data.items) ? data.items : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchScores().then((items) => {
      if (active && items) setScores(items);
    });
    return () => {
      active = false;
    };
  }, [fetchScores]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement) {
        if (event.target.closest("input,textarea,select,[contenteditable]")) {
          return;
        }
        if (
          event.target.closest("button") &&
          (event.key === " " || event.key === "Enter")
        ) {
          return;
        }
      }
      const dir = KEY_TO_DIR[event.key];
      if (dir) {
        event.preventDefault();
        sync(setDirection(stateRef.current, dir));
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        sync(togglePause(stateRef.current));
      }
    };
    window.addEventListener("keydown", onKeyDown);

    let last = performance.now();
    let acc = 0;
    let raf = 0;

    const loop = (now: number) => {
      acc += Math.min(now - last, 250);
      last = now;
      while (acc >= TICK_MS) {
        sync(stepGame(stateRef.current));
        acc -= TICK_MS;
      }
      if (canvasRef.current) drawBoard(canvasRef.current, stateRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sync]);

  const restart = () => {
    const fresh = togglePause(createGame(GRID_SIZE));
    stateRef.current = fresh;
    setHud(fresh);
    setSaved(false);
    setNotice(null);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || saved) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, score: hud.score }),
      });
      const payload = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(payload.error?.message ?? "保存失败");
      }
      setSaved(true);
      setNotice({ kind: "ok", text: "成绩已保存到 PostgreSQL 排行榜。" });
      const items = await fetchScores();
      if (items) setScores(items);
    } catch (error) {
      setNotice({
        kind: "err",
        text: error instanceof Error ? error.message : "保存失败，请重试。",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">贪吃蛇</h1>
          <p role="status" className="mt-1 text-sm text-slate-400">
            {STATUS_LABEL[hud.status]} · 方向键 / WASD 控制，空格暂停
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-2 text-right">
          <div className="text-xs text-slate-400">当前得分</div>
          <div className="text-2xl font-semibold text-emerald-400 tabular-nums">
            {hud.score}
          </div>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-[minmax(0,480px)_1fr]">
        <canvas
          ref={canvasRef}
          width={480}
          height={480}
          aria-label="贪吃蛇棋盘"
          className="aspect-square w-full rounded-xl border border-slate-800"
        />

        <section className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={hud.status === "game-over"}
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                sync(togglePause(stateRef.current));
              }}
              className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              {hud.status === "running"
                ? "暂停"
                : hud.status === "paused"
                  ? "继续"
                  : "开始"}
            </button>
            <button
              type="button"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                restart();
              }}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium hover:bg-slate-800"
            >
              重开
            </button>
          </div>

          <form
            onSubmit={(e) => void handleSave(e)}
            className="flex flex-col gap-3 border-t border-slate-800 pt-4"
          >
            <label htmlFor="player-name" className="text-xs text-slate-300">
              玩家昵称
            </label>
            <input
              id="player-name"
              name="name"
              type="text"
              required
              maxLength={40}
              autoComplete="nickname"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-emerald-400"
            />
            <button
              type="submit"
              disabled={busy || saved || hud.status !== "game-over"}
              className="rounded-lg border border-emerald-500/60 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40"
            >
              {busy ? "保存中..." : saved ? "已保存" : "保存本局成绩"}
            </button>
            {notice && (
              <p
                role={notice.kind === "err" ? "alert" : "status"}
                className={
                  notice.kind === "err"
                    ? "text-xs text-rose-400"
                    : "text-xs text-emerald-400"
                }
              >
                {notice.text}
              </p>
            )}
          </form>

          <div className="border-t border-slate-800 pt-4">
            <h2 className="mb-2 text-sm font-medium text-slate-200">
              排行榜（Top 10）
            </h2>
            {scores.length === 0 ? (
              <p className="text-xs text-slate-500">暂无成绩记录。</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {scores.map((entry, idx) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between text-slate-300"
                  >
                    <span className="truncate">
                      {idx + 1}. {entry.name}
                    </span>
                    <span className="font-mono text-emerald-400 tabular-nums">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
