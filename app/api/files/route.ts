import { NextResponse } from "next/server";
import { readdir } from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const uploadDir = path.join(process.cwd(), "uploads");

    const files = await readdir(uploadDir);

    return NextResponse.json({ files });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Unable to read files" },
      { status: 500 }
    );
  }
}