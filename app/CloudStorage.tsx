"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logoutUser, type AuthUser } from "@/lib/auth";

export default function CloudStorageApp() {
  const router = useRouter();
  const [files, setFiles] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [user] = useState<AuthUser | null>(() => getCurrentUser());

  const handleLogout = () => {
    logoutUser();
    router.replace("/login");
  };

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
    if (!user) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/files");
        const data = await res.json();
        if (Array.isArray(data.files) && !cancelled) {
          setFiles(data.files);
        }
      } catch (err) {
        console.error("Error fetching files:", err);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [user, router]);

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
const handleDelete = async (fileName: string) => {
  if (!confirm(`Are you sure you want to delete ${fileName}?`)) return;

  try {
    const res = await fetch(
      `/api/files/${encodeURIComponent(fileName)}`,
      {
        method: "DELETE",
      }
    );

    const data = await res.json();

    if (res.ok) {
      alert("File deleted successfully!");
      setFiles((currentFiles) =>
        currentFiles.filter((file) => file !== fileName)
      );
    } else {
      console.error("Delete failed:", data);
      alert(`Failed to delete the file: ${data.error || "Unknown error"}`);
    }
  } catch (err) {
    console.error("Delete error:", err);
    alert("Something went wrong while deleting.");
  }
};
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        {user && (
          <>
            <div className="mb-8 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 text-white shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-2xl backdrop-blur">
                    ☁️
                  </div>
                  <div>
                    <h1 className="text-xl font-bold">Cloud Storage</h1>
                    <p className="text-sm text-blue-100">
                      Welcome back, {user.name} 👋
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
                >
                  Logout
                </button>
              </div>
            </div>

            <form
              onSubmit={handleUpload}
              className="mb-8 rounded-2xl border-2 border-dashed border-blue-200 bg-white p-6 shadow-sm transition hover:border-blue-300"
            >
              <label className="mb-3 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                Upload a file
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="file"
                  name="file"
                  required
                  className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-blue-600 hover:file:bg-blue-100"
                />
                <button
                  type="submit"
                  disabled={uploading}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {uploading ? "Uploading..." : "Upload File"}
                </button>
              </div>
            </form>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-800">
                  📁 Uploaded Files
                </h2>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                  {files.length} file{files.length === 1 ? "" : "s"}
                </span>
              </div>

              {files.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="mb-3 text-4xl">🗂️</div>
                  <p className="text-sm text-gray-500">No files uploaded yet.</p>
                  <p className="text-xs text-gray-400">
                    Upload your first file above.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {files.map((file, index) => (
                    <li
                      key={index}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-lg">
                          📄
                        </div>
                        <span className="truncate text-sm font-medium text-gray-700">
                          {file}
                        </span>
                      </div>
          <div className="flex shrink-0 items-center gap-2">
  {/* View Button */}
  <a
    href={`/api/files/${encodeURIComponent(file)}`}
    target="_blank"
    rel="noopener noreferrer"
    className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
  >
    👁️ View
  </a>

  {/* Download Button */}
  <a
    href={`/api/files/${encodeURIComponent(file)}?download=true`}
    className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-600 transition hover:bg-green-100"
  >
    ⬇️ Download
  </a>

  {/* Delete Button */}
  <button
    onClick={() => handleDelete(file)}
    className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100"
  >
    🗑️ Delete
  </button>
</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}