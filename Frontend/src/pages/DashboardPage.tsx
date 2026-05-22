import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, fetchHistory, predict } from "../api/client";
import AppBrand from "../components/AppBrand";
import PredictionHistory from "../components/PredictionHistory";
import { useAuth } from "../context/AuthContext";
import type { ModelKey, PredictionHistoryItem, PredictionResult } from "../types";
import "./DashboardPage.css";

const MODELS: { key: ModelKey; label: string; hint: string }[] = [
  { key: "pneumonia", label: "Pneumonia (Chest X-ray)", hint: "Normal · Pneumonia Detected" },
  { key: "brain_tumor", label: "Brain Tumor (MRI)", hint: "No Tumor · Brain Tumor Detected" },
];

function severityClass(severity: string) {
  const s = severity.toLowerCase();
  if (s.includes("moderate")) return "severity-moderate";
  if (s.includes("low")) return "severity-low";
  return "severity-watchful";
}

export default function DashboardPage() {
  const { token, userName, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [model, setModel] = useState<ModelKey>("pneumonia");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setHistoryLoading(true);
    try {
      const items = await fetchHistory(token);
      setHistory(items);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }
    } finally {
      setHistoryLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"}/api/health`)
      .then((r) => r.ok)
      .then(setApiOnline)
      .catch(() => setApiOnline(false));
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (showHistory && token) loadHistory();
  }, [showHistory, token, loadHistory]);

  function toggleHistory() {
    setShowHistory((prev) => !prev);
  }

  function handleFileChange(files: FileList | null) {
    const picked = files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPEG, etc.).");
      return;
    }
    setFile(picked);
    setError(null);
    setResult(null);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    handleFileChange(e.dataTransfer.files);
  }

  async function handlePredict(e: FormEvent) {
    e.preventDefault();
    if (!token || !file) {
      setError("Select an image before running analysis.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await predict(token, model, file);
      setResult(data);
      if (showHistory) await loadHistory();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Prediction failed.";
      if (err instanceof ApiError && err.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="dashboard">
      <header className="dash-header glass">
        <div className="dash-brand">
          <AppBrand to="/" />
          <span className="dash-badge">Workspace</span>
        </div>
        <div className="dash-header-right">
          <button
            type="button"
            className={`btn btn-ghost history-toggle ${showHistory ? "active" : ""}`}
            onClick={toggleHistory}
            aria-expanded={showHistory}
          >
            History
          </button>
          <span
            className={`api-status ${apiOnline === true ? "online" : apiOnline === false ? "offline" : ""}`}
          >
            API {apiOnline === true ? "online" : apiOnline === false ? "offline" : "…"}
          </span>
          {userName && <span className="dash-user">Hi, {userName}</span>}
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="dash-main">
        <section className="analyzer glass">
          <h1>Scan analyzer</h1>
          <p className="section-desc">
            Choose a detection model, upload a medical image, and run inference with AI
            guidance.
          </p>

          <div className="analyzer-layout">
            <form onSubmit={handlePredict} className="upload-column">
              <div className="field">
                <label htmlFor="model">Detection model</label>
                <select
                  id="model"
                  value={model}
                  onChange={(e) => setModel(e.target.value as ModelKey)}
                >
                  {MODELS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  {MODELS.find((m) => m.key === model)?.hint}
                </span>
              </div>

              <div
                className={`dropzone ${file ? "has-file" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleFileChange(e.target.files)}
                />
                {preview ? (
                  <img src={preview} alt="Upload preview" className="dropzone-preview" />
                ) : (
                  <>
                    <span className="dropzone-icon">↑</span>
                    <p>Drop image here or click to browse</p>
                    <span className="dropzone-hint">PNG, JPEG, WebP supported</span>
                  </>
                )}
              </div>

              {file && (
                <p className="file-name">
                  {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </p>
              )}

              {error && <div className="error-banner">{error}</div>}

              <button className="btn btn-primary" type="submit" disabled={loading || !file}>
                {loading ? "Analyzing scan…" : "Run analysis"}
              </button>
            </form>

            <div className="results-column">
              {result ? (
                <>
                  <section className="prediction-card">
                    <div className="result-header">
                      <h2>Prediction</h2>
                      <span className={`severity-pill ${severityClass(result.severity)}`}>
                        {result.severity}
                      </span>
                    </div>
                    <div className="result-stats">
                      <div className="stat-box">
                        <span className="stat-label">Result</span>
                        <strong className="stat-value">{result.predicted_label}</strong>
                      </div>
                      <div className="stat-box">
                        <span className="stat-label">Confidence</span>
                        <strong className="stat-value">{result.confidence.toFixed(1)}%</strong>
                      </div>
                      <div className="stat-box">
                        <span className="stat-label">Model</span>
                        <strong className="stat-value">{result.model.replace("_", " ")}</strong>
                      </div>
                    </div>
                  </section>

                  <section className="ai-explanation-card">
                    <h3 className="ai-explanation-title">
                      <span className="ai-icon" aria-hidden>
                        ✦
                      </span>
                      AI Explanation
                    </h3>
                    <p className="result-explanation">{result.explanation}</p>
                    {result.suggestions.length > 0 && (
                      <div className="suggestions-block">
                        <h4>Recommendations</h4>
                        <ul className="result-suggestions">
                          {result.suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <p className="disclaimer">
                      For research and education only. Consult a licensed physician for
                      clinical decisions.
                    </p>
                  </section>
                </>
              ) : (
                <div className="results-placeholder">
                  <p>Upload a scan and run analysis to see prediction and AI explanation here.</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {showHistory && (
          <PredictionHistory
            items={history}
            loading={historyLoading}
            onRefresh={loadHistory}
          />
        )}
      </main>
    </div>
  );
}
