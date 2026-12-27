import { scoreCompletedOver } from "./predictionScoring.js";
import Ball from "../models/Ball.js";
import { broadcastBall } from "../websocket/hub.js";
import { generateCommentary } from "./ai.js";
import { broadcastCommentary } from "../websocket/hub.js";

const MATCH_ID = "demo";
const INTERVAL = 3000;

const batsmen = [
  "Rohit Sharma",
  "Virat Kohli",
  "Shubman Gill",
  "KL Rahul",
  "Suryakumar Yadav",
];

const bowlers = [
  "Jasprit Bumrah",
  "Mohammed Siraj",
  "Ravindra Jadeja",
];

let seq = 0;
let innings = 1;
let legalBalls = 0;
let wickets = 0;
let batsmanIndex = 0;
let bowlerIndex = 0;
let generating = false;

let lastAICommentaryAt = 0;
let aiCommentaryInProgress = false;

const AI_COMMENTARY_INTERVAL = 6000;

const randomItem = <T,>(items: T[]): T => {
  return items[Math.floor(Math.random() * items.length)];
};


async function generateBallCommentary(
  ball: {
    matchId: string;
    seq: number;
    batsman: string;
    bowler: string;
    runs: number;
    extras: number;
    isWicket: boolean;
    over: number;
    ball: number;
  }
) {
  const now = Date.now();

  if (aiCommentaryInProgress) return;

  if (now - lastAICommentaryAt < AI_COMMENTARY_INTERVAL) {
    return;
  }

  lastAICommentaryAt = now;
  aiCommentaryInProgress = true;

  try {
    const commentary = await generateCommentary(ball);

    // Update the already saved delivery
    const updatedBall = await Ball.findOneAndUpdate(
      {
        matchId: ball.matchId,
        seq: ball.seq,
      },
      {
        $set: { commentary },
      },
      { new: true }
    ).lean();

    if (updatedBall) {
      broadcastCommentary(
        ball.matchId,
        ball.seq,
        commentary
      );

      console.log(`AI commentary updated for ball ${ball.seq}`);
    }
  } catch (error) {
    console.error("AI commentary failed:", error);
    // Original fallback commentary remains in the database.
  } finally {
    aiCommentaryInProgress = false;
  }
}

async function generateBall() {
  if (generating) return;

  generating = true;

  try {
    // Start a new innings after 20 overs or 10 wickets
    if (legalBalls >= 120 || wickets >= 10) {
      innings++;
      legalBalls = 0;
      wickets = 0;
      batsmanIndex = 0;
      bowlerIndex = 0;
    }

    const isExtra = Math.random() < 0.08;
    const isWicket = !isExtra && Math.random() < 0.04;

    const runs = isWicket
      ? 0
      : isExtra
        ? 0
        : randomItem([0, 1, 1, 2, 2, 3, 4, 4, 6]);

    const extras = isExtra ? 1 : 0;
    const isLegal = !isExtra;

    const over = Math.floor(legalBalls / 6);
    const ball = (legalBalls % 6) + 1;

    seq++;

    const ballData = {
      matchId: MATCH_ID,
      seq,
      innings,
      over,
      ball,
      batsman: batsmen[batsmanIndex],
      bowler: bowlers[bowlerIndex],
      runs,
      extras,
      extraType: isExtra ? "wide" : null,
      isWicket,
      wicketType: isWicket ? "bowled" : null,
      isLegal,
      commentary: isWicket
        ? `${bowlers[bowlerIndex]} strikes! Wicket falls.`
        : isExtra
          ? "Wide delivery! One extra run."
          : runs === 6
            ? "SIX! That's a massive hit!"
            : runs === 4
              ? "FOUR! Beautiful boundary!"
              : `${runs} run${runs === 1 ? "" : "s"} taken.`,
    };

    // Save the delivery before broadcasting it
    const savedBall = await Ball.create(ballData);

    if (isLegal) {
      legalBalls++;
    }

    if (isWicket) {
      wickets++;
      batsmanIndex = (batsmanIndex + 1) % batsmen.length;
    }

    if (legalBalls > 0 && legalBalls % 6 === 0) {
      bowlerIndex = (bowlerIndex + 1) % bowlers.length;
    }

    // Broadcast only after successful database save
    // Broadcast only after successful database save
broadcastBall(savedBall.toObject());
// Generate AI commentary in background without blocking live feed
void generateBallCommentary({
  matchId: MATCH_ID,
  seq: savedBall.seq,
  batsman: savedBall.batsman,
  bowler: savedBall.bowler,
  runs: savedBall.runs,
  extras: savedBall.extras,
  isWicket: savedBall.isWicket,
  over: savedBall.over,
  ball: savedBall.ball,
});

// Score predictions when an over is completed
try {
  if (isLegal && legalBalls % 6 === 0) {
    await scoreCompletedOver(MATCH_ID, innings, over);
  }

  if (wickets >= 10) {
    await scoreCompletedOver(MATCH_ID, innings, over);
  }
} catch (error) {
  console.error("Prediction scoring failed:", error);
}

    console.log(
      `Ball ${seq}: ${runs + extras} runs | Innings ${innings} | ${over}.${ball}`
    );

  } catch (error) {
  console.error("Simulator error:", error);

  // Recover sequence from MongoDB to prevent duplicate deliveries
  try {
    const latestBall = await Ball.findOne({
      matchId: MATCH_ID,
    })
      .sort({ seq: -1 })
      .select("seq")
      .lean();

    seq = Math.max(seq, latestBall?.seq ?? 0);
  } catch (recoveryError) {
    console.error("Sequence recovery failed:", recoveryError);
  }
} finally {
  generating = false;
}
}
export async function simulateOneBall() {
  await generateBall();
}
export async function startSimulator() {
  const lastBall = await Ball.findOne({
    matchId: MATCH_ID,
  })
    .sort({ seq: -1 })
    .lean();

  seq = lastBall?.seq ?? 0;
  innings = lastBall?.innings ?? 1;

  legalBalls = await Ball.countDocuments({
    matchId: MATCH_ID,
    innings,
    isLegal: true,
  });

  wickets = await Ball.countDocuments({
    matchId: MATCH_ID,
    innings,
    isWicket: true,
  });

  console.log("Starting live cricket simulator...");

  // Generate one ball immediately, then every 3 seconds
  await generateBall();

  setInterval(() => {
    void generateBall();
  }, INTERVAL);
}
