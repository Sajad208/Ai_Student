import {
  Send,
  Paperclip,
  Plus,
  Sparkles
} from "lucide-react";

import "./ChatInput.css";

function ChatInput({ message, setMessage, sendMessage }) {

  return (

    <div className="chat-input-container">

      <div className="chat-input-box">

        {/* INPUT AREA */}

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Ask anything about your study materials..."
          rows={2}
        />

        {/* INPUT ACTIONS */}

        <div className="chat-input-actions">

          <div className="input-left-actions">

            <button
              className="input-action-btn"
              title="Add source"
            >
              <Plus size={20} />
            </button>

            <button
              className="input-action-btn"
              title="Attach file"
            >
              <Paperclip size={19} />
            </button>

            <span className="input-hint">
              Add sources or ask a question
            </span>

          </div>

          <button
            className="send-button"
            onClick={sendMessage}
            disabled={!message.trim()}
            title="Send message"
          >
            <Send size={19} />
          </button>

        </div>

      </div>

      {/* FOOTER */}

      <div className="chat-input-footer">

        <Sparkles size={13} />

        <span>
          StudyMate AI can make mistakes. Verify important information.
        </span>

      </div>

    </div>

  );
}

export default ChatInput;