import matchRoutes from "./routes/match.routes.js";
import { startSimulator } from "./services/simulator.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import predictionRoutes from "./routes/prediction.routes.js";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import { setupWebSocket } from "./websocket/hub.js";
import fanRoutes from "./routes/fan.routes.js";
import aiRoutes from "./routes/ai.routes.js";
dotenv.config();

const app = express();

// Middleware
const allowedOrigins = [
  "http://localhost:3000",
  process.env.CLIENT_URL,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());

// Health API
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Authentication APIs
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", fanRoutes);
app.use("/api/ai", aiRoutes);

// Create HTTP server
const server = createServer(app);

// Attach WebSocket
setupWebSocket(server);

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

await startSimulator();

server.listen(PORT, () => {
  console.log(`Krikbuzz backend running on port ${PORT}`);
});
};

startServer();
