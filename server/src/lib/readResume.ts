import { getDocumentProxy, extractText } from "unpdf";
import mammoth from "mammoth";
import { HttpError } from "./httpError.js";

const MAX_PAGES = 15;
const MIN_LETTERS = 40;

const broken = () => new HttpError(422, "broken_file", "We couldn't open this file. It may be damaged or password protected. Try saving it again as a PDF or .docx.");

/** Reads text from an in-memory file. Nothing is written to disk or the database. */
export async function readResume(file: Buffer): Promise<string> {
  const isPdf = file.subarray(0, 1024).includes("%PDF-");
  const isZip = file.length > 4 && file.readUInt32LE(0) === 0x04034b50;
  const isOldDoc = file.length > 4 && file.readUInt32BE(0) === 0xd0cf11e0;

  if (isOldDoc) throw new HttpError(415, "old_word", "This is an older Word file (.doc). Open it in Word and save it as .docx or PDF, then upload it again.");
  if (!isPdf && !isZip) throw new HttpError(415, "wrong_type", "Please upload a PDF or a Word file (.docx).");

  let text: string;
  try {
    if (isPdf) {
      const pdf = await getDocumentProxy(new Uint8Array(file));
      try {
        if (pdf.numPages > MAX_PAGES) throw new HttpError(422, "too_long", `This file has more than ${MAX_PAGES} pages. Please upload just your resume.`);
        text = (await extractText(pdf, { mergePages: true })).text;
      } finally {
        await pdf.loadingTask.destroy();
      }
    } else {
      text = (await mammoth.extractRawText({ buffer: file })).value;
    }
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw broken();
  }

  if ((text.match(/\p{L}/gu) ?? []).length < MIN_LETTERS) {
    throw new HttpError(422, "no_text", "We couldn't find any text in this file. It looks like a scan or a photo. Upload a version where you can select the text, or start without a resume.");
  }
  return text;
}
