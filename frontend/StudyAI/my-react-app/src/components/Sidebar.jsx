import { useRef } from "react";
import "./Sidebar.css";

import {
  Plus,
  BookOpen,
  Trash2
} from "lucide-react";

function Sidebar({
  documents,
  addDocument,
  deleteDocument,
  selectedDocIds = [],
  toggleDocumentSelection,
}) {

  const fileInputRef = useRef(null);

  function handleUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    // Check PDF extension and MIME type
    const isPDF =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      alert("Please select a PDF file!");
      event.target.value = "";
      return;
    }

    addDocument(file);

    // Allow selecting the same file again
    event.target.value = "";
  }

  function openFilePicker() {
    fileInputRef.current.click();
  }

  function handleDelete(event, document) {
    event.preventDefault();
    event.stopPropagation();

    const confirmed = window.confirm(`Are you sure you want to delete "${document.name}"?`);
    if (!confirmed) return;

    if (deleteDocument) {
      deleteDocument(document.id);
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        <h3>Sources</h3>

        <button
          className="add-source"
          onClick={openFilePicker}
        >
          <Plus size={17} />
          Add Source
        </button>
      </div>

      {/* Hidden File Input */}
      <input
        type="file"
        accept=".pdf,application/pdf"
        ref={fileInputRef}
        onChange={handleUpload}
        style={{ display: "none" }}
      />

      <div className="documents">
        <h4>My Documents</h4>

        {documents.map((document) => {
          const isChecked = selectedDocIds.includes(document.id);
          const isDisabled = document.status !== "ready";

          return (
            <label
              className="document-item"
              key={document.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                cursor: isDisabled ? "not-allowed" : "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={isChecked}
                disabled={isDisabled}
                onChange={() => toggleDocumentSelection(document.id)}
                style={{
                  width: "16px",
                  height: "16px",
                  accentColor: "#635bff",
                  cursor: isDisabled ? "not-allowed" : "pointer",
                  flexShrink: 0,
                }}
              />

              <BookOpen size={18} style={{ flexShrink: 0 }} />

              <div className="document-info" style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block" }}>{document.name}</span>

                <small
                  style={{
                    display: "block",
                    marginTop: "3px",
                    color:
                      document.status === "ready"
                        ? "#16a34a"
                        : document.status === "error"
                        ? "#dc2626"
                        : "#888",
                  }}
                >
                  {document.status === "extracting" && "Reading PDF..."}
                  {document.status === "ready" && "Ready"}
                  {document.status === "error" && "Extraction Failed"}
                </small>
              </div>

              <button
                type="button"
                className="delete-source-btn"
                title="Delete source"
                onClick={(e) => handleDelete(e, document)}
              >
                <Trash2 size={16} />
              </button>
            </label>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <p>
          {selectedDocIds.length} of {documents.length} Sources Selected
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;