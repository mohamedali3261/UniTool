import { PDFDocument } from '@cantoo/pdf-lib';
import { downloadBlob } from '../../utils/download';

export interface ProtectFile {
  name: string;
  data: Uint8Array;
  pageCount: number;
}

export interface Permissions {
  printing: boolean;
  copying: boolean;
  modifying: boolean;
  annotating: boolean;
}

export interface ProtectOptions {
  userPassword: string;
  ownerPassword: string;
  permissions: Permissions;
}

export const DEFAULT_PERMISSIONS: Permissions = { printing: true, copying: true, modifying: false, annotating: true };

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

/** Random password from the Web Crypto API (never Math.random). */
export function generatePassword(length = 16): string {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, n => PASSWORD_CHARS[n % PASSWORD_CHARS.length]);
  // Guarantee one uppercase letter, one lowercase letter and one digit.
  chars[0] = 'ABCDEFGHJKLMNPQRSTUVWXYZ'[bytes[0] % 24];
  chars[1] = 'abcdefghijkmnpqrstuvwxyz'[bytes[1] % 23];
  chars[2] = '23456789'[bytes[2] % 8];
  return chars.join('');
}

/** 0–4 strength score from length and character variety. */
export function passwordStrength(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  return score;
}

export const readPdfFile = async (f: File): Promise<ProtectFile> => {
  const data = new Uint8Array(await f.arrayBuffer());
  const doc = await PDFDocument.load(data);
  return { name: f.name.replace(/\.pdf$/i, ''), data, pageCount: doc.getPageCount() };
};

/**
 * Encrypts the PDF with AES-256. The user password is required to open the file;
 * the owner password (or a random one) controls the permissions.
 */
export async function encryptPdf(data: Uint8Array, opts: ProtectOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(data);
  if (doc.isEncrypted) throw new Error('already-encrypted');
  const ownerPassword = opts.ownerPassword || generatePassword(24);
  doc.encrypt({
    userPassword: opts.userPassword,
    ownerPassword,
    algorithm: 'AES-256',
    permissions: {
      printing: opts.permissions.printing ? 'highResolution' : false,
      copying: opts.permissions.copying,
      modifying: opts.permissions.modifying,
      annotating: opts.permissions.annotating,
    },
  });
  return doc.save();
}

/** True when the bytes cannot be opened without a password. */
export async function requiresPassword(bytes: Uint8Array): Promise<boolean> {
  try {
    await PDFDocument.load(bytes);
    return false;
  } catch {
    return true;
  }
}

export const protectedDownload = (bytes: Uint8Array, name: string) => {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return downloadBlob(blob, `${name}_protected.pdf`).ok;
};
