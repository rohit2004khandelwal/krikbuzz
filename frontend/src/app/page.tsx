"use client";

import { useEffect, useState, FormEvent } from "react";
import LiveScoreboard from "./components/LiveScoreboard";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("krikbuzz_user");
    const savedToken = localStorage.getItem("krikbuzz_token");

    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("krikbuzz_user");
        localStorage.removeItem("krikbuzz_token");
      }
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "signup"
          ? "http://localhost:5000/api/auth/signup"
          : "http://localhost:5000/api/auth/login";

      const body =
        mode === "signup"
          ? { name, email, password }
          : { email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      localStorage.setItem("krikbuzz_token", data.token);
      localStorage.setItem("krikbuzz_user", JSON.stringify(data.user));
      setUser(data.user);
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("krikbuzz_token");
    localStorage.removeItem("krikbuzz_user");
    setUser(null);
    setEmail("");
    setPassword("");
    setMode("login");
  }

  if (user) {
    return (
      <>
        <div className="auth-user-bar">
          <span>
            Welcome, <strong>{user.name}</strong>
          </span>
          <button onClick={handleLogout}>Logout</button>
        </div>
        <LiveScoreboard />
      </>
    );
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand">🏏 KRIKBUZZ LIVE</div>
        <p className="auth-eyebrow">EVERY BALL MATTERS</p>

        <h1>
          {mode === "login" ? "Welcome back!" : "Join the match"}
        </h1>
        <p className="auth-description">
          {mode === "login"
            ? "Login to follow live cricket and make predictions."
            : "Create your fan account and experience live cricket."}
        </p>

        <div className="auth-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
            type="button"
          >
            Login
          </button>
          <button
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            type="button"
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "signup" && (
            <label>
              Full Name
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
          )}

          <label>
            Email Address
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login to Krikbuzz →"
                : "Create Account →"}
          </button>
        </form>

        <p className="auth-footer">
          Live scores · Fan predictions · Match experience
        </p>
      </section>
    </main>
  );
}