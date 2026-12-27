
"use client";

import { useEffect, useState, FormEvent } from "react";
import { API_URL } from "../../lib/api";

interface Message {
  _id: string;
  userName: string;
  text: string;
}

export default function FanZone() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [chatError, setChatError] = useState("");
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState(false);

  async function loadMessages() {
    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/chat`
      );
      if (!response.ok) return;
      const data = await response.json();
      setMessages(data.messages || []);
    } catch {
      setChatError("Unable to load fan chat.");
    }
  }

  useEffect(() => {
    void loadMessages();
    const timer = setInterval(() => void loadMessages(), 4000);
    return () => clearInterval(timer);
  }, []);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("krikbuzz_token");

    if (!token) {
      setChatError("Please login to send a message.");
      return;
    }

    if (!text.trim()) return;

    setSending(true);
    setChatError("");

    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send message");
      }

      setText("");
      await loadMessages();
    } catch (error) {
      setChatError(
        error instanceof Error ? error.message : "Chat failed"
      );
    } finally {
      setSending(false);
    }
  }

  async function askMatch(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;

    setAsking(true);
    setAnswer("");

    try {
      const response = await fetch(
        `${API_URL}/api/matches/demo/ask`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to answer");
      }

      setAnswer(data.answer);
    } catch (error) {
      setAnswer(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setAsking(false);
    }
  }

  return (
    <section className="fan-zone">
      <div className="fan-zone-grid">
        <div className="fan-card">
          <h2>💬 Fan Chat</h2>
          <p className="fan-subtitle">Talk cricket with other fans</p>

          <div className="fan-messages">
            {messages.length === 0 ? (
              <p className="fan-empty">No messages yet. Start the conversation!</p>
            ) : (
              messages.map((message) => (
                <div className="fan-message" key={message._id}>
                  <strong>{message.userName}</strong>
                  <p>{message.text}</p>
                </div>
              ))
            )}
          </div>

          <form className="fan-chat-form" onSubmit={sendMessage}>
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Share your thoughts..."
              maxLength={500}
            />
            <button type="submit" disabled={sending || !text.trim()}>
              {sending ? "..." : "Send"}
            </button>
          </form>

          {chatError && <p className="fan-error" role="alert">{chatError}</p>}
        </div>

        <div className="fan-card">
          <h2>🤖 Ask the Match</h2>
          <p className="fan-subtitle">
            Ask questions about recorded match statistics
          </p>

          <form className="ask-form" onSubmit={askMatch}>
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="e.g. What is the current score?"
              maxLength={300}
            />
            <button type="submit" disabled={asking || !question.trim()}>
              {asking ? "Thinking..." : "Ask"}
            </button>
          </form>

          <div className="ask-answer" aria-live="polite">
            {answer || "Try asking about the score, wickets, overs, boundaries or last ball."}
          </div>
          <p className="ask-source">Answers are based on stored match data.</p>
        </div>
      </div>
    </section>
  );
}
