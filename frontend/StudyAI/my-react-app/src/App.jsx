import { useState, useEffect } from "react";
import { FileText, MessageSquare, Sparkles } from "lucide-react";

import Header from "./components/header";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import Studio from "./components/Studio";
import Login from "./components/Login";

import { extractPdfText } from "./utils/pdfExtractor";
import {
    isLoggedIn,
    logout,
    uploadFile,
    summarizeFile,
    getFiles,
    getSummary,
} from "./api";

import "./App.css";


function mapStatus(serverStatus) {
    if (serverStatus === "done") return "ready";
    if (serverStatus === "failed") return "error";
    return "extracting"; 
}

function App() {

    const [loggedIn, setLoggedIn] = useState(isLoggedIn());
    const [documents, setDocuments] = useState([]);
    const [selectedDocIds, setSelectedDocIds] = useState([]);
    const [studioTrigger, setStudioTrigger] = useState(null);
    const [mobileTab, setMobileTab] = useState("chat"); // 'sources' | 'chat' | 'studio'

    // Load the user's saved files after login (and on page refresh)
    useEffect(() => {
        if (loggedIn) {
            loadDocuments();
        }
    }, [loggedIn]);

    function handleLogout() {
        logout();
        setDocuments([]);
        setSelectedDocIds([]);
        setLoggedIn(false);
    }

    // Returns true if the error was an expired/invalid token
    function handleAuthError(error) {
        if (error.response?.status === 401) {
            handleLogout();
            return true;
        }
        return false;
    }

    function updateDocument(id, changes) {
        setDocuments(prev =>
            prev.map(doc =>
                doc.id === id ? { ...doc, ...changes } : doc
            )
        );
    }

    function toggleDocumentSelection(docId) {
        setSelectedDocIds(prev =>
            prev.includes(docId)
                ? prev.filter(id => id !== docId)
                : [...prev, docId]
        );
    }

    async function loadDocuments() {

        try {

            const files = await getFiles();

            // The server returns newest first; show oldest first
            const docs = await Promise.all(
                [...files].reverse().map(async (f) => {

                    let summary = "";

                    if (f.status === "done") {
                        try {
                            summary = await getSummary(f.id);
                        } catch (e) {
                            console.error("Could not load summary:", e);
                        }
                    }

                    return {
                        id: f.id,
                        serverId: f.id,
                        name: f.original_name,
                        text: "",
                        summary,
                        status: mapStatus(f.status)
                    };
                })
            );

            setDocuments(docs);

            // تحديد أحدث ملف جاهز تلقائياً عند تحميل الصفحة
            const readyDocs = docs.filter(d => d.status === "ready");
            if (readyDocs.length > 0) {
                setSelectedDocIds([readyDocs[readyDocs.length - 1].id]);
            }

        } catch (error) {
            if (!handleAuthError(error)) {
                console.error("Load files error:", error);
            }
        }
    }

    async function addDocument(file) {

        const documentId = Date.now();

        // إضافة الملف إلى القائمة
        setDocuments(prev => [
            ...prev,
            {
                id: documentId,
                serverId: null,
                name: file.name,
                text: "",
                summary: "",
                status: "extracting"
            }
        ]);

        try {

            // 1) رفع الملف إلى السيرفر (Supabase + SQL Server)
            const uploaded = await uploadFile(file);
            updateDocument(documentId, { serverId: uploaded.id });

            // 2) تلخيص الملف عن طريق السيرفر (قد ياخذ وقت)
            const { summary } = await summarizeFile(uploaded.id);

            // 3) استخراج النص محلياً (لاستخدامه بالمحادثة) - لا يوقف التلخيص إذا فشل
            let text = "";

            if (file.type === "application/pdf") {
                try {
                    text = await extractPdfText(file);
                } catch (extractError) {
                    console.error("PDF Extraction Error:", extractError);
                }
            }

            updateDocument(documentId, {
                text,
                summary,
                status: "ready"
            });

            // تحديد الملف الجديد تلقائياً للنقاش فور جهوزه
            setSelectedDocIds(prev => [...prev, documentId]);

        } catch (error) {

            console.error("Upload/Summarize Error:", error);

            if (handleAuthError(error)) return;

            updateDocument(documentId, {
                status: "error",
                errorMessage: error.response?.data?.error || error.message
            });
        }
    }

    // استخراج أرقام الملفات الحقيقية في قاعدة البيانات (serverId) للملفات المحددة بالـ Checkbox
    const selectedServerIds = documents
        .filter(doc => selectedDocIds.includes(doc.id) && doc.serverId)
        .map(doc => doc.serverId);

    // تشغيل أداة من Studio وإرسال أمرها فوراً إلى المحادثة
    function handleSelectStudioTool(promptText) {
        setStudioTrigger({
            text: promptText,
            timestamp: Date.now(),
        });
        setMobileTab("chat"); // ينقل الهاتف تلقائياً إلى المحادثة لعرض النتيجة
    }

    // غير مسجل دخول: اعرض صفحة الدخول
    if (!loggedIn) {
        return <Login onSuccess={() => setLoggedIn(true)} />;
    }

    return (

        <div className="app">

            <Header onLogout={handleLogout} />

            <main className={`workspace tab-${mobileTab}`}>

                <Sidebar
                    documents={documents}
                    addDocument={addDocument}
                    selectedDocIds={selectedDocIds}
                    toggleDocumentSelection={toggleDocumentSelection}
                />

                <ChatArea
                    selectedFileIds={selectedServerIds}
                    studioTrigger={studioTrigger}
                />

                <Studio
                    onSelectTool={handleSelectStudioTool}
                    hasSelectedFiles={selectedServerIds.length > 0}
                />

            </main>

            {/* شريط التنقّل السفلي - يظهر على الهاتف فقط */}
            <nav className="mobile-bottom-nav">
                <button
                    type="button"
                    className={mobileTab === "sources" ? "active" : ""}
                    onClick={() => setMobileTab("sources")}
                >
                    <FileText size={20} />
                    <span>Sources</span>
                </button>
                <button
                    type="button"
                    className={mobileTab === "chat" ? "active" : ""}
                    onClick={() => setMobileTab("chat")}
                >
                    <MessageSquare size={20} />
                    <span>Chat</span>
                </button>
                <button
                    type="button"
                    className={mobileTab === "studio" ? "active" : ""}
                    onClick={() => setMobileTab("studio")}
                >
                    <Sparkles size={20} />
                    <span>Studio</span>
                </button>
            </nav>

        </div>
    );
}

export default App;