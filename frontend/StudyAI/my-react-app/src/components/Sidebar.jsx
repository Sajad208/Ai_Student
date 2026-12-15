import { useRef } from "react";

import {
  Plus,
  FileText,
  FolderOpen,
  BookOpen
} from "lucide-react";

import "./sidebar.css";

function Sidebar({ documents, addDocument }) {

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

      <div className="source-types">

        <div
          className="source-option"
          onClick={openFilePicker}
        >
          <FileText size={19} />
          Upload PDF
        </div>

        <div
          className="source-option"
          onClick={openFilePicker}
        >
          <FolderOpen size={19} />
          Upload Files
        </div>

      </div>

      <div className="documents">

        <h4>My Documents</h4>

        {documents.map((document) => (

          <div className="document-item" key={document.id}>

            <BookOpen size={18} />

            <div className="document-info">

    <span>{document.name}</span>

    <small>
        {document.status === "extracting" && "Reading PDF..."}
        {document.status === "ready" && "Ready"}
        {document.status === "error" && "Extraction Failed"}
    </small>

</div>

          </div>

        ))}

      </div>

      <div className="sidebar-footer">

        <p>{documents.length} Sources Added</p>

      </div>

    </aside>

  );
}

export default Sidebar;