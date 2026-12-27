
# 🏏 Krikbuzz Live

**An AI-powered, real-time cricket match centre.**

Krikbuzz Live provides a live cricket experience with ball-by-ball updates, an interactive scoreboard, fan predictions, leaderboard, fan chat and AI-powered match assistance.

## 🚀 Features

- **Live Scoreboard:** Real-time scores, wickets, overs, run rate and recent deliveries.
- **Ball-by-ball Feed:** Live updates through WebSockets with sequence-based replay.
- **Match Simulator:** Generates demo match deliveries automatically every 3 seconds.
- **Predictions:** Fans predict runs per over using 0–5, 6–10 and 11+ buckets.
- **Leaderboard:** Points for correct and adjacent predictions.
- **Fan Chat:** Chat with other fans, with AI-based moderation.
- **Ask the Match:** Ask questions answered using stored match statistics.
- **AI Commentary:** AI-generated commentary for match deliveries.
- **Authentication:** Signup, login and role-based admin access.

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Real-time | WebSockets |
| Authentication | JWT, bcrypt |
| AI | Google Gemini API |

## 📁 Project Structure

```text
krikbuzz-live/
├── frontend/
│   ├── src/
│   │   └── app/
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── websocket/
│   ├── .env.example
│   └── package.json
├── README.md
├── ARCHITECTURE.md
└── .gitignore
```

## ⚙️ Local Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd krikbuzz-live
```

### 2. Backend setup

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` and configure your credentials.

Start the backend using the development script defined in `server/package.json`.

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Start the frontend using the development script defined in `frontend/package.json`.

### 4. Open the application

```text
http://localhost:3000
```

Backend health check:

```text
GET http://localhost:5000/api/health
```

Expected response:

```json
{"status":"ok"}
```

## 🔐 Environment Variables

See `server/.env.example` for the required backend configuration.

Never commit real API keys, database passwords, JWT secrets or `.env` files.

## 🧪 Testing the Application

1. Sign up with a new email and password.
2. Log in and open the live scoreboard.
3. Verify that balls arrive through the WebSocket connection.
4. Submit an over prediction and check the leaderboard.
5. Test Fan Chat and Ask the Match.
6. Test the admin simulation endpoint using an admin account.

### Test Accounts

Create test accounts through the signup page.

- Fan account: signup normally; default role is `fan`.
- Admin account: promote a test user to `admin` through the database before logging in again.

Do not publish real passwords or authentication tokens.

## 🤖 AI Usage

Google Gemini is used for:

- Generating concise cricket commentary.
- Moderating fan chat messages.
- Answering match questions using stored match statistics.

AI requests are made from the backend. API keys are stored in environment variables and are never exposed in the browser.

AI commentary is non-blocking; the simulator can continue generating deliveries if an AI request fails.

## 🔌 API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id/balls?since=0` | Retrieve deliveries |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | View leaderboard |
| GET | `/api/matches/:id/chat` | Retrieve chat |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask the match |
| POST | `/api/matches/:id/simulate` | Admin-only simulation |

### WebSocket

Connect using:

```text
/ws?matchId=demo&since=0
```

Ball events contain a monotonically increasing `seq` value. Clients can reconnect using their last received sequence number.

## 🌐 Live Demo

**Live URL:** [ADD DEPLOYED FRONTEND URL]

**GitHub:** [ADD GITHUB REPOSITORY URL]

## 📌 Current Status

This project includes a working local demo. Refer to the live deployment and test instructions above for the submitted version.

## 👨‍💻 Built for India AI Open – Round 2

**Project:** Krikbuzz Live  
**Role:** Full Stack Developer
