import {
  FileText,
  Brain
} from "lucide-react";

import "./Studio.css";

function Studio({ onSelectTool, hasSelectedFiles = false }) {

  const tools = [
    {
      title: "AI Summary",
      description: "Summarize your documents",
      icon: FileText,
      prompt: "Provide a comprehensive, detailed summary of the selected documents covering all key concepts, definitions, and sections."
    },
    {
      title: "Quiz Generator",
      description: "Test your knowledge",
      icon: Brain,
      prompt: "Create a multiple-choice quiz based on the selected documents. Ask me 1 question at a time with 4 options (A, B, C, D) and wait for my answer before moving to the next question."
    }
  ];

  function handleToolClick(tool) {
    if (!hasSelectedFiles) {
      alert("يرجى تحديد ملف واحد على الأقل من القائمة الجانبية أولاً.");
      return;
    }
    if (onSelectTool) {
      onSelectTool(tool.prompt);
    }
  }

  return (

    <aside className="studio">

      <div className="studio-header">
        <h3>Studio</h3>
        <span>AI Tools</span>
      </div>

      <p className="studio-description">
        Transform your documents into learning materials.
      </p>

      <div className="studio-tools">

        {tools.map((tool, index) => {

          const Icon = tool.icon;

          return (

            <button
              className="tool-card"
              key={index}
              onClick={() => handleToolClick(tool)}
            >

              <div className="tool-icon">
                <Icon size={22} />
              </div>

              <div className="tool-info">

                <h4>{tool.title}</h4>

                <p>{tool.description}</p>

              </div>

            </button>

          );

        })}

      </div>

    </aside>

  );

}

export default Studio;