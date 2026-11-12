import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { GeminiError, parseResume } from "@/lib/gemini";

/** POST /api/preferences/resume reads a resume into questionnaire answers */
// nothing is saved here, the form fills in & they still review & submit it themselves
// the file isn't stored anywhere, it only goes to gemini

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// the resume is sent to gemini for parsing and following that the answers are returned to the form
export async function POST(request: NextRequest) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in to upload a resume." }, { status: 401 });
  } // if

  // the file comes in as multipart form data
  let file: File | null = null;

  // read the file from the form data
  try {
    const form = await request.formData();
    const value = form.get("resume");
    file = value instanceof File ? value : null;
  } catch {
    return NextResponse.json({ message: "Send the resume as a file upload." }, { status: 400 });
  } // try
  if (!file || file.size === 0) {
    return NextResponse.json({ message: "Choose a resume file first." }, { status: 400 });
  } // if
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ message: "That file is over 5 MB. Try a smaller PDF." }, { status: 413 });
  } // if

  // pdfs go to gemini as is, text files as text, word files have to be saved as pdf
  const name = file.name.toLowerCase();
  const isPdf = file.type === "application/pdf" || name.endsWith(".pdf");
  const isText = file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md");
  if (!isPdf && !isText) {
    const hint = name.endsWith(".docx") || name.endsWith(".doc") ? " Save your Word file as a PDF and drop that in." : "";
    return NextResponse.json({ message: `Resumes have to be a PDF or a text file.${hint}` }, { status: 415 });
  } // if

  try {
    const values = isPdf
      ? await parseResume({ mimeType: "application/pdf", base64: Buffer.from(await file.arrayBuffer()).toString("base64") })
      : await parseResume({ mimeType: "text/plain", text: (await file.text()).slice(0, 30_000) });
    return NextResponse.json({ values, filled: Object.keys(values) }, { status: 200 });
  } catch (error) {
    if (error instanceof GeminiError) {
      return NextResponse.json({ message: error.message }, { status: 503 });
    } // if
    console.error("POST /api/preferences/resume failed:", error);
    return NextResponse.json({ message: "Could not read that resume." }, { status: 500 });
  } // catch
} // POST
