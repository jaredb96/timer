import type { TimerItem } from "@timer/shared";
import { formatTime } from "@timer/shared";

interface Props {
  timers: TimerItem[];
  currentIndex: number;
  status: string;
  onStartFrom?: (index: number) => void;
  onRequestJump?: (index: number) => void;
}

export function ProgressIndicator({ timers, currentIndex, status, onStartFrom, onRequestJump }: Props) {
  if (timers.length === 0) return null;

  const isActive = status === "running" || status === "paused" || status === "chiming";

  const handleClick = (i: number) => {
    if (isActive && i === currentIndex) return;
    if (isActive) {
      onRequestJump?.(i);
    } else {
      onStartFrom?.(i);
    }
  };

  return (
    <div className="progress-indicator">
      {timers.map((t, i) => {
        let cls = "progress-step";
        if (status !== "idle" && status !== "finished") {
          if (i < currentIndex) cls += " completed";
          else if (i === currentIndex) cls += " active";
        }
        if (status === "finished") cls += " completed";
        if (!(isActive && i === currentIndex)) cls += " clickable";

        return (
          <div
            key={i}
            className={cls}
            onClick={() => handleClick(i)}
            title={isActive && i === currentIndex ? undefined : `Start from timer ${i + 1}`}
          >
            <span className="step-number">{i + 1}</span>
            <span className="step-duration">{formatTime(t.durationSeconds)}</span>
            {t.label && <span className="step-label">{t.label}</span>}
          </div>
        );
      })}
    </div>
  );
}
