import { useReducer, useEffect, useCallback, useRef } from "react";
import type { TimerItem } from "@timer/shared";
import { playAlarm, playSeriesComplete, ALARM_DURATION_MS } from "../alarm";

export type Status = "idle" | "running" | "paused" | "chiming" | "finished";

export interface TimerState {
  status: Status;
  timers: TimerItem[];
  currentIndex: number;
  remainingSeconds: number;
  /** Wall-clock ms when the current phase (running or chiming) ends. 0 when inactive. */
  endTime: number;
}

export type Action =
  | { type: "LOAD"; timers: TimerItem[] }
  | { type: "START" }
  | { type: "START_FROM"; index: number }
  | { type: "TICK"; now: number }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "END" };

export const initialState: TimerState = {
  status: "idle",
  timers: [],
  currentIndex: 0,
  remainingSeconds: 0,
  endTime: 0,
};

export function reducer(state: TimerState, action: Action): TimerState {
  switch (action.type) {
    case "LOAD":
      return {
        ...initialState,
        timers: action.timers,
        remainingSeconds: action.timers[0]?.durationSeconds ?? 0,
      };
    case "START": {
      if (state.timers.length === 0) return state;
      const dur = state.timers[0].durationSeconds;
      return {
        ...state,
        status: "running",
        currentIndex: 0,
        remainingSeconds: dur,
        endTime: Date.now() + dur * 1000,
      };
    }
    case "START_FROM": {
      const idx = action.index;
      if (idx < 0 || idx >= state.timers.length) return state;
      const dur = state.timers[idx].durationSeconds;
      return {
        ...state,
        status: "running",
        currentIndex: idx,
        remainingSeconds: dur,
        endTime: Date.now() + dur * 1000,
      };
    }
    case "TICK": {
      const now = action.now;
      if (state.status !== "running" && state.status !== "chiming") return state;

      // Walk forward through completed timers and chime windows.
      // Normally only one transition happens per tick, but if the tab was
      // suspended for a long time we may need to skip through several.
      let s = { ...state };
      let iterations = 0;
      const maxIter = state.timers.length * 2 + 2;
      while (iterations++ < maxIter) {
        if (s.status === "running" && now >= s.endTime) {
          s = {
            ...s,
            status: "chiming",
            remainingSeconds: 0,
            endTime: s.endTime + ALARM_DURATION_MS,
          };
          continue;
        }
        if (s.status === "chiming" && now >= s.endTime) {
          const next = s.currentIndex + 1;
          if (next >= s.timers.length) {
            return { ...s, status: "finished", remainingSeconds: 0, endTime: 0 };
          }
          const dur = s.timers[next].durationSeconds;
          s = {
            ...s,
            status: "running",
            currentIndex: next,
            remainingSeconds: dur,
            endTime: s.endTime + dur * 1000,
          };
          continue;
        }
        break;
      }

      if (s.status === "running") {
        s.remainingSeconds = Math.max(0, Math.ceil((s.endTime - now) / 1000));
      }

      return s;
    }
    case "PAUSE":
      if (state.status !== "running") return state;
      return {
        ...state,
        status: "paused",
        remainingSeconds: Math.max(0, Math.ceil((state.endTime - Date.now()) / 1000)),
        endTime: 0,
      };
    case "RESUME": {
      if (state.status !== "paused") return state;
      const dur = state.remainingSeconds;
      return {
        ...state,
        status: "running",
        endTime: Date.now() + dur * 1000,
      };
    }
    case "END":
      return {
        ...state,
        status: "idle",
        currentIndex: 0,
        remainingSeconds: state.timers[0]?.durationSeconds ?? 0,
        endTime: 0,
      };
    default:
      return state;
  }
}

/**
 * Inline Web Worker that ticks every 500ms.
 * Web Workers are NOT throttled in background tabs, unlike main-thread
 * setInterval which browsers aggressively throttle (down to once/minute).
 */
function createTickWorker(): Worker {
  const code = `
    let iv = null;
    self.onmessage = function(e) {
      if (e.data === "start") {
        if (iv) clearInterval(iv);
        iv = setInterval(function() { self.postMessage("tick"); }, 500);
      } else if (e.data === "stop") {
        if (iv) { clearInterval(iv); iv = null; }
      }
    };
  `;
  const blob = new Blob([code], { type: "application/javascript" });
  return new Worker(URL.createObjectURL(blob));
}

export function useTimer() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const workerRef = useRef<Worker | null>(null);
  const prevStatusRef = useRef<Status>("idle");

  // Create the tick worker once
  useEffect(() => {
    workerRef.current = createTickWorker();
    workerRef.current.onmessage = () => {
      dispatch({ type: "TICK", now: Date.now() });
    };
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  // Start/stop the worker based on whether the timer is active
  useEffect(() => {
    const active = state.status === "running" || state.status === "chiming";
    workerRef.current?.postMessage(active ? "start" : "stop");
  }, [state.status]);

  // Play alarm when entering chiming state, or series-complete sound when finished
  useEffect(() => {
    if (state.status === "chiming" && prevStatusRef.current !== "chiming") {
      playAlarm(state.currentIndex);
    }
    if (state.status === "finished" && prevStatusRef.current !== "finished") {
      playSeriesComplete();
    }
    prevStatusRef.current = state.status;
  }, [state.status]);

  // Immediately recalculate when the tab becomes visible again.
  // Covers the edge case where even the worker message delivery was delayed.
  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden) {
        dispatch({ type: "TICK", now: Date.now() });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const load = useCallback((timers: TimerItem[]) => dispatch({ type: "LOAD", timers }), []);
  const start = useCallback(() => dispatch({ type: "START" }), []);
  const startFrom = useCallback((index: number) => dispatch({ type: "START_FROM", index }), []);
  const pause = useCallback(() => dispatch({ type: "PAUSE" }), []);
  const resume = useCallback(() => dispatch({ type: "RESUME" }), []);
  const end = useCallback(() => dispatch({ type: "END" }), []);

  return { state, load, start, startFrom, pause, resume, end };
}
