
import { Server } from "http";
import { WebSocket, WebSocketServer } from "ws";
import Ball from "../models/Ball.js";

interface ClientState {
  ws: WebSocket;
  matchId: string;
  lastSeq: number;
  replaying: boolean;
  pending: any[];
}

const clients = new Set<ClientState>();

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
  });

  wss.on("connection", async (ws, req) => {
    const url = new URL(
      req.url || "/",
      "http://localhost"
    );

    const matchId = url.searchParams.get("matchId");
    const sinceValue = Number(
      url.searchParams.get("since") || 0
    );

    if (
      !matchId ||
      !Number.isSafeInteger(sinceValue) ||
      sinceValue < 0
    ) {
      ws.close(1008, "Invalid matchId or sequence");
      return;
    }

    const client: ClientState = {
      ws,
      matchId,
      lastSeq: sinceValue,
      replaying: true,
      pending: [],
    };

    clients.add(client);

    ws.on("close", () => {
      clients.delete(client);
    });

    ws.on("error", () => {
      clients.delete(client);
    });

    try {
      // Fetch every missed ball in sequence order
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: sinceValue },
      })
        .sort({ seq: 1 })
        .lean();

      // Send missed balls first
      for (const ball of missedBalls) {
        sendBall(client, ball);
      }

      // Deliver balls generated during replay
      client.pending.sort((a, b) => a.seq - b.seq);

      for (const ball of client.pending) {
        if (ball.seq > client.lastSeq) {
          sendBall(client, ball);
        }
      }

      client.pending = [];
      client.replaying = false;

    } catch (error) {
      console.error("Replay failed:", error);
      clients.delete(client);
      ws.close(1011, "Replay failed");
    }
  });

  console.log("WebSocket hub initialized");

  return wss;
}

function sendBall(client: ClientState, ball: any) {
  if (client.ws.readyState !== WebSocket.OPEN) {
    return;
  }

  if (ball.seq <= client.lastSeq) {
    return;
  }

  client.ws.send(
    JSON.stringify({
      type: "ball",
      ...ball,
    })
  );

  client.lastSeq = ball.seq;
}

// Broadcast newly generated ball to all fans
export function broadcastBall(ball: any) {
  for (const client of clients) {
    if (client.matchId !== ball.matchId) {
      continue;
    }

    if (client.replaying) {
      client.pending.push(ball);
      continue;
    }

    sendBall(client, ball);
  }
}

// Broadcast AI-generated commentary for an existing delivery
export function broadcastCommentary(
  matchId: string,
  seq: number,
  commentary: string
) {
  for (const client of clients) {
    if (
      client.matchId !== matchId ||
      client.ws.readyState !== WebSocket.OPEN
    ) {
      continue;
    }

    client.ws.send(
      JSON.stringify({
        type: "commentary",
        seq,
        commentary,
      })
    );
  }
}
