import { useState } from "react";
import type { SeriesPayload } from "@timer/shared";

interface TimerEntry {
  minutes: string;
  seconds: string;
  label: string;
}

interface Props {
  onSave: (payload: SeriesPayload) => void;
  initialName?: string;
  initialTimers?: { durationSeconds: number; label: string }[];
}

function emptyEntry(): TimerEntry {
  return { minutes: "", seconds: "", label: "" };
}

export function SeriesEditor({ onSave, initialName = "", initialTimers }: Props) {
  const [name, setName] = useState(initialName);
  const [entries, setEntries] = useState<TimerEntry[]>(() => {
    if (initialTimers && initialTimers.length > 0) {
      return initialTimers.map((t) => ({
        minutes: String(Math.floor(t.durationSeconds / 60)),
        seconds: String(t.durationSeconds % 60),
        label: t.label,
      }));
    }
    return [emptyEntry()];
  });

  const updateEntry = (index: number, field: keyof TimerEntry, value: string) => {
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, [field]: value } : e)));
  };

  const addEntry = () => setEntries((prev) => [...prev, emptyEntry()]);

  const removeEntry = (index: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const moveEntry = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    setEntries((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const handleSave = () => {
    const timers = entries
      .map((e) => ({
        durationSeconds: (parseInt(e.minutes) || 0) * 60 + (parseInt(e.seconds) || 0),
        label: e.label,
      }))
      .filter((t) => t.durationSeconds > 0);

    if (!name.trim() || timers.length === 0) return;

    onSave({ name: name.trim(), timers });
  };

  return (
    <div className="series-editor">
      <div className="editor-name">
        <label>Series Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Morning Workout"
        />
      </div>
      <div className="editor-timers">
        {entries.map((entry, i) => (
          <div key={i} className="editor-timer-row">
            <span className="row-number">{i + 1}.</span>
            <input
              type="number"
              min="0"
              value={entry.minutes}
              onChange={(e) => updateEntry(i, "minutes", e.target.value)}
              placeholder="min"
              className="input-time"
            />
            <span className="time-sep">:</span>
            <input
              type="number"
              min="0"
              max="59"
              value={entry.seconds}
              onChange={(e) => updateEntry(i, "seconds", e.target.value)}
              placeholder="sec"
              className="input-time"
            />
            <input
              type="text"
              value={entry.label}
              onChange={(e) => updateEntry(i, "label", e.target.value)}
              placeholder="Label (optional)"
              className="input-label"
            />
            <div className="row-actions">
              <button onClick={() => moveEntry(i, -1)} disabled={i === 0} className="btn-icon" title="Move up">&uarr;</button>
              <button onClick={() => moveEntry(i, 1)} disabled={i === entries.length - 1} className="btn-icon" title="Move down">&darr;</button>
              <button onClick={() => removeEntry(i)} disabled={entries.length <= 1} className="btn-icon btn-remove" title="Remove">&times;</button>
            </div>
          </div>
        ))}
      </div>
      <div className="editor-actions">
        <button onClick={addEntry} className="btn btn-add">+ Add Timer</button>
        <button onClick={handleSave} className="btn btn-save">Save Series</button>
      </div>
    </div>
  );
}
