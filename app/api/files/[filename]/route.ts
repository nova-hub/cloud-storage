import { NextResponse } from "next/server";
import { readFile, unlink } from "fs/promises";
import path from "path";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    const safeFilename = path.basename(filename);
    const filePath = path.join(
      process.cwd(),
      "uploads",
      safeFilename
    );

    const file = await readFile(filePath);

    const url = new URL(req.url);
    const download = url.searchParams.get("download");

    let contentType = "application/octet-stream";

    if (safeFilename.endsWith(".png")) {
      contentType = "image/png";
    } else if (
      safeFilename.endsWith(".jpg") ||
      safeFilename.endsWith(".jpeg")
    ) {
      contentType = "image/jpeg";
    } else if (safeFilename.endsWith(".gif")) {
      contentType = "image/gif";
    } else if (safeFilename.endsWith(".pdf")) {
      contentType = "application/pdf";
    }

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": download
          ? `attachment; filename="${safeFilename}"`
          : `inline; filename="${safeFilename}"`,
      },
    });
  } catch (error) {
    console.error("Error reading file:", error);

    return NextResponse.json(
      { error: "File not found" },
      { status: 404 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;

    const safeFilename = path.basename(filename);

    const filePath = path.join(
      process.cwd(),
      "uploads",
      safeFilename
    );

    await unlink(filePath);

    return NextResponse.json({
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting file:", error);

    return NextResponse.json(
      { error: "Delete failed" },
      { status: 500 }
    );
  }
}