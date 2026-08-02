import { describe, it, expect, vi, afterEach } from "vitest";
import { reducer, initialState, type TimerState } from "./useTimer";
import { ALARM_DURATION_MS } from "../alarm";

function makeTimer(id: number, durationSeconds: number) {
  return { id, seriesId: 1, durationSeconds, position: id, label: `Timer ${id}` };
}

const t5  = makeTimer(1, 300); // 5:00
const t2  = makeTimer(2, 150); // 2:30
const t10 = makeTimer(3, 600); // 10:00

afterEach(() => {
  vi.restoreAllMocks();
});

// --------------- LOAD ---------------
describe("LOAD", () => {
  it("sets timers and remainingSeconds from first timer", () => {
    const s = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    expect(s.timers).toEqual([t5, t2]);
    expect(s.remainingSeconds).toBe(300);
    expect(s.status).toBe("idle");
    expect(s.currentIndex).toBe(0);
  });

  it("handles empty array", () => {
    const s = reducer(initialState, { type: "LOAD", timers: [] });
    expect(s.timers).toEqual([]);
    expect(s.remainingSeconds).toBe(0);
  });
});

// --------------- START ---------------
describe("START", () => {
  it("sets running status and endTime from Date.now()", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const s = reducer(loaded, { type: "START" });
    expect(s.status).toBe("running");
    expect(s.currentIndex).toBe(0);
    expect(s.remainingSeconds).toBe(300);
    expect(s.endTime).toBe(10000 + 300 * 1000);
  });

  it("is a no-op when timers are empty", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [] });
    const s = reducer(loaded, { type: "START" });
    expect(s).toBe(loaded);
  });
});

// --------------- START_FROM ---------------
describe("START_FROM", () => {
  it("starts from the specified timer index", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2, t10] });
    const s = reducer(loaded, { type: "START_FROM", index: 2 });
    expect(s.status).toBe("running");
    expect(s.currentIndex).toBe(2);
    expect(s.remainingSeconds).toBe(600);
    expect(s.endTime).toBe(10000 + 600 * 1000);
  });

  it("starts from the middle of a series", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2, t10] });
    const s = reducer(loaded, { type: "START_FROM", index: 1 });
    expect(s.status).toBe("running");
    expect(s.currentIndex).toBe(1);
    expect(s.remainingSeconds).toBe(150);
  });

  it("is a no-op for out-of-bounds index", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const s = reducer(loaded, { type: "START_FROM", index: 5 });
    expect(s).toBe(loaded);
  });

  it("is a no-op for negative index", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const s = reducer(loaded, { type: "START_FROM", index: -1 });
    expect(s).toBe(loaded);
  });
});

// --------------- TICK countdown ---------------
describe("TICK countdown", () => {
  it("computes remainingSeconds from endTime - now", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });
    // 100 seconds later
    const s = reducer(running, { type: "TICK", now: 10000 + 100_000 });
    expect(s.status).toBe("running");
    expect(s.remainingSeconds).toBe(200);
  });
});

// --------------- TICK running→chiming ---------------
describe("TICK running→chiming", () => {
  it("transitions to chiming when now >= endTime", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });
    const endTime = running.endTime; // 10000 + 300_000

    const s = reducer(running, { type: "TICK", now: endTime });
    expect(s.status).toBe("chiming");
    expect(s.remainingSeconds).toBe(0);
    expect(s.endTime).toBe(endTime + ALARM_DURATION_MS);
  });

  it("chains endTime correctly (endTime of chime = timer endTime + ALARM_DURATION_MS)", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });

    // Tick exactly at expiry
    const s = reducer(running, { type: "TICK", now: 300_000 });
    expect(s.status).toBe("chiming");
    expect(s.endTime).toBe(300_000 + ALARM_DURATION_MS);
  });
});

// --------------- TICK chiming→running(next) ---------------
describe("TICK chiming→running(next)", () => {
  it("advances currentIndex and sets new endTime after chime finishes", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });

    // Expire timer 1 → chiming
    const chiming = reducer(running, { type: "TICK", now: 300_000 });
    expect(chiming.status).toBe("chiming");

    // Expire chime → running timer 2
    const chimeEnd = chiming.endTime; // 300_000 + ALARM_DURATION_MS
    const s = reducer(chiming, { type: "TICK", now: chimeEnd });
    expect(s.status).toBe("running");
    expect(s.currentIndex).toBe(1);
    expect(s.remainingSeconds).toBe(150);
    expect(s.endTime).toBe(chimeEnd + 150 * 1000);
  });
});

// --------------- TICK chiming→finished ---------------
describe("TICK chiming→finished", () => {
  it("finishes when last timer's chime expires", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const running = reducer(loaded, { type: "START" });

    // Expire timer → chiming
    const chiming = reducer(running, { type: "TICK", now: 300_000 });
    expect(chiming.status).toBe("chiming");

    // Expire chime → finished (no next timer)
    const s = reducer(chiming, { type: "TICK", now: chiming.endTime });
    expect(s.status).toBe("finished");
    expect(s.remainingSeconds).toBe(0);
    expect(s.endTime).toBe(0);
  });
});

// --------------- TICK fast-forward ---------------
describe("TICK fast-forward", () => {
  it("skips through multiple elapsed timers to finished", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });

    // Jump way past both timers + both chimes
    // Timer 1: 300s, chime: 3s, timer 2: 150s, chime: 3s = 456s total
    const farFuture = (300 + 3 + 150 + 3) * 1000 + 10000;
    const s = reducer(running, { type: "TICK", now: farFuture });
    expect(s.status).toBe("finished");
  });

  it("lands mid-timer when fast-forwarding", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2, t10] });
    const running = reducer(loaded, { type: "START" });

    // Jump past timer 1 (300s) + chime (3s) + 50s into timer 2
    const target = (300 + 3 + 50) * 1000;
    const s = reducer(running, { type: "TICK", now: target });
    expect(s.status).toBe("running");
    expect(s.currentIndex).toBe(1);
    expect(s.remainingSeconds).toBe(100); // 150 - 50
  });

  it("lands mid-chime when fast-forwarding", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });

    // Jump past timer 1 (300s) + 1s into chime
    const target = (300) * 1000 + 1000;
    const s = reducer(running, { type: "TICK", now: target });
    expect(s.status).toBe("chiming");
    expect(s.currentIndex).toBe(0);
  });
});

// --------------- TICK no-ops ---------------
describe("TICK no-ops", () => {
  it("returns state unchanged for idle", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const s = reducer(loaded, { type: "TICK", now: Date.now() });
    expect(s).toBe(loaded);
  });

  it("returns state unchanged for paused", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const running = reducer(loaded, { type: "START" });
    const paused = reducer(running, { type: "PAUSE" });
    const s = reducer(paused, { type: "TICK", now: 20000 });
    expect(s).toBe(paused);
  });

  it("returns state unchanged for finished", () => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const running = reducer(loaded, { type: "START" });
    const chiming = reducer(running, { type: "TICK", now: 300_000 });
    const finished = reducer(chiming, { type: "TICK", now: chiming.endTime });
    expect(finished.status).toBe("finished");
    const s = reducer(finished, { type: "TICK", now: 999_999 });
    expect(s).toBe(finished);
  });
});

// --------------- PAUSE ---------------
describe("PAUSE", () => {
  it("captures remaining from wall clock and clears endTime", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const running = reducer(loaded, { type: "START" });
    // endTime = 10000 + 300_000 = 310_000
    // Pause 100s later
    vi.spyOn(Date, "now").mockReturnValue(110_000);
    const s = reducer(running, { type: "PAUSE" });
    expect(s.status).toBe("paused");
    expect(s.remainingSeconds).toBe(200);
    expect(s.endTime).toBe(0);
  });

  it("is a no-op when not running", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const s = reducer(loaded, { type: "PAUSE" });
    expect(s).toBe(loaded);
  });
});

// --------------- RESUME ---------------
describe("RESUME", () => {
  it("recomputes endTime from Date.now() + remaining * 1000", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const running = reducer(loaded, { type: "START" });
    vi.spyOn(Date, "now").mockReturnValue(110_000);
    const paused = reducer(running, { type: "PAUSE" });
    expect(paused.remainingSeconds).toBe(200);

    vi.spyOn(Date, "now").mockReturnValue(200_000);
    const s = reducer(paused, { type: "RESUME" });
    expect(s.status).toBe("running");
    expect(s.endTime).toBe(200_000 + 200 * 1000);
    expect(s.remainingSeconds).toBe(200);
  });

  it("is a no-op when not paused", () => {
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5] });
    const s = reducer(loaded, { type: "RESUME" });
    expect(s).toBe(loaded);
  });
});

// --------------- END ---------------
describe("END", () => {
  it("resets to idle with first timer's duration", () => {
    vi.spyOn(Date, "now").mockReturnValue(10000);
    const loaded = reducer(initialState, { type: "LOAD", timers: [t5, t2] });
    const running = reducer(loaded, { type: "START" });
    const s = reducer(running, { type: "END" });
    expect(s.status).toBe("idle");
    expect(s.currentIndex).toBe(0);
    expect(s.remainingSeconds).toBe(300);
    expect(s.endTime).toBe(0);
  });
});
