import Prediction from "../models/Prediction.js";
import Ball from "../models/Ball.js";

function getBucket(runs: number): "0-5" | "6-10" | "11+" {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
}

function getBucketValue(bucket: string): number {
  if (bucket === "0-5") return 0;
  if (bucket === "6-10") return 1;
  return 2;
}

export async function scoreCompletedOver(
  matchId: string,
  innings: number,
  over: number
) {
  const balls = await Ball.find({ matchId, innings, over }).lean();

  const legalBalls = balls.filter((ball) => ball.isLegal).length;
  const wickets = balls.filter((ball) => ball.isWicket).length;

  // Score after 6 legal balls, or when the innings ends.
  if (legalBalls < 6 && wickets < 10) return;

  const totalRuns = balls.reduce(
    (sum, ball) => sum + ball.runs + ball.extras,
    0
  );

  const actualBucket = getBucket(totalRuns);
  const actualValue = getBucketValue(actualBucket);

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    isScored: false,
  });

  for (const prediction of predictions) {
    const predictedValue = getBucketValue(prediction.bucket);

    prediction.points =
      predictedValue === actualValue
        ? 10
        : Math.abs(predictedValue - actualValue) === 1
          ? 3
          : 0;

    prediction.isScored = true;
    await prediction.save();
  }

  console.log(
    `Predictions scored: Innings ${innings}, Over ${over}, Runs ${totalRuns}`
  );
}