import { useState, useRef, useEffect } from "react";
import {
  GraduationCap,
  Search,
  Settings,
  CircleUserRound,
  Plus,
  LogOut
} from "lucide-react";

import "./header.css";

function Header({ onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [student, setStudent] = useState({
    name: localStorage.getItem("name") || "Student",
    email: ""
  });
  const menuRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

fetch(`${API_URL}/me`, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
})
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name) {
          setStudent({ name: data.name, email: data.email || "" });
          localStorage.setItem("name", data.name);
        }
      })
      .catch((err) => console.error("Failed to fetch user info:", err));
  }, []);

  // إغلاق القائمة عند الضغط خارجها
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
      
      </div>

      {/* HEADER ACTIONS */}
      <div className="header-actions">
        <div className="user-menu-wrapper" ref={menuRef}>
          <button
            className="header-icon"
            onClick={() => setMenuOpen((prev) => !prev)}
            title={student.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              width: "auto",
              padding: "0 10px"
            }}
          >
            <CircleUserRound size={24} />
            <span style={{ fontSize: "13px", fontWeight: 500 }}>
              {student.name}
            </span>
          </button>

          {menuOpen && (
            <div className="user-dropdown">
              <div className="user-dropdown-header">
                <strong>{student.name}</strong>
                <span>{student.email || "Student Account"}</span>
              </div>

              <button
                className="logout-btn"
                onClick={() => {
                  setMenuOpen(false);
                  localStorage.removeItem("name");
                  if (onLogout) onLogout();
                }}
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

      </div>

    </header>
  );
}

export default Header;