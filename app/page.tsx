"use client";

import { useState, useEffect } from "react";

export default function CloudStorage() {
  const [files, setFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchFiles = async () => {
    try {
      const res = await fetch("/api/files", { cache: "no-store" });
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

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile) {
      alert("Please choose a file first!");
      return;
    }

    setUploading(true);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setSelectedFile(null);
        await fetchFiles();
        alert("File uploaded successfully!");
      } else {
        alert("Upload failed");
      }
    } catch (err) {
      console.error("Error uploading file:", err);
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (filename: string) => {
    if (!confirm(`Are you sure you want to delete ${filename}?`)) {
      return;
    }

    try {
      const res = await fetch(
        `/api/files/${encodeURIComponent(filename)}`,
        {
          method: "DELETE",
        }
      );

      if (res.ok) {
        await fetchFiles();
      } else {
        alert("Failed to delete file");
      }
    } catch (err) {
      console.error("Error deleting file:", err);
    }
  };

  return (
    <main
      style={{
        padding: "30px",
        maxWidth: "600px",
        margin: "0 auto",
        fontFamily: "sans-serif",
      }}
    >
      <h1
        style={{
          fontSize: "24px",
          fontWeight: "bold",
          marginBottom: "20px",
        }}
      >
        My Cloud Storage
      </h1>

      <form
        onSubmit={handleUpload}
        style={{
          marginBottom: "30px",
          padding: "20px",
          border: "1px dashed #ccc",
          borderRadius: "8px",
        }}
      >
        <input
          type="file"
          onChange={(e) =>
            setSelectedFile(e.target.files?.[0] || null)
          }
          style={{
            marginBottom: "15px",
            display: "block",
          }}
        />

        <button
          type="submit"
          disabled={uploading}
          style={{
            padding: "10px 20px",
            background: "#0070f3",
            color: "#fff",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          {uploading ? "Uploading..." : "Upload File"}
        </button>
      </form>

      <h2
        style={{
          fontSize: "18px",
          fontWeight: "bold",
          marginBottom: "10px",
        }}
      >
        Uploaded Files
      </h2>

      {files.length === 0 ? (
        <p style={{ color: "#666" }}>
          No files uploaded yet.
        </p>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
          }}
        >
          {files.map((file) => (
            <li
              key={file}
              style={{
                padding: "12px",
                border: "1px solid #eee",
                borderRadius: "6px",
                marginBottom: "10px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>{file}</span>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                }}
              >
                {/* VIEW */}
                <a
                  href={`/api/files/${encodeURIComponent(file)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <button type="button">View</button>
                </a>

                {/* DOWNLOAD */}
                <a
                  href={`/api/files/${encodeURIComponent(file)}?download=true`}
                >
                  <button type="button">Download</button>
                </a>

                {/* DELETE */}
                <button
                  type="button"
                  onClick={() => handleDelete(file)}
                  style={{
                    background: "#dc3545",
                    color: "white",
                    border: "none",
                    padding: "5px 9px",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}