import { useState } from "react";
import { login, register } from "../api";

const MESSAGES = {
    "invalid credentials": "البريد أو كلمة المرور غير صحيحة",
    "email already registered": "هذا البريد مسجل مسبقاً",
    "invalid input": "تأكد من البيانات (كلمة المرور 6 أحرف على الأقل)",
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
            setError(MESSAGES[serverError] || serverError || "تعذر الاتصال بالسيرفر");

        } finally {
            setLoading(false);
        }
    }

    return (

        <div className="auth">

            <form className="auth-form" onSubmit={handleSubmit}>

                <h2>{mode === "login" ? "تسجيل الدخول" : "إنشاء حساب"}</h2>

                {mode === "register" && (
                    <input
                        type="text"
                        placeholder="الاسم"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                )}

                <input
                    type="email"
                    placeholder="البريد الإلكتروني"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <input
                    type="password"
                    placeholder="كلمة المرور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                />

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading
                        ? "..."
                        : mode === "login" ? "دخول" : "تسجيل"}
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
                        ? "ما عندك حساب؟ سجّل"
                        : "عندك حساب؟ سجّل دخول"}
                </button>

            </form>

        </div>
    );
}

export default Login;
