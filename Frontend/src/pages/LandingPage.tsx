import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import AppBrand from "../components/AppBrand";
import { getAuthErrorMessage, useAuth } from "../context/AuthContext";
import "./LandingPage.css";

type AuthTab = "login" | "signup";

export default function LandingPage() {
  const { isAuthenticated, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/app";

  const [tab, setTab] = useState<AuthTab>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === "signup") {
        await signup(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="landing">
      <header className="landing-header">
        <AppBrand to="/" />
        <nav className="landing-nav">
          <a href="#features">Features</a>
          <a href="#auth">Get started</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">AI-assisted radiology screening</p>
          <h1>
            Smarter scan analysis for{" "}
            <em>pneumonia</em> and <em>brain tumors</em>
          </h1>
          <p className="hero-desc">
            Upload medical images, run Keras-powered detection models, and receive
            AI-generated explanations with severity guidance — all in a secure,
            account-protected workspace.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#auth">
              Create account
            </a>
            <a className="btn btn-ghost" href="#auth">
              Sign in
            </a>
          </div>
          <p className="hero-note">
            Main dashboard is locked until you sign up or log in.
          </p>
        </div>
        <div className="hero-visual">
          <figure className="hero-scan-card glass">
            <img
              src="/chest-xray.png"
              alt="Chest X-ray scan used for pneumonia detection"
              className="hero-scan-img"
            />
            <figcaption>Pneumonia · Chest X-ray</figcaption>
          </figure>
          <figure className="hero-scan-card glass">
            <img
              src="/brain-scan.png"
              alt="Brain MRI visualization for tumor screening"
              className="hero-scan-img hero-scan-img--brain"
            />
            <figcaption>Brain tumor · MRI</figcaption>
          </figure>
        </div>
      </section>

      <section id="features" className="features">
        <article className="feature glass">
          <h3>Pneumonia detection</h3>
          <p>Classify chest X-rays as Normal or Pneumonia Detected with confidence scores.</p>
        </article>
        <article className="feature glass">
          <h3>Brain tumor screening</h3>
          <p>Analyze MRI scans for tumor presence with model-backed predictions.</p>
        </article>
        <article className="feature glass">
          <h3>AI explanations</h3>
          <p>Get severity ratings, plain-language summaries, and actionable suggestions.</p>
        </article>
      </section>

      <section id="auth" className="auth-section">
        <div className="auth-card glass">
          <h2>Access your workspace</h2>
          <p className="auth-sub">
            Sign up or log in to open the scan analyzer and prediction history.
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              className={tab === "login" ? "active" : ""}
              onClick={() => {
                setTab("login");
                setError(null);
              }}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              className={tab === "signup" ? "active" : ""}
              onClick={() => {
                setTab("signup");
                setError(null);
              }}
            >
              Sign up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {tab === "signup" && (
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Jane Doe"
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@hospital.org"
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                autoComplete={tab === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && <div className="error-banner">{error}</div>}

            <button className="btn btn-primary auth-submit" type="submit" disabled={loading}>
              {loading
                ? "Please wait…"
                : tab === "signup"
                  ? "Sign up & enter dashboard"
                  : "Login & enter dashboard"}
            </button>
          </form>
        </div>
      </section>

      <footer className="landing-footer">
        <p>For research and educational use. Always consult a qualified physician.</p>
      </footer>
    </div>
  );
}
