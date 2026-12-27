
import { Router } from "express";
import Ball from "../models/Ball.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { simulateOneBall } from "../services/simulator.js";

const router = Router();

// Get available matches
router.get("/", (req, res) => {
  res.json([
    {
      id: "demo",
      name: "Krikbuzz Live Demo",
      status: "live",
      team1: "India",
      team2: "Australia",
      format: "T20",
    },
  ]);
});

// Get balls after a particular sequence number
router.get("/:id/balls", async (req, res) => {
  try {
    const since = Number(req.query.since ?? 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number",
      });
    }

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .lean();

    return res.json({ balls });

  } catch (error) {
    console.error("Fetch balls error:", error);

    return res.status(500).json({
      message: "Unable to fetch balls",
    });
  }
});
router.post(
  "/:id/simulate",
  authenticate,
  requireRole("admin"),
  async (req, res) => {
    try {
      if (req.params.id !== "demo") {
        return res.status(404).json({ message: "Match not found" });
      }

      await simulateOneBall();

      return res.json({ message: "One ball simulated successfully" });
    } catch (error) {
      console.error("Simulation error:", error);
      return res.status(500).json({ message: "Simulation failed" });
    }
  }
);
export default router;
