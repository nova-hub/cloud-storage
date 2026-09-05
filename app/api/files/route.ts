import { NextResponse } from "next/server";
import { readdir, mkdir } from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const uploadDir = path.join(process.cwd(), "uploads");
    
    try {
      await readdir(uploadDir);
    } catch {
      await mkdir(uploadDir, { recursive: true });
    }

    const files = await readdir(uploadDir);
    return NextResponse.json({ files });
  } catch (error) {
    console.error("Error reading files:", error);
    return NextResponse.json({ files: [] }, { status: 500 });
  }
}