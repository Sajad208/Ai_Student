import {
  GraduationCap,
  Search,
  Settings,
  CircleUserRound,
  Plus
} from "lucide-react";

import "./header.css";

function Header() {
  return (
    <header className="header">

      {/* LOGO */}
      <div className="logo">
        <div className="logo-icon">
          <GraduationCap size={30} />
        </div>

        <h2>StudyMate AI</h2>
      </div>

      {/* SEARCH BAR */}
      <div className="header-search">
        <Search size={19} />

        <input
          type="text"
          placeholder="Search your workspace..."
        />
      </div>

      {/* HEADER ACTIONS */}
      <div className="header-actions">

        <button className="new-notebook">
          <Plus size={18} />
          <span>New Notebook</span>
        </button>

        <button className="header-icon">
          <Settings size={21} />
        </button>

        <button className="header-icon">
          <CircleUserRound size={24} />
        </button>

      </div>

    </header>
  );
}

export default Header;