# ☁️ Cloud Storage

A modern cloud storage web app built with **Next.js 16 (App Router)**, **React 19** and **Tailwind CSS 4**.

## Features

- 🔐 **User authentication** — Sign up / Sign in with local user accounts (stored securely in the browser via `localStorage`)
- ⬆️ **File upload** — upload files through a clean, responsive UI
- 📂 **File management** — list, view and download uploaded files
- 🎨 **Professional UI** — Tailwind-based, fully responsive design with gradient branding

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

Run the production build:

```bash
npm run build
npm run start
```

## Project Structure

```
app/
├── layout.tsx          # Root layout (metadata + fonts)
├── page.tsx            # Home page (client-only wrapper)
├── CloudStorage.tsx    # Main cloud storage UI + auth guard
├── login/page.tsx      # Sign in / Sign up page
└── api/
    ├── upload/         # POST handler — saves files to /uploads
    └── files/          # GET handlers — list & download files
lib/
└── auth.ts             # localStorage-based register/login/session logic
uploads/                # Uploaded files (git-ignored)
```

## Tech Stack

- **Next.js 16** — framework (App Router + Turbopack)
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **ESLint** (next/core-web-vitals)