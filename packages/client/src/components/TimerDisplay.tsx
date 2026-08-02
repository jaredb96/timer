import { formatTime } from "@timer/shared";

interface Props {
  remainingSeconds: number;
  label: string;
}

export function TimerDisplay({ remainingSeconds, label }: Props) {
  return (
    <div className="timer-display">
      <div className="timer-time">{formatTime(remainingSeconds)}</div>
      {label && <div className="timer-label">{label}</div>}
    </div>
  );
}
