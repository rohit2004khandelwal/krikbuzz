
import { Router } from "express";
import mongoose from "mongoose";
import Ball from "../models/Ball.js";
import User from "../models/User.js";
import ChatMessage from "../models/ChatMessage.js";
import { authenticate, AuthRequest } from "../middleware/auth.js";
import {
  moderateChat,
  answerMatchQuestion,
} from "../services/ai.js";

const router = Router();

// 5 messages per 10 seconds per user
const messageTimes = new Map<string, number[]>();

function isAllowed(userId: string): boolean {
  const now = Date.now();

  const recent = (messageTimes.get(userId) || []).filter(
    (time) => now - time < 10_000
  );

  if (recent.length >= 5) {
    messageTimes.set(userId, recent);
    return false;
  }

  recent.push(now);
  messageTimes.set(userId, recent);
  return true;
}

// GET recent chat messages
router.get("/:id/chat", async (req, res) => {
  try {
    const messages = await ChatMessage.find({
      matchId: req.params.id,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error("Chat fetch error:", error);
    return res.status(500).json({
      message: "Unable to load chat",
    });
  }
});

// POST chat message with AI moderation
router.post("/:id/chat", authenticate, async (req: AuthRequest, res) => {
  try {
    const text =
      typeof req.body.text === "string"
        ? req.body.text.trim()
        : "";

    if (!text || text.length > 500) {
      return res.status(400).json({
        message: "Message must contain 1 to 500 characters",
      });
    }

    const userId = req.user!.id;

    if (!isAllowed(userId)) {
      return res.status(429).json({
        message: "Rate limit reached. Try again in a few seconds.",
      });
    }

    // AI moderation: fail closed if Gemini is unavailable.
    let allowed: boolean;

    try {
      allowed = await moderateChat(text);
    } catch (error) {
      console.error("AI moderation unavailable:", error);

      return res.status(503).json({
        message: "Chat moderation is temporarily unavailable. Please retry.",
      });
    }

    if (!allowed) {
      return res.status(422).json({
        message: "Your message was blocked by AI chat moderation.",
      });
    }

    const user = await User.findById(userId).select("name");

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    const message = await ChatMessage.create({
      matchId: req.params.id,
      userId: new mongoose.Types.ObjectId(userId),
      userName: user.name,
      text,
    });

    return res.status(201).json({ message });
  } catch (error) {
    console.error("Chat send error:", error);

    return res.status(500).json({
      message: "Unable to send message",
    });
  }
});

// POST Ask the Match: Gemini answers from stored facts only
router.post("/:id/ask", async (req, res) => {
  try {
    const question =
      typeof req.body.question === "string"
        ? req.body.question.trim()
        : "";

    if (!question || question.length > 300) {
      return res.status(400).json({
        message: "Please enter a question (maximum 300 characters).",
      });
    }

    const balls = await Ball.find({
      matchId: req.params.id,
    })
      .sort({ seq: 1 })
      .lean();

    if (balls.length === 0) {
      return res.json({
        answer: "No match data is available yet.",
        source: "match database",
      });
    }

    const currentInnings = Math.max(
      ...balls.map((ball) => ball.innings)
    );

    const currentBalls = balls.filter(
      (ball) => ball.innings === currentInnings
    );

    const runs = currentBalls.reduce(
      (sum, ball) => sum + ball.runs + ball.extras,
      0
    );

    const wickets = currentBalls.filter(
      (ball) => ball.isWicket
    ).length;

    const legalBalls = currentBalls.filter(
      (ball) => ball.isLegal
    ).length;

    const fours = currentBalls.filter(
      (ball) => ball.runs === 4
    ).length;

    const sixes = currentBalls.filter(
      (ball) => ball.runs === 6
    ).length;

    const totalExtras = currentBalls.reduce(
      (sum, ball) => sum + ball.extras,
      0
    );

    const lastBall = currentBalls[currentBalls.length - 1];

    const facts = {
      matchId: req.params.id,
      innings: currentInnings,
      runs,
      wickets,
      legalBalls,
      overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
      runRate:
        legalBalls > 0
          ? Number((runs / (legalBalls / 6)).toFixed(2))
          : 0,
      fours,
      sixes,
      totalExtras,
      lastDelivery: {
        over: lastBall.over,
        ball: lastBall.ball,
        batsman: lastBall.batsman,
        bowler: lastBall.bowler,
        runs: lastBall.runs,
        extras: lastBall.extras,
        isWicket: lastBall.isWicket,
        commentary: lastBall.commentary,
      },
    };

    try {
      const answer = await answerMatchQuestion(question, facts);

      return res.json({
        answer,
        source: "stored match data",
      });
    } catch (error) {
      console.error("Ask Match AI error:", error);

      return res.status(503).json({
        message: "Match assistant is temporarily unavailable. Please retry.",
      });
    }
  } catch (error) {
    console.error("Ask match error:", error);

    return res.status(500).json({
      message: "Unable to answer question",
    });
  }
});

export default router;
