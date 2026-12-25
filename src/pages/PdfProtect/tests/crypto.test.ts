import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';
import { encryptPdf, requiresPassword, generatePassword, passwordStrength, DEFAULT_PERMISSIONS } from '../utils';
import { unlockPdf, inspectPdf, WrongPasswordError } from '../../PdfUnlock/utils';

async function samplePdf(pages = 2): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) doc.addPage([300, 300]).drawText(`page ${i}`, { x: 20, y: 200, size: 18, font });
  return doc.save();
}

test('encrypted output needs the password to open', async () => {
  const plain = await samplePdf();
  const locked = await encryptPdf(plain, { userPassword: 'open-me-1', ownerPassword: '', permissions: DEFAULT_PERMISSIONS });
  assert.equal(await requiresPassword(locked), true);
  await assert.rejects(() => PDFDocument.load(locked));
  const opened = await PDFDocument.load(locked, { password: 'open-me-1' });
  assert.equal(opened.getPageCount(), 2);
});

test('wrong password is rejected with a dedicated error', async () => {
  const locked = await encryptPdf(await samplePdf(), { userPassword: 'right-pass', ownerPassword: '', permissions: DEFAULT_PERMISSIONS });
  await assert.rejects(() => unlockPdf(locked, 'wrong-pass'), WrongPasswordError);
});

test('unlock writes an unencrypted copy that opens without a password', async () => {
  const locked = await encryptPdf(await samplePdf(3), { userPassword: 'abcd1234', ownerPassword: '', permissions: DEFAULT_PERMISSIONS });
  const { bytes, pages } = await unlockPdf(locked, 'abcd1234');
  assert.equal(pages, 3);
  assert.equal(await requiresPassword(bytes), false);
  const reopened = await PDFDocument.load(bytes);
  assert.equal(reopened.isEncrypted, false);
});

test('inspect tells an open file from one that needs a password', async () => {
  const plain = await samplePdf(1);
  const open = await inspectPdf(plain);
  assert.deepEqual(open, { kind: 'open', restricted: false, pages: 1 });
  const locked = await encryptPdf(plain, { userPassword: 'secret-1', ownerPassword: '', permissions: DEFAULT_PERMISSIONS });
  assert.deepEqual(await inspectPdf(locked), { kind: 'password', pages: null });
});

test('an already encrypted file cannot be encrypted again', async () => {
  const locked = await encryptPdf(await samplePdf(), { userPassword: 'once-only', ownerPassword: '', permissions: DEFAULT_PERMISSIONS });
  await assert.rejects(() => encryptPdf(locked, { userPassword: 'x', ownerPassword: '', permissions: DEFAULT_PERMISSIONS }));
});

test('generated passwords are random, long and strong', () => {
  const a = generatePassword(16);
  const b = generatePassword(16);
  assert.equal(a.length, 16);
  assert.notEqual(a, b);
  assert.equal(passwordStrength(a), 4);
  assert.equal(passwordStrength('abc'), 0);
});
