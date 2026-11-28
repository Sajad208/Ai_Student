import { useState } from "react";
import { Sparkles } from "lucide-react";

import ChatInput from "./ChatInput";
import "./ChatArea.css";

function ChatArea() {

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  function sendMessage() {

    if (!message.trim()) return;

    const newMessage = {
      text: message,
      sender: "user"
    };

    setMessages((prevMessages) => [
      ...prevMessages,
      newMessage
    ]);

    setMessage("");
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

          messages.map((msg, index) => (

            <div
              className="user-message"
              key={index}
            >
              {msg.text}
            </div>

          ))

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