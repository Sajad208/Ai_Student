import { useState } from "react";

import Header from "./components/header";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import Studio from "./components/Studio";

import { extractPdfText } from "./utils/pdfExtractor";

import "./App.css";

function App() {

    const [documents, setDocuments] = useState([]);

    async function addDocument(file) {

        const documentId = Date.now();

        // إضافة الملف إلى القائمة
        setDocuments(prev => [
            ...prev,
            {
                id: documentId,
                name: file.name,
                text: "",
                status: "extracting"
            }
        ]);

        try {

            // استخراج النص من PDF
            const extractedText = await extractPdfText(file);

            // تحديث الملف بعد انتهاء الاستخراج
            setDocuments(prev =>
                prev.map(doc =>
                    doc.id === documentId
                        ? {
                            ...doc,
                            text: extractedText,
                            status: "ready"
                        }
                        : doc
                )
            );

            console.log("Extracted PDF Text:");
            console.log(extractedText);

        } catch (error) {

            console.error("PDF Extraction Error:", error);

            setDocuments(prev =>
                prev.map(doc =>
                    doc.id === documentId
                        ? {
                            ...doc,
                            status: "error"
                        }
                        : doc
                )
            );
        }
    }

    return (

        <div className="app">

            <Header />

            <main className="workspace">

                <Sidebar
                    documents={documents}
                    addDocument={addDocument}
                />

                <ChatArea />

                <Studio />

            </main>

        </div>
    );
}

export default App;