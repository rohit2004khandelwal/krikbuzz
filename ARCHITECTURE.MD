
# Krikbuzz Live – System Architecture

## 1. High-Level Architecture

```mermaid
flowchart TD
    U[Fan / Admin Browser] --> F[Next.js Frontend]
    F -->|REST API + JWT| B[Express Backend]
    F <-->|WebSocket| W[WebSocket Hub]
    B --> M[(MongoDB Atlas)]
    W --> M
    S[Match Simulator] --> M
    S --> W
    B --> A[Google Gemini API]
    A --> B
```

## 2. Main Components

### Frontend
- Next.js and React application.
- Displays live scoreboard and ball feed.
- Provides authentication, predictions, leaderboard, fan chat and Ask the Match.
- Connects to the backend using REST APIs and WebSockets.

### Backend
- Express API server.
- JWT-based authentication and role authorization.
- Match, prediction and fan interaction routes.
- WebSocket connection management and delivery replay.

### Match Simulator
- Generates demo match deliveries at a 3-second interval.
- Persists each delivery in MongoDB.
- Broadcasts new deliveries to connected clients.
- Uses monotonically increasing sequence numbers.

### AI Service
- Google Gemini API integration.
- Generates short cricket commentary.
- Moderates chat messages.
- Answers questions using facts calculated from stored match data.

### Database
MongoDB stores persistent application data.

## 3. Data Model

### User
- name
- email
- passwordHash
- role (`fan` or `admin`)

### Ball
- matchId
- seq
- innings
- over
- ball
- batsman
- bowler
- runs
- extras
- isWicket
- isLegal
- commentary

### Prediction
- userId
- matchId
- innings
- over
- bucket
- points

### ChatMessage
- matchId
- userId
- text
- createdAt

## 4. Real-Time Data Flow

1. The simulator generates a delivery.
2. The delivery is saved in MongoDB.
3. The WebSocket hub broadcasts the ball event.
4. Connected clients update their scoreboards.
5. Reconnecting clients provide their last received sequence number.
6. The backend replays missed deliveries.

## 5. Prediction Flow

1. An authenticated fan selects a runs bucket for an over.
2. The backend validates the prediction.
3. Predictions are locked when the over starts.
4. At over completion, actual runs are calculated from stored deliveries.
5. Predictions receive points:
   - Exact bucket: 10 points.
   - Adjacent bucket: 3 points.
   - Incorrect bucket: 0 points.
6. Leaderboard aggregates user scores.

## 6. Security

- Passwords are hashed using bcrypt.
- JWT protects authenticated endpoints.
- Admin-only routes use role authorization.
- Environment variables store secrets.
- Chat messages are rate-limited and moderated.

## 7. Engineering Trade-offs and Limitations

- The demo simulator uses a single backend process to avoid duplicate deliveries.
- In-memory chat rate limiting is suitable for a single instance; distributed deployments require shared rate-limit storage such as Redis.
- MongoDB provides persistence for match events and user data.
- AI commentary is non-blocking so a slow AI response does not stop match simulation.
- AI-generated answers are grounded in calculated match facts, but should still be validated against stored records.
- A production deployment should use an always-on backend instance for continuous simulation.
- For very high fan counts, WebSocket fanout can be scaled using a shared pub/sub system such as Redis.

## 8. Future Improvements

- Integrate verified live cricket data providers.
- Add Redis-based WebSocket fanout.
- Add distributed rate limiting.
- Improve innings and match completion logic.
- Add monitoring, logging and automated tests.
- Scale the simulator and API independently.
