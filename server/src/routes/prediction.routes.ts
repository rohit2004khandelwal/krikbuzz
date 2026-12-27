import { Router } from "express";
import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";
import Ball from "../models/Ball.js";
import { authenticate, AuthRequest } from "../middleware/auth.js";

const router = Router();

// Submit a prediction
router.post("/:id/predictions", authenticate, async (req: AuthRequest, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const matchId = req.params.id;

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({ message: "Invalid prediction details" });
    }

    // Prediction must be submitted before the first delivery of that over.
    const overStarted = await Ball.exists({
      matchId,
      innings,
      over,
    });

    if (overStarted) {
      return res.status(409).json({
        message: "This over has already started. Prediction is locked.",
      });
    }

    const prediction = await Prediction.create({
      userId: new mongoose.Types.ObjectId(req.user!.id),
      matchId,
      innings,
      over,
      bucket,
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted for this over",
      });
    }

    console.error("Prediction error:", error);
    return res.status(500).json({ message: "Unable to submit prediction" });
  }
});

// Leaderboard
router.get("/:id/leaderboard", async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      { $match: { matchId: req.params.id, isScored: true } },
      {
        $group: {
          _id: "$userId",
          points: { $sum: "$points" },
          predictions: { $sum: 1 },
        },
      },
      { $sort: { points: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          points: 1,
          predictions: 1,
        },
      },
    ]);

    return res.json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error);
    return res.status(500).json({ message: "Unable to load leaderboard" });
  }
});

export default router;