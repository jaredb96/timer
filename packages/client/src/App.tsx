import { useState, useCallback } from "react";
import type { TimerSeries, SeriesPayload } from "@timer/shared";
import { formatTime } from "@timer/shared";
import { useTimer } from "./hooks/useTimer";
import { useSeries } from "./hooks/useSeries";
import { TimerDisplay } from "./components/TimerDisplay";
import { ProgressIndicator } from "./components/ProgressIndicator";
import { Controls } from "./components/Controls";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { SeriesEditor } from "./components/SeriesEditor";
import { SeriesList } from "./components/SeriesList";

export default function App() {
  const timer = useTimer();
  const series = useSeries();
  const [activeSeries, setActiveSeries] = useState<TimerSeries | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null);

  const handleRequestJump = useCallback((index: number) => {
    const t = timer.state.timers[index];
    if (!t) return;
    const label = t.label
      ? `"${t.label}" (${formatTime(t.durationSeconds)})`
      : `timer ${index + 1} (${formatTime(t.durationSeconds)})`;
    setConfirm({
      message: `Jump to ${label}? The current timer will be abandoned.`,
      onConfirm: () => {
        timer.startFrom(index);
        setConfirm(null);
      },
    });
  }, [timer.state.timers, timer.startFrom]);

  const handleRequestEnd = useCallback(() => {
    setConfirm({
      message: "End the series? All progress will be lost.",
      onConfirm: () => {
        timer.end();
        setConfirm(null);
      },
    });
  }, [timer.end]);

  const handleSelectSeries = async (id: number) => {
    const s = await series.getSeries(id);
    setActiveSeries(s);
    timer.load(s.timers);
    setEditing(false);
  };

  const handleSave = async (payload: SeriesPayload) => {
    if (activeSeries) {
      const updated = await series.updateSeries(activeSeries.id, payload);
      setActiveSeries(updated);
      timer.load(updated.timers);
    } else {
      const created = await series.createSeries(payload);
      setActiveSeries(created);
      timer.load(created.timers);
    }
    setEditing(false);
  };

  const handleDelete = async (id: number) => {
    await series.deleteSeries(id);
    if (activeSeries?.id === id) {
      setActiveSeries(null);
      timer.load([]);
    }
  };

  const handleNew = () => {
    setActiveSeries(null);
    timer.load([]);
    setEditing(true);
  };

  const isActive = timer.state.status === "running" || timer.state.status === "paused";
  const currentTimer = timer.state.timers[timer.state.currentIndex];

  return (
    <div className="app">
      <h1>Timer Series</h1>

      <div className="layout">
        <aside className="sidebar">
          <button onClick={handleNew} className="btn btn-new" disabled={isActive}>
            + New Series
          </button>
          <SeriesList
            seriesList={series.seriesList}
            loading={series.loading}
            onSelect={handleSelectSeries}
            onDelete={handleDelete}
          />
        </aside>

        <main className="main-panel">
          {editing ? (
            <SeriesEditor
              onSave={handleSave}
              initialName={activeSeries?.name}
              initialTimers={activeSeries?.timers.map((t) => ({
                durationSeconds: t.durationSeconds,
                label: t.label,
              }))}
            />
          ) : activeSeries ? (
            <div className="timer-panel">
              <h2>{activeSeries.name}</h2>
              <TimerDisplay
                remainingSeconds={timer.state.remainingSeconds}
                label={currentTimer?.label ?? ""}
              />
              <ProgressIndicator
                timers={timer.state.timers}
                currentIndex={timer.state.currentIndex}
                status={timer.state.status}
                onStartFrom={timer.startFrom}
                onRequestJump={handleRequestJump}
              />
              <Controls
                status={timer.state.status}
                hasTimers={timer.state.timers.length > 0}
                onStart={timer.start}
                onPause={timer.pause}
                onResume={timer.resume}
                onEnd={timer.end}
                onRequestEnd={handleRequestEnd}
              />
              {timer.state.status === "idle" && (
                <button onClick={() => setEditing(true)} className="btn btn-edit">
                  Edit Series
                </button>
              )}
              {timer.state.status === "finished" && (
                <p className="finished-msg">Series complete!</p>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <p>Select a saved series or create a new one to get started.</p>
            </div>
          )}
        </main>
      </div>

      {confirm && (
        <ConfirmDialog
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
