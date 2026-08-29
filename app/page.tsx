"use client";

import { useState, useEffect } from "react";

export default function CloudStorage() {
  const [files, setFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchFiles = async () => {
    try {
      const res = await fetch("/api/files");
      const data = await res.json();
      if (data && Array.isArray(data.files)) {
        setFiles(data.files);
      }
    } catch (err) {
      console.error("Error fetching files:", err);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setUploading(true);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        alert("File uploaded successfully!");
        fetchFiles();
        e.currentTarget.reset();
      } else {
        alert("Upload failed.");
      }
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <main style={{ padding: "40px", fontFamily: "sans-serif", maxWidth: "600px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "24px", fontWeight: "bold", marginBottom: "20px" }}>☁️ My Cloud Storage</h1>
      
      <form onSubmit={handleUpload} style={{ padding: "20px", border: "2px dashed #ccc", borderRadius: "8px", marginBottom: "30px", background: "#f9f9f9" }}>
        <input type="file" name="file" required style={{ marginBottom: "15px", display: "block" }} />
        <button 
          type="submit" 
          disabled={uploading}
          style={{ padding: "10px 20px", background: "#0070f3", color: "#fff", border: "none", borderRadius: "5px", cursor: "pointer" }}
        >
          {uploading ? "Uploading..." : "Upload File"}
        </button>
      </form>

      <h2 style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "10px" }}>📁 Uploaded Files</h2>
      <ul style={{ listStyleType: "none", padding: 0 }}>
        {files.length === 0 ? (
          <p style={{ color: "#666" }}>No files uploaded yet.</p>
        ) : (
          files.map((file, index) => (
            <li key={index} style={{ padding: "10px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>{file}</span>
              <a 
                href={`/api/files/${file}`} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: "#0070f3", textDecoration: "none", fontSize: "14px" }}
              >
                Download / View
              </a>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}