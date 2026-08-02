import type { TimerSeries } from "@timer/shared";

interface Props {
  seriesList: TimerSeries[];
  loading: boolean;
  onSelect: (id: number) => void;
  onDelete: (id: number) => void;
}

export function SeriesList({ seriesList, loading, onSelect, onDelete }: Props) {
  if (loading) return <div className="series-list"><p>Loading...</p></div>;
  if (seriesList.length === 0) return <div className="series-list"><p>No saved series yet.</p></div>;

  return (
    <div className="series-list">
      <h3>Saved Series</h3>
      <ul>
        {seriesList.map((s) => (
          <li key={s.id} className="series-item">
            <button onClick={() => onSelect(s.id)} className="series-name-btn">{s.name}</button>
            <button
              onClick={() => onDelete(s.id)}
              className="btn-icon btn-remove"
              title="Delete series"
            >
              &times;
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
