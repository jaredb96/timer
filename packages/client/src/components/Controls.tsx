interface Props {
  status: string;
  hasTimers: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onRequestEnd?: () => void;
}

export function Controls({ status, hasTimers, onStart, onPause, onResume, onEnd, onRequestEnd }: Props) {
  const handleEnd = status === "finished" ? onEnd : (onRequestEnd ?? onEnd);

  return (
    <div className="controls">
      {status === "idle" && (
        <button onClick={onStart} disabled={!hasTimers} className="btn btn-start">
          Start Series
        </button>
      )}
      {(status === "running" || status === "chiming") && (
        <>
          {status === "running" && <button onClick={onPause} className="btn btn-pause">Pause</button>}
          <button onClick={handleEnd} className="btn btn-end">End</button>
        </>
      )}
      {status === "paused" && (
        <>
          <button onClick={onResume} className="btn btn-resume">Resume</button>
          <button onClick={handleEnd} className="btn btn-end">End</button>
        </>
      )}
      {status === "finished" && (
        <button onClick={onEnd} className="btn btn-end">Reset</button>
      )}
    </div>
  );
}
