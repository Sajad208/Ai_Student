const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, ".env"),
    override: true,
});

const express = require("express");
const cors = require("cors");
const sql = require("mssql");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { randomUUID } = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const connect = require("./db.js");
const { extractText, summarizeText, askModel, MAX_TOTAL_CHARS } = require("./summarizer.js");
const app = express();

// السماح لرابط Vercel ورابط التطوير المحلي بالاتصال
app.use(cors({
    origin: [
        "https://studymateai-theta.vercel.app",
        "http://localhost:5173",
    ],
    credentials: true,
}));
app.use(express.json());

const poolPromise = typeof connect === "function"
    ? connect()
    : (connect && connect.poolPromise) || connect;
const getPool = () => poolPromise;

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
);
const BUCKET = process.env.SUPABASE_BUCKET || "student-files";

const ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "text/plain": ".txt",
};
const ALLOWED_EXTS = [".pdf", ".docx", ".txt"];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

// multer keeps the file in memory, then we send it to Supabase
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_TYPES[file.mimetype] && !ALLOWED_EXTS.includes(ext)) {
            return cb(new Error("UNSUPPORTED_TYPE"));
        }
        cb(null, true);
    },
});

// Update a file's processing status: uploaded / processing / done / failed
const setStatus = (pool, id, status) =>
    pool.request()
        .input("id", sql.Int, id)
        .input("status", sql.VarChar, status)
        .query("UPDATE files SET status = @status WHERE id = @id");

// ---------------------------------------------------------------
// Auth middleware: reads "Authorization: Bearer <token>"
// ---------------------------------------------------------------

function auth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ error: "token required" });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (err) {
        res.status(401).json({ error: "invalid or expired token" });
    }
}

// ---------------------------------------------------------------
// Demo / test routes
// ---------------------------------------------------------------

app.get("/hello", (req, res) => {
    res.send("hello");
});

app.get("/test-db", async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(
            "SELECT COUNT(*) AS total FROM users"
        );
        res.json(result.recordset[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// Never return password_hash
app.get("/students", async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(
            "SELECT id, name, email FROM users"
        );
        res.json(result.recordset);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// ---------------------------------------------------------------
// Register / Login
// ---------------------------------------------------------------

app.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (!name || !email || !password || password.length < 6) {
            return res.status(400).json({ error: "invalid input" });
        }

        const pool = await getPool();
        const hash = await bcrypt.hash(password, 10);

        await pool.request()
            .input("name", sql.NVarChar, name)
            .input("email", sql.NVarChar, email)
            .input("hash", sql.NVarChar, hash)
            .query(
                "INSERT INTO users (name, email, password_hash) VALUES (@name, @email, @hash)"
            );

        res.status(201).json({ message: "registered" });
    } catch (err) {
        if (err.number === 2627 || err.number === 2601) {
            return res.status(409).json({ error: "email already registered" });
        }
        console.error(err);
        res.status(500).json({ error: "registration failed" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({ error: "invalid input" });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input("email", sql.NVarChar, email)
            .query("SELECT id, name, password_hash FROM users WHERE email = @email");

        const user = result.recordset[0];
        if (!user) {
            return res.status(401).json({ error: "invalid credentials" });
        }

        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) {
            return res.status(401).json({ error: "invalid credentials" });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({ token, name: user.name });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "login failed" });
    }
});

app.post("/upload", auth, upload.single("file"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "file is required (field name: file)" });
    }

    const file = req.file;
    const userId = req.user.id;

    const originalName = Buffer.from(file.originalname, "latin1").toString("utf8");

    const ext = ALLOWED_TYPES[file.mimetype] || path.extname(originalName).toLowerCase() || ".pdf";
    const mimeType = ALLOWED_TYPES[file.mimetype]
        ? file.mimetype
        : ext === ".docx"
            ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            : ext === ".txt"
                ? "text/plain"
                : "application/pdf";

    const storagePath = `${userId}/${randomUUID()}${ext}`;

    try {
        // 1) Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(storagePath, file.buffer, {
                contentType: mimeType,
                upsert: false,
            });

        if (uploadError) throw uploadError;

        // 2) Get the file URL (the bucket must be Public)
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
        const fileUrl = data.publicUrl;

        // 3) Save the record in SQL Server
        try {
            const pool = await getPool();
            const result = await pool.request()
                .input("userId", sql.Int, userId)
                .input("originalName", sql.NVarChar, originalName)
                .input("storagePath", sql.NVarChar, storagePath)
                .input("fileUrl", sql.NVarChar, fileUrl)
                .input("mimeType", sql.NVarChar, mimeType)
                .input("sizeBytes", sql.BigInt, file.size)
                .query(`
                    INSERT INTO files
                        (user_id, original_name, storage_path, file_url, mime_type, size_bytes, status)
                    OUTPUT INSERTED.id
                    VALUES
                        (@userId, @originalName, @storagePath, @fileUrl, @mimeType, @sizeBytes, 'uploaded')
                `);

            res.status(201).json({
                id: result.recordset[0].id,
                original_name: originalName,
                file_url: fileUrl,
                mime_type: mimeType,
                size_bytes: file.size,
                status: "uploaded",
            });
        } catch (dbError) {
            // DB failed: remove the uploaded file so nothing is left orphaned
            console.error("SQL Insert Error:", dbError);
            await supabase.storage.from(BUCKET).remove([storagePath]);
            throw dbError;
        }
    } catch (err) {
        console.error("UPLOAD ROUTE ERROR:", err);
        res.status(500).json({ error: "upload failed", detail: err.message });
    }
});

// List the logged-in user's files (newest first)
app.get("/files", auth, async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request()
            .input("userId", sql.Int, req.user.id)
            .query(`
                SELECT id, original_name, file_url, mime_type, size_bytes, status
                FROM files
                WHERE user_id = @userId
                ORDER BY id DESC
            `);

        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "could not load files" });
    }
});

// Delete a file (from Storage and from the database)
app.delete("/files/:id", auth, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(400).json({ error: "invalid id" });
        }

        const pool = await getPool();

        // The user can only delete their own files
        const found = await pool.request()
            .input("id", sql.Int, id)
            .input("userId", sql.Int, req.user.id)
            .query("SELECT storage_path FROM files WHERE id = @id AND user_id = @userId");

        const row = found.recordset[0];
        if (!row) {
            return res.status(404).json({ error: "file not found" });
        }

        const { error: removeError } = await supabase.storage
            .from(BUCKET)
            .remove([row.storage_path]);
        if (removeError) throw removeError;

        // summaries are deleted automatically (ON DELETE CASCADE)
        await pool.request()
            .input("id", sql.Int, id)
            .query("DELETE FROM files WHERE id = @id");

        res.json({ message: "deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "delete failed" });
    }
});

app.post("/files/:id/summarize", auth, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        return res.status(400).json({ error: "invalid id" });
    }

    const language = (req.body || {}).language === "ar" ? "Arabic" : "English";

    try {
        const pool = await getPool();

        // The user can only summarize their own files
        const found = await pool.request()
            .input("id", sql.Int, id)
            .input("userId", sql.Int, req.user.id)
            .query(`
                SELECT id, storage_path, file_url, mime_type, status
                FROM files
                WHERE id = @id AND user_id = @userId
            `);

        const file = found.recordset[0];
        if (!file) {
            return res.status(404).json({ error: "file not found" });
        }
        if (file.status === "processing") {
            return res.status(409).json({ error: "file is already being summarized" });
        }

        await setStatus(pool, id, "processing");

        try {
            // 1) Download the file directly from Supabase Storage
            const { data: blob, error: dlError } = await supabase.storage
                .from(BUCKET)
                .download(file.storage_path);

            if (dlError || !blob) {
                throw new Error(`could not download file: ${dlError?.message || "empty"}`);
            }
            const buffer = Buffer.from(await blob.arrayBuffer());

            // 2) Extract the text
            const text = await extractText(buffer, file.mime_type);
            console.log(`Extracted ${text.length} chars from file ID ${id} (${file.mime_type})`);

            if (text.length < 50) {
                console.warn(`File ID ${id} failed: text too short (${text.length} chars)`);
                await setStatus(pool, id, "failed");
                return res.status(422).json({
                    error: "no readable text found (scanned file or images only?)",
                });
            }
            if (text.length > MAX_TOTAL_CHARS) {
                console.warn(`File ID ${id} failed: text too long (${text.length} chars)`);
                await setStatus(pool, id, "failed");
                return res.status(413).json({ error: "document is too long to summarize" });
            }

            // 3) Summarize with the model
            const summary = await summarizeText(text, language);

            // 4) Save: keep one summary per file (replace the old one)
            await pool.request()
                .input("fileId", sql.Int, id)
                .query("DELETE FROM summaries WHERE file_id = @fileId");

            await pool.request()
                .input("fileId", sql.Int, id)
                .input("summary", sql.NVarChar(sql.MAX), summary)
                .input("text", sql.NVarChar(sql.MAX), text)
                .query(`
                    INSERT INTO summaries (file_id, summary_text, extracted_text)
                    VALUES (@fileId, @summary, @text)
                `);

            await setStatus(pool, id, "done");

            res.json({ file_id: id, status: "done", summary });
        } catch (innerErr) {
            await setStatus(pool, id, "failed").catch(() => {});
            throw innerErr;
        }
    } catch (err) {
        console.error("SUMMARIZE ERROR:", err);
        res.status(500).json({
            error: "summarization failed",
            detail: err.message,
        });
    }
});

// Get the saved summary of a file
app.get("/files/:id/summary", auth, async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
            return res.status(400).json({ error: "invalid id" });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("userId", sql.Int, req.user.id)
            .query(`
                SELECT s.summary_text
                FROM summaries s
                JOIN files f ON f.id = s.file_id
                WHERE f.id = @id AND f.user_id = @userId
            `);

        const row = result.recordset[0];
        if (!row) {
            return res.status(404).json({ error: "summary not found" });
        }

        res.json({ file_id: id, summary: row.summary_text });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "could not load summary" });
    }
});

// ---------------------------------------------------------------
// Chat with Ollama (Selected Files + Interactive Study Tutor)
// ---------------------------------------------------------------

app.post("/chat", auth, async (req, res) => {
    try {
        const { message, fileId, fileIds, history } = req.body || {};
        if (!message || !message.trim()) {
            return res.status(400).json({ error: "message is required" });
        }

        const idsToUse = Array.isArray(fileIds)
            ? fileIds.map(Number).filter(Number.isInteger)
            : fileId
                ? [Number(fileId)]
                : [];

        if (idsToUse.length === 0) {
            return res.json({
                reply: "يرجى تحديد ملف واحد على الأقل من القائمة الجانبية (Checkbox) لبدء النقاش حوله.",
            });
        }

        const pool = await getPool();
        const request = pool.request().input("userId", sql.Int, req.user.id);
        const idParams = idsToUse.map((id, idx) => {
            request.input(`fid${idx}`, sql.Int, id);
            return `@fid${idx}`;
        });

        const filesRes = await request.query(`
            SELECT id, original_name, storage_path, mime_type
            FROM files
            WHERE user_id = @userId AND id IN (${idParams.join(",")})
        `);

        const selectedFiles = filesRes.recordset;
        console.log("SELECTED FILES FOR CHAT:", selectedFiles.map((f) => f.original_name));

        const MAX_CONTEXT = 24000;
        const perFileLimit = selectedFiles.length > 0
            ? Math.floor(MAX_CONTEXT / selectedFiles.length)
            : MAX_CONTEXT;

        let combinedContext = "";
        for (const file of selectedFiles) {
            let fileText = "";
            const sumRes = await pool.request()
                .input("fileId", sql.Int, file.id)
                .query("SELECT extracted_text FROM summaries WHERE file_id = @fileId");

            if (sumRes.recordset[0]?.extracted_text) {
                fileText = sumRes.recordset[0].extracted_text;
            } else {
                const { data: blob, error: dlError } = await supabase.storage
                    .from(BUCKET)
                    .download(file.storage_path);
                if (!dlError && blob) {
                    const buffer = Buffer.from(await blob.arrayBuffer());
                    fileText = await extractText(buffer, file.mime_type);
                }
            }

            if (fileText) {
                combinedContext += `\n=== Document: ${file.original_name} ===\n${fileText.slice(0, perFileLimit)}\n`;
            }
        }

        const chatHistory = Array.isArray(history) ? history : [];
        const conversationText = chatHistory
            .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
            .join("\n\n");

        const system = `You are an expert, interactive university study tutor (like NotebookLM).
- Engage in a natural two-way discussion with the student based ONLY on the selected reference documents below.
- If multiple documents are provided, cover each document clearly by its exact filename without repeating the same document twice.
- When the student asks for a summary or detailed explanation ("explain", "summarize", "details", "اشرح", "لخص"), provide a thorough, deep, and comprehensive breakdown covering every section, concept, definition, and mechanism in detail.
- When the student asks a specific question or wants a quiz, answer directly in depth, quiz them one question at a time if requested, and end with a helpful follow-up question to continue the discussion.
- Always format your responses cleanly using Markdown:
  - Use ### for headings and **bold** for key terms.
  - Put each bullet point (-) or numbered item (1.) on a separate line.
  - For multiple-choice questions, put each option (A, B, C, D) on a separate bulleted line.
- Always respond in the same language the student uses (Arabic or English).`;

        const fileNames = selectedFiles.map((f) => f.original_name).join(", ");

        const prompt = combinedContext
            ? `Selected Reference Documents (${selectedFiles.length} file(s): ${fileNames}):\n<documents>\n${combinedContext}\n</documents>\n\n` +
              (conversationText ? `Previous Conversation:\n${conversationText}\n\n` : "") +
              `Student's latest message (about: ${fileNames}): ${message}\nTutor:`
            : "Could not read text from the selected files.";

        const reply = await askModel(system, prompt, 2500);
        res.json({ reply });
    } catch (err) {
        console.error("CHAT ERROR:", err);
        res.status(500).json({ error: "chat failed", detail: err.message });
    }
});

// ---------------------------------------------------------------
// Error handler (must stay after all routes): multer errors etc.
// ---------------------------------------------------------------

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ error: "file too large (max 20MB)" });
        }
        return res.status(400).json({ error: err.message });
    }

    if (err && err.message === "UNSUPPORTED_TYPE") {
        return res.status(415).json({ error: "only PDF, DOCX and TXT files are allowed" });
    }

    console.error(err);
    res.status(500).json({ error: "server error" });
});

app.get("/me", auth, async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request()
            .input("id", sql.Int, req.user.id)
            .query("SELECT id, name, email FROM users WHERE id = @id");

        const user = result.recordset[0];
        if (!user) {
            return res.status(404).json({ error: "user not found" });
        }

        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "could not load user profile" });
    }
});

// استخدام PORT ديناميكي متوافق مع Railway
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});