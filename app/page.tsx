"use client";

import dynamic from "next/dynamic";

const CloudStorageApp = dynamic(() => import("./CloudStorage"), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <p className="text-sm text-gray-500">Loading...</p>
    </main>
  ),
});

export default function Home() {
  return <CloudStorageApp />;
}