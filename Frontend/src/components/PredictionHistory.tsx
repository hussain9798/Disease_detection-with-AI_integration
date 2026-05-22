import type { PredictionHistoryItem } from "../types";
import "./PredictionHistory.css";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function severityClass(severity: string) {
  const s = severity.toLowerCase();
  if (s.includes("moderate")) return "severity-moderate";
  if (s.includes("low")) return "severity-low";
  return "severity-watchful";
}

interface PredictionHistoryProps {
  items: PredictionHistoryItem[];
  loading: boolean;
  onRefresh: () => void;
}

export default function PredictionHistory({
  items,
  loading,
  onRefresh,
}: PredictionHistoryProps) {
  return (
    <section className="history-panel glass">
      <div className="history-panel-head">
        <h2>Prediction history</h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onRefresh}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="history-muted">Loading history…</p>
      ) : items.length === 0 ? (
        <p className="history-muted">No scans yet. Run your first analysis above.</p>
      ) : (
        <div className="history-table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Model</th>
                <th>Result</th>
                <th>Confidence</th>
                <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td>{formatDate(row.created_at)}</td>
                  <td>{row.model.replace("_", " ")}</td>
                  <td>{row.predicted_label}</td>
                  <td>{row.confidence.toFixed(1)}%</td>
                  <td className={severityClass(row.severity)}>{row.severity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
