import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    const filePath = path.join(
      process.cwd(),
      "uploads",
      filename
    );

    const file = await readFile(filePath);

    return new NextResponse(file);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "File not found" },
      { status: 404 }
    );
  }
}