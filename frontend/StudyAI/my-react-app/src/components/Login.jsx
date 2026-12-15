import { useState } from "react";
import { login, register } from "../api";

const MESSAGES = {
    "invalid credentials": "Invalid email or password",
    "email already registered": "This email is already registered",
    "invalid input": "Please check your input (password must be at least 6 characters)",
};

function Login({ onSuccess }) {

    const [mode, setMode] = useState("login"); // "login" | "register"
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

            const serverError = err.response?.data?.error;
            setError(MESSAGES[serverError] || serverError || "Failed to connect to the server");

        } finally {
            setLoading(false);
        }
    }

    return (

        <div className="auth">

            <form className="auth-form" onSubmit={handleSubmit}>

                <h2>{mode === "login" ? "Login" : "Create Account"}</h2>

                {mode === "register" && (
                    <input
                        type="text"
                        placeholder="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                )}

                <input
                    type="email"
                    placeholder="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <input
                    type="password"
                    placeholder="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                />

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading
                        ? "..."
                        : mode === "login" ? "Login" : "Register"}
                </button>

                <button
                    type="button"
                    className="auth-switch"
                    onClick={() => {
                        setError("");
                        setMode(mode === "login" ? "register" : "login");
                    }}
                >
                    {mode === "login"
                        ? "create an account"
                        : "already have an account?"}
                </button>

            </form>

        </div>
    );
}

export default Login;
