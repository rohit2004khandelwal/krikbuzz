
"use client";

import { useEffect, useState } from "react";
import { API_URL } from "../../lib/api";

interface PredictionPanelProps {
  innings: number;
  over: number;
}

interface LeaderboardUser {
  userId: string;
  name: string;
  points: number;
  predictions: number;
}

export default function PredictionPanel({
  innings,
  over,
}: PredictionPanelProps) {
  const [bucket, setBucket] = useState("6-10");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);

  async function loadLeaderboard() {
    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/leaderboard`
      );

      if (!response.ok) return;

      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
    } catch {
      console.error("Unable to load leaderboard");
    }
  }

  useEffect(() => {
    void loadLeaderboard();
  }, []);

  async function submitPrediction() {
    const token = localStorage.getItem("krikbuzz_token");

    if (!token) {
      setMessage("Please login first.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/predictions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            innings,
            over,
            bucket,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Prediction failed");
      }

      setMessage("Prediction submitted successfully!");
      await loadLeaderboard();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="prediction-panel">
      <div className="prediction-heading">
        <div>
          <h2>Make Your Prediction</h2>
          <p>Predict the total runs in the upcoming over.</p>
        </div>
        <span className="prediction-tag">FAN ZONE</span>
      </div>

      <p className="prediction-over">
        INNINGS {innings} · OVER {over + 1}
      </p>

      <div className="prediction-options">
        {["0-5", "6-10", "11+"].map((option) => (
          <button
            key={option}
            type="button"
            className={bucket === option ? "selected" : ""}
            onClick={() => setBucket(option)}
          >
            {option} runs
          </button>
        ))}
      </div>

      <button
        className="prediction-submit"
        onClick={submitPrediction}
        disabled={saving}
      >
        {saving ? "Submitting..." : "Submit Prediction"}
      </button>

      {message && (
        <p className="prediction-message" role="status">
          {message}
        </p>
      )}

      <div className="leaderboard-section">
        <div className="leaderboard-heading">
          <div>
            <h3>Fan Leaderboard</h3>
            <p>Top predictors of this match</p>
          </div>
          <button onClick={loadLeaderboard}>Refresh</button>
        </div>

        {leaderboard.length === 0 ? (
          <p className="leaderboard-empty">
            No scored predictions yet. Be the first to play!
          </p>
        ) : (
          leaderboard.map((player, index) => (
            <div className="leaderboard-row" key={player.userId}>
              <span className="leaderboard-rank">#{index + 1}</span>
              <strong>{player.name}</strong>
              <span>{player.points} pts</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
