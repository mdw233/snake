"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Point = { x: number; y: number };

type Direction = "up" | "down" | "left" | "right";

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 9, y: 10 },
  { x: 8, y: 10 },
  { x: 7, y: 10 },
];

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function randomFood(snake: Point[]): Point {
  while (true) {
    const point = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };

    if (!snake.some((s) => s.x === point.x && s.y === point.y)) {
      return point;
    }
  }
}

export default function Home() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 14, y: 10 });
  const [direction, setDirection] = useState<Direction>("right");
  const [queuedDirection, setQueuedDirection] = useState<Direction>("right");
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);

  const directionRef = useRef(direction);
  const queuedDirectionRef = useRef(queuedDirection);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    queuedDirectionRef.current = queuedDirection;
  }, [queuedDirection]);

  const reset = useCallback(() => {
    setSnake(INITIAL_SNAKE);
    setDirection("right");
    setQueuedDirection("right");
    setFood({ x: 14, y: 10 });
    setScore(0);
    setGameOver(false);
    setStarted(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const map: Record<string, Direction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
      };

      const next = map[event.key];
      if (!next) {
        if (event.key.toLowerCase() === "r" && gameOver) reset();
        return;
      }

      event.preventDefault();
      if (OPPOSITES[directionRef.current] === next) return;
      setStarted(true);
      setQueuedDirection(next);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameOver, reset]);

  useEffect(() => {
    if (!started || gameOver) return;

    const tickMs = Math.max(75, 140 - Math.floor(score / 3) * 5);

    const timer = window.setInterval(() => {
      setSnake((currentSnake) => {
        const nextDirection = queuedDirectionRef.current;
        if (OPPOSITES[directionRef.current] !== nextDirection) {
          directionRef.current = nextDirection;
          setDirection(nextDirection);
        }

        const head = currentSnake[0];
        const move = DELTAS[directionRef.current];
        const newHead = { x: head.x + move.x, y: head.y + move.y };

        const hitWall =
          newHead.x < 0 ||
          newHead.y < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y >= GRID_SIZE;

        const hitSelf = currentSnake.some(
          (segment) => segment.x === newHead.x && segment.y === newHead.y,
        );

        if (hitWall || hitSelf) {
          setGameOver(true);
          return currentSnake;
        }

        const ateFood = newHead.x === food.x && newHead.y === food.y;

        const nextSnake = [newHead, ...currentSnake];
        if (!ateFood) {
          nextSnake.pop();
        } else {
          setScore((prev) => prev + 1);
          setFood(randomFood(nextSnake));
        }

        return nextSnake;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [food, gameOver, score, started]);

  const snakeSet = useMemo(
    () => new Set(snake.map((p) => `${p.x},${p.y}`)),
    [snake],
  );

  const head = snake[0];

  return (
    <div className="snake-space-bg min-h-screen p-6 text-white">
      <main className="mx-auto flex max-w-4xl flex-col items-center gap-5">
        <h1 className="text-3xl font-extrabold tracking-wide">🐍 Space Table Snake</h1>
        <p className="text-sm text-zinc-200">Arrows/WASD to move • R to restart</p>

        <div className="flex items-center gap-4 rounded-xl bg-black/45 px-4 py-2 backdrop-blur-sm">
          <span className="font-semibold">Score: {score}</span>
          <span className="text-sm text-zinc-300">Speed: {Math.max(75, 140 - Math.floor(score / 3) * 5)}ms</span>
          {gameOver ? <span className="text-amber-300">Game Over</span> : null}
        </div>

        <div
          className="snake-board"
          style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}
          role="grid"
          aria-label="Snake board"
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => {
            const x = index % GRID_SIZE;
            const y = Math.floor(index / GRID_SIZE);
            const key = `${x},${y}`;
            const isHead = head.x === x && head.y === y;
            const isBody = snakeSet.has(key) && !isHead;
            const isFood = food.x === x && food.y === y;

            return (
              <div key={key} className="snake-cell">
                {isBody ? <div className="snake-body" /> : null}
                {isHead ? <div className="snake-head">⚽</div> : null}
                {isFood ? <div className="snake-food" /> : null}
              </div>
            );
          })}
        </div>

        {!started && !gameOver ? (
          <p className="rounded-full bg-black/50 px-4 py-2 text-sm text-zinc-200">
            Press any movement key to begin
          </p>
        ) : null}

        <button
          type="button"
          onClick={reset}
          className="rounded-full border border-white/30 bg-black/40 px-4 py-2 text-sm font-semibold transition hover:bg-black/60"
        >
          {gameOver ? "Play again" : "Reset"}
        </button>
      </main>
    </div>
  );
}
