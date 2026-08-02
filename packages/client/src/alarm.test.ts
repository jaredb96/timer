import { describe, it, expect, vi, beforeEach } from "vitest";

function mockOscillator() {
  return {
    type: "sine",
    frequency: { value: 0 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };
}

function mockGain() {
  return {
    gain: {
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  };
}

function createMockAudioContext(state: "running" | "suspended" = "running") {
  const ctx = {
    state,
    currentTime: 0,
    destination: {},
    createOscillator: vi.fn(() => mockOscillator()),
    createGain: vi.fn(() => mockGain()),
    resume: vi.fn(() => Promise.resolve()),
  };
  return ctx;
}

let latestCtx: ReturnType<typeof createMockAudioContext>;

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("AudioContext", class {
    state!: string;
    currentTime!: number;
    destination!: object;
    createOscillator!: ReturnType<typeof vi.fn>;
    createGain!: ReturnType<typeof vi.fn>;
    resume!: ReturnType<typeof vi.fn>;
    constructor() {
      Object.assign(this, latestCtx);
    }
  });
});

describe("playAlarm", () => {
  it("schedules 3 chimes (6 oscillators) when AudioContext is running", async () => {
    const ctx = createMockAudioContext("running");
    latestCtx = ctx;

    const { playAlarm } = await import("./alarm");
    playAlarm();

    // 3 chimes × 2 oscillators each = 6
    expect(ctx.createOscillator).toHaveBeenCalledTimes(6);
    expect(ctx.createGain).toHaveBeenCalledTimes(6);
  });

  it("calls ctx.resume() when AudioContext state is suspended", async () => {
    const ctx = createMockAudioContext("suspended");
    latestCtx = ctx;

    const { playAlarm } = await import("./alarm");
    playAlarm();

    expect(ctx.resume).toHaveBeenCalledTimes(1);

    // After resume resolves, chimes should be scheduled
    await vi.waitFor(() => {
      expect(ctx.createOscillator).toHaveBeenCalledTimes(6);
    });
  });

  it("does NOT call resume() when already running", async () => {
    const ctx = createMockAudioContext("running");
    latestCtx = ctx;

    const { playAlarm } = await import("./alarm");
    playAlarm();

    expect(ctx.resume).not.toHaveBeenCalled();
  });
});

describe("ALARM_DURATION_MS", () => {
  it("is exported as 3000", async () => {
    const ctx = createMockAudioContext("running");
    latestCtx = ctx;

    const { ALARM_DURATION_MS } = await import("./alarm");
    expect(ALARM_DURATION_MS).toBe(3000);
  });
});
