import { GoogleGenAI } from "@google/genai";

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    throw new Error("Gemini configuration missing in .env");
  }

  return {
    ai: new GoogleGenAI({ apiKey }),
    model,
  };
}

export async function generateAIText(prompt: string): Promise<string> {
  const { ai, model } = getAIClient();

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  const result = response.text?.trim();

  if (!result) throw new Error("Empty Gemini response");

  return result;
}

// Generate a short commentary using only the current delivery facts.
export async function generateCommentary(ball: {
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  isWicket: boolean;
  over: number;
  ball: number;
}): Promise<string> {
  const prompt = `
You are a concise live cricket commentator.
Write exactly one natural sentence about this delivery.
Use ONLY these facts. Do not invent match context, emotions, field placements or events.

Batter: ${ball.batsman}
Bowler: ${ball.bowler}
Over and ball: ${ball.over}.${ball.ball}
Batter runs: ${ball.runs}
Extras: ${ball.extras}
Wicket: ${ball.isWicket}

If wicket is true, mention a wicket.
If runs are 4 or 6, mention the boundary.
Otherwise describe only the recorded runs or extras.
Maximum 22 words.
`;
  return generateAIText(prompt);
}

// Returns a moderation decision. Fail closed if the AI cannot moderate.
export async function moderateChat(text: string): Promise<boolean> {
  const prompt = `
You are a safety moderation classifier for a public cricket fan chat.
Decide whether this message contains targeted abuse, hate, threats,
harassment, or sexually explicit content.

Return ONLY valid JSON:
{"allowed":true}
or
{"allowed":false}

Message:
${JSON.stringify(text)}
`;

  const result = await generateAIText(prompt);
  const cleaned = result.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);

  if (typeof parsed.allowed !== "boolean") {
    throw new Error("Invalid moderation response");
  }

  return parsed.allowed;
}

// The model receives only facts calculated from stored database records.
export async function answerMatchQuestion(
  question: string,
  facts: Record<string, unknown>
): Promise<string> {
  const prompt = `
You are Ask the Match, a cricket statistics assistant.
Answer using ONLY the supplied match facts.
Never invent a score, player statistic, event, or result.
If the facts do not answer the question, say:
"I don't have enough recorded match data to answer that."
Keep the answer concise.

Stored match facts:
${JSON.stringify(facts)}

Fan question:
${question}
`;
  return generateAIText(prompt);
}