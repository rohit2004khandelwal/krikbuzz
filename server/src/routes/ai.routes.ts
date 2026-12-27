import { Router } from "express";
import { generateAIText } from "../services/ai.js";

const router = Router();

router.get("/test", async (_req, res) => {
  try {
    const answer = await generateAIText(
      "You are a cricket commentator. In one short sentence, comment on a batter hitting a boundary."
    );

    return res.json({
      status: "ok",
      provider: "Google Gemini",
      answer,
    });
  } catch (error) {
    console.error("Gemini test error:", error);

    return res.status(502).json({
      status: "error",
      message:
        error instanceof Error ? error.message : "Gemini request failed",
    });
  }
});

export default router;