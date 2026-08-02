export interface TimerItem {
  id: number;
  seriesId: number;
  durationSeconds: number;
  position: number;
  label: string;
}

export interface TimerSeries {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  timers: TimerItem[];
}

export interface SeriesPayload {
  name: string;
  timers: { durationSeconds: number; label: string }[];
}

export function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
