import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";

import ChatInput from "./ChatInput";
import "./ChatArea.css";

function formatAiText(text) {
  if (!text) return "";
  return text.replace(/\s+([A-Dأ-د]\))/g, "\n- **$1**");
}

function ChatArea({ selectedFileIds = [], studioTrigger = null }) {

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyStartIndex, setHistoryStartIndex] = useState(0);

  // عند تغيير الملفات المختارة: نُبقي المحادثة ظاهرة على الشاشة، لكن نبدأ سياقاً نظيفاً للـ AI من هذه النقطة
  useEffect(() => {
    setHistoryStartIndex(messages.length);
  }, [selectedFileIds.join(",")]);

  // تنفيذ الأداة المختارة من Studio تلقائياً عند الضغط عليها
  useEffect(() => {
    if (studioTrigger && studioTrigger.text) {
      sendMessage(studioTrigger.text);
    }
  }, [studioTrigger]);

  async function sendMessage(overrideText) {

    const textToSend = typeof overrideText === "string" ? overrideText : message;

    if (!textToSend.trim() || loading) return;

    const userText = textToSend;
    const newMessage = {
      text: userText,
      sender: "user"
    };

    const relevantMessages = messages.slice(historyStartIndex);
    const history = relevantMessages.slice(-8).map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    }));

    setMessages((prevMessages) => [
      ...prevMessages,
      newMessage
    ]);

    if (typeof overrideText !== "string") {
      setMessage("");
    }
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
     const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const res = await fetch(`${API_URL}/chat`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    message: userText,
    history,
    fileIds: selectedFileIds,
  }),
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
          <p>
            {selectedFileIds.length > 0
              ? `Discussing ${selectedFileIds.length} selected source(s)`
              : "No source selected (select a file from the left)"}
          </p>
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
                sendMessage("Summarize the selected documents")
              }>
                Summarize the selected documents
              </button>

              <button onClick={() =>
                sendMessage("Explain difficult topics")
              }>
                Explain difficult topics
              </button>

              <button onClick={() =>
                sendMessage("Quiz me one question at a time")
              }>
                Quiz me one question at a time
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
                {msg.sender === "ai" ? (
                  <ReactMarkdown>{formatAiText(msg.text)}</ReactMarkdown>
                ) : (
                  msg.text
                )}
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