
"use client";

import { useEffect, useState } from "react";
import LiveIndicator from "./LiveIndicator";
import BallFeed from "./BallFeed";
import PredictionPanel from "./PredictionPanel";
import FanZone from "./FanZone";
import { API_URL, WS_URL } from "../../lib/api";

interface Ball {
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  isWicket: boolean;
  commentary: string;
  isLegal: boolean;
}

export default function LiveScoreboard() {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout>;

    async function connect() {
      try {
        const response = await fetch(
          `${API_URL}/api/matches/demo/balls?since=0`
        );

        if (!response.ok) {
          throw new Error("Unable to load match");
        }

        const data = await response.json();

        if (!active) return;

        const initialBalls: Ball[] = data.balls;
        setBalls(initialBalls);
        setLoading(false);
        setError("");

        const lastSeq = initialBalls.reduce(
          (max, ball) => Math.max(max, ball.seq),
          0
        );

        socket = new WebSocket(
          `${WS_URL}/ws?matchId=demo&since=${lastSeq}`
        );

        socket.onopen = () => {
          if (active) setConnected(true);
        };

        socket.onmessage = (event) => {
          const message = JSON.parse(event.data);

          if (message.type === "commentary") {
            setBalls((previous) =>
              previous.map((ball) =>
                ball.seq === message.seq
                  ? { ...ball, commentary: message.commentary }
                  : ball
              )
            );
            return;
          }

          if (message.type !== "ball") return;

          setBalls((previous) => {
            if (previous.some((b) => b.seq === message.seq)) {
              return previous;
            }
            return [...previous, message];
          });
        };

        socket.onclose = () => {
          if (!active) return;
          setConnected(false);
          retryTimer = setTimeout(connect, 2000);
        };

        socket.onerror = () => {
          socket?.close();
        };
      } catch {
        if (!active) return;
        setError("Unable to connect to live match.");
        setLoading(false);
        retryTimer = setTimeout(connect, 3000);
      }
    }

    void connect();

    return () => {
      active = false;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, []);

  const currentInnings = Math.max(
    1,
    ...balls.map((ball) => ball.innings)
  );

  const inningsBalls = balls.filter(
    (ball) => ball.innings === currentInnings
  );

  const totalRuns = inningsBalls.reduce(
    (sum, ball) => sum + ball.runs + ball.extras,
    0
  );

  const wickets = inningsBalls.filter(
    (ball) => ball.isWicket
  ).length;

  const legalBalls = inningsBalls.filter(
    (ball) => ball.isLegal
  ).length;

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate =
    legalBalls > 0
      ? (totalRuns / (legalBalls / 6)).toFixed(2)
      : "0.00";

  const lastSixBalls = inningsBalls.slice(-6);

  const boundaries = inningsBalls.filter(
    (ball) => ball.runs === 4 || ball.runs === 6
  ).length;

  const totalExtras = inningsBalls.reduce(
    (sum, ball) => sum + ball.extras,
    0
  );

  return (
    <main className="match-page">
      <header className="topbar">
        <h1>🏏 KRIKBUZZ LIVE</h1>
        <LiveIndicator connected={connected} />
      </header>

      <section className="match-banner">
        <p className="eyebrow">INTERNATIONAL T20 · DEMO MATCH</p>
        <h2>
          INDIA <span>VS</span> AUSTRALIA
        </h2>
        <p>Live cricket, every ball matters.</p>
      </section>

      <section className="score-card">
        <div className="score-heading">
          <span>
            {currentInnings % 2 === 1 ? "INDIA" : "AUSTRALIA"} · INNINGS{" "}
            {currentInnings}
          </span>
          <span>LIVE SCORE</span>
        </div>

        {loading ? (
          <p>Loading scoreboard...</p>
        ) : (
          <>
            <div className="main-score">
              {totalRuns}/{wickets}
            </div>
            <div className="score-meta">
              <span>Overs: {overs}</span>
              <span>Run rate: {runRate}</span>
            </div>
          </>
        )}
      </section>

      <section className="match-stats">
        <div className="stats-heading">
          <h3>Recent Deliveries</h3>
          <span>LAST 6 BALLS</span>
        </div>

        <div className="recent-balls">
          {lastSixBalls.length === 0 ? (
            <p>Waiting for deliveries...</p>
          ) : (
            lastSixBalls.map((ball) => (
              <div
                key={ball.seq}
                className={`ball-chip ${ball.isWicket ? "wicket" : ""}`}
              >
                {ball.isWicket ? "W" : ball.runs + ball.extras}
              </div>
            ))
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <span>Boundaries</span>
            <strong>{boundaries}</strong>
          </div>

          <div className="stat-box">
            <span>Total Extras</span>
            <strong>{totalExtras}</strong>
          </div>

          <div className="stat-box">
            <span>Deliveries</span>
            <strong>{inningsBalls.length}</strong>
          </div>
        </div>
      </section>

      {error && <p role="alert">{error}</p>}

      <PredictionPanel
        innings={currentInnings}
        over={
          inningsBalls.length > 0
            ? inningsBalls[inningsBalls.length - 1].over + 1
            : 0
        }
      />

      <BallFeed balls={inningsBalls} />
      <FanZone />
    </main>
  );
}
