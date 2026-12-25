import { PDFDocument } from '@cantoo/pdf-lib';

export interface UnlockFile {
  name: string;
  data: Uint8Array;
}

export type Inspection =
  | { kind: 'open'; restricted: boolean; pages: number }
  | { kind: 'password'; pages: null };

export class WrongPasswordError extends Error {}

export const readPdfFile = async (f: File): Promise<UnlockFile> => ({
  name: f.name.replace(/\.pdf$/i, ''),
  data: new Uint8Array(await f.arrayBuffer()),
});

/**
 * Tells whether the file opens without a password. "restricted" means it opens,
 * but the owner has limited printing, copying or editing.
 */
export async function inspectPdf(data: Uint8Array): Promise<Inspection> {
  try {
    const doc = await PDFDocument.load(data);
    return { kind: 'open', restricted: doc.isEncrypted, pages: doc.getPageCount() };
  } catch {
    return { kind: 'password', pages: null };
  }
}

/** Decrypts with the password and writes an unencrypted copy. */
export async function unlockPdf(data: Uint8Array, password: string): Promise<{ bytes: Uint8Array; pages: number }> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(data, { password });
  } catch {
    throw new WrongPasswordError('wrong-password');
  }
  // Copy pages into a fresh document so the encryption dictionary is not carried over.
  const clean = await PDFDocument.create();
  const count = doc.getPageCount();
  const copied = await clean.copyPages(doc, doc.getPageIndices());
  copied.forEach(p => clean.addPage(p));
  return { bytes: await clean.save(), pages: count };
}
