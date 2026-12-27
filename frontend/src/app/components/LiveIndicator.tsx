
"use client";

interface LiveIndicatorProps {
  connected: boolean;
}

export default function LiveIndicator({
  connected,
}: LiveIndicatorProps) {
  return (
    <div className="live-indicator">
      <span
        className={`live-dot ${
          connected ? "online" : "offline"
        }`}
      />
      {connected ? "LIVE" : "CONNECTING..."}
    </div>
  );
}
