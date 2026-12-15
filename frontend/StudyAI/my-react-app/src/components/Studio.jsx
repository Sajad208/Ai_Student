import {
  FileText,
  Brain,
  Layers,
  CalendarDays,
  ListChecks,
  Headphones
} from "lucide-react";
import "./studio.css";
function Studio() {

  const tools = [
    {
      title: "AI Summary",
      description: "Summarize your documents",
      icon: FileText
    },
    {
      title: "Quiz Generator",
      description: "Test your knowledge",
      icon: Brain
    },
    {
      title: "Flashcards",
      description: "Create study flashcards",
      icon: Layers
    },
    {
      title: "Study Planner",
      description: "Organize your study time",
      icon: CalendarDays
    },
    {
      title: "Study Guide",
      description: "Important topics and notes",
      icon: ListChecks
    },
    {
      title: "Audio Overview",
      description: "Listen to your materials",
      icon: Headphones
    }
  ];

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

            <button className="tool-card" key={index}>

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