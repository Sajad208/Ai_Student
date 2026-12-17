import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { login, register } from "../api";
import "./Login.css";

function Login({ onSuccess }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "register") {
        await register(name, email, password);
      }
      await login(email, password);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page-wrapper">
      {/* شعار الموقع في الأعلى */}
      <div className="login-brand-header">
        <div className="login-brand-logo">
          <GraduationCap size={30} />
        </div>
        <h1>StudyMate AI</h1>
      </div>

      {/* بطاقة تسجيل الدخول */}
      <form className="login-card-box" onSubmit={handleSubmit}>
        <h2>{mode === "login" ? "Login" : "Create Account"}</h2>

        {mode === "register" && (
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        {error && <div className="login-error-msg">{error}</div>}

        <button type="submit" className="login-submit-btn" disabled={loading}>
          {loading
            ? "Please wait..."
            : mode === "login"
              ? "Login"
              : "Create Account"}
        </button>

        <button
          type="button"
          className="login-switch-btn"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
        >
          {mode === "login"
            ? "Create an account"
            : "Already have an account? Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;