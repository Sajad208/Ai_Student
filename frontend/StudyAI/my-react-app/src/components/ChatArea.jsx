import { useState } from "react";
import { Sparkles } from "lucide-react";

import ChatInput from "./ChatInput";
import "./ChatArea.css";

function ChatArea() {

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  async function sendMessage() {

    if (!message.trim() || loading) return;

    const userText = message;
    const newMessage = {
      text: userText,
      sender: "user"
    };

    setMessages((prevMessages) => [
      ...prevMessages,
      newMessage
    ]);

    setMessage("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: userText }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setMessages((prevMessages) => [
        ...prevMessages,
        { text: data.reply, sender: "ai" }
      ]);
    } catch (err) {
      setMessages((prevMessages) => [
        ...prevMessages,
        { text: `Error: ${err.message}`, sender: "ai" }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (

    <section className="chat-area">

      <div className="chat-header">

        <div>
          <h3>AI Study Assistant</h3>
          <p>Your personal learning agent</p>
        </div>

        <Sparkles size={23} />

      </div>

      <div className="chat-content">

        {messages.length === 0 ? (

          <div className="welcome">

            <div className="welcome-icon">
              <Sparkles size={35} />
            </div>

            <h1>Welcome to StudyMate AI</h1>

            <p>
              Your intelligent study companion.
              Ask questions about your documents
              and improve your learning.
            </p>

            <div className="suggestions">

              <button onClick={() =>
                setMessage("Summarize my documents")
              }>
                Summarize my documents
              </button>

              <button onClick={() =>
                setMessage("Explain difficult topics")
              }>
                Explain difficult topics
              </button>

              <button onClick={() =>
                setMessage("Generate practice questions")
              }>
                Generate practice questions
              </button>

            </div>

          </div>

        ) : (

          <>
            {messages.map((msg, index) => (
              <div
                className={msg.sender === "user" ? "user-message" : "ai-message"}
                key={index}
              >
                {msg.text}
              </div>
            ))}

            {loading && (
              <div className="ai-message">Thinking...</div>
            )}
          </>

        )}

      </div>

      <ChatInput
        message={message}
        setMessage={setMessage}
        sendMessage={sendMessage}
      />

    </section>

  );
}

export default ChatArea;