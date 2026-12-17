import { Send, Plus } from "lucide-react";
import "./ChatInput.css";

function ChatInput({ message, setMessage, sendMessage }) {
  return (
    <div className="chat-input-container">
      <div className="chat-input-box">
        <button
          type="button"
          className="input-action-btn"
          title="Add source"
        >
          <Plus size={20} />
        </button>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Ask StudyMate..."
          rows={1}
        />

        <button
          type="button"
          className="send-button"
          onClick={sendMessage}
          disabled={!message.trim()}
          title="Send message"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}

export default ChatInput;