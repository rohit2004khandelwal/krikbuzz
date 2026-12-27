
"use client";

interface Ball {
  seq: number;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  isWicket: boolean;
  commentary: string;
}

interface BallFeedProps {
  balls: Ball[];
}

export default function BallFeed({ balls }: BallFeedProps) {
  return (
    <section className="ball-feed">
      <div className="ball-feed-heading">
        <div>
          <h2>Ball by Ball</h2>
          <p>Live delivery commentary</p>
        </div>
        <span>{balls.length} deliveries</span>
      </div>

      {balls.length === 0 ? (
        <p className="ball-empty">Waiting for deliveries...</p>
      ) : (
        [...balls].reverse().map((ball) => (
          <article className="ball-feed-row" key={ball.seq}>
            <div className="ball-feed-number">
              {ball.over}.{ball.ball}
            </div>

            <div className="ball-feed-details">
              <strong>{ball.batsman || "Batter"}</strong>
              <p>{ball.commentary || "Delivery completed"}</p>
            </div>

            <span
              className={`ball-feed-badge ${
                ball.isWicket ? "wicket" : ""
              }`}
            >
              {ball.isWicket ? "W" : ball.runs + ball.extras}
            </span>
          </article>
        ))
      )}
    </section>
  );
}
