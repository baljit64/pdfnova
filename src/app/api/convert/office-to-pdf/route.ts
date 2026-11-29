import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import JSZip from "jszip";
import { TOOLS } from "../../../../tools/registry";

export const runtime = "nodejs";
export const maxDuration = 75;

const run = promisify(execFile);
const maxBytes = TOOLS["word-to-pdf"].maxFileSizeMB * 1024 * 1024;
const maxRequestBytes = maxBytes + 64 * 1024;
const filters = new Map([
  [".doc", "writer_pdf_Export"],
  [".docx", "writer_pdf_Export"],
  [".ppt", "impress_pdf_Export"],
  [".pptx", "impress_pdf_Export"],
  [".xls", "calc_pdf_Export"],
  [".xlsx", "calc_pdf_Export"],
]);
const officeParts = new Map([
  [".docx", "word/document.xml"],
  [".pptx", "ppt/presentation.xml"],
  [".xlsx", "xl/workbook.xml"],
]);
const compoundFileSignature = Buffer.from("d0cf11e0a1b11ae1", "hex");
let converting = false;

async function matchesOfficeFormat(bytes: Buffer, extension: string) {
  const part = officeParts.get(extension);
  if (!part) return bytes.subarray(0, compoundFileSignature.length).equals(compoundFileSignature);

  const archive = await JSZip.loadAsync(bytes).catch(() => null);
  return Boolean(archive?.file("[Content_Types].xml") && archive.file(part));
}

function error(detail: string, status: number) {
  return Response.json({ detail }, { status });
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > maxRequestBytes) {
    return error("The uploaded file is too large.", 413);
  }
  if (converting) return error("The converter is busy. Try again shortly.", 429);

  converting = true;
  let directory: string | undefined;
  try {
    let received = 0;
    const body = request.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > maxRequestBytes) {
          controller.error(new Error("Upload limit exceeded."));
          return;
        }
        controller.enqueue(chunk);
      },
    }));
    const form = await new Response(body, { headers: request.headers }).formData().catch(() => null);
    if (received > maxRequestBytes) return error("The uploaded file is too large.", 413);
    const file = form?.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return error("Choose a non-empty file.", 400);
    }
    if (file.size > maxBytes) return error("The uploaded file is too large.", 413);
    const extension = extname(file.name).toLowerCase();
    const filter = filters.get(extension);
    if (!filter) return error("Choose a DOC, DOCX, PPT, PPTX, XLS or XLSX file.", 400);

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!(await matchesOfficeFormat(bytes, extension))) {
      return error("The document is damaged or does not match its file extension.", 422);
    }

    directory = await mkdtemp(join(tmpdir(), "pdfnova-office-"));
    const input = join(directory, `document${extension}`);
    await writeFile(input, bytes);
    await run(
      process.env.LIBREOFFICE_PATH || "soffice",
      [
        "--headless",
        `-env:UserInstallation=${pathToFileURL(join(directory, "profile")).href}`,
        "--convert-to", `pdf:${filter}`,
        "--outdir", directory,
        input,
      ],
      { timeout: 60_000, killSignal: "SIGKILL", signal: request.signal },
    );
    const output = await readFile(join(directory, "document.pdf"));
    if (output.subarray(0, 5).toString() !== "%PDF-") {
      return error("The document did not produce a valid PDF.", 422);
    }
    return new Response(new Uint8Array(output), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="document.pdf"',
        "Cache-Control": "no-store",
      },
    });
  } catch (cause) {
    const failure = cause as NodeJS.ErrnoException & { killed?: boolean };
    if (failure.code === "ABORT_ERR") return error("Conversion cancelled.", 499);
    if (failure.code === "ENOENT" && failure.syscall?.startsWith("spawn")) {
      return error("LibreOffice is unavailable on this server.", 503);
    }
    if (failure.killed) return error("Conversion timed out. Try a smaller file.", 504);
    return error("Could not convert this document to PDF.", 422);
  } finally {
    try {
      if (directory) await rm(directory, { recursive: true, force: true });
    } finally {
      converting = false;
    }
  }
}
