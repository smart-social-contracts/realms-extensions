/** Browser PDF renderer (pdf-lib via unpkg). The canister never sees PDF bytes. */

import { safeLetterFilename, type MintedLetter } from './letterJob.ts';
import { letterJoinUrlFromWindow } from './letterJoinUrl.ts';
import type { LetterText } from './letterText.ts';
import { encodeJoinQr, type QrMatrix } from './letterQr.ts';

const PDF_LIB_URL = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';

export type LetterBranding = {
	realmName: string;
	logoBytes?: Uint8Array | null;
	logoMime?: string;
	/** The realm's colour for the headings and the code's box, red, green and blue from 0 to 1; null prints them black. */
	accent?: Rgb | null;
};

export type Rgb = [number, number, number];

/** ``hex``, a realm's main colour, dark enough to read on white and on a black and white print; null for no colour. */
export function accentOf(hex: string | undefined): Rgb | null {
	const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex ?? '').trim());
	if (!match) return null;
	let color = match.slice(1).map((part) => parseInt(part, 16) / 255) as Rgb;
	while (contrastOnWhite(color) < 4.5) color = color.map((part) => part * 0.95) as Rgb;
	return color;
}

/** The WCAG contrast of ``color`` on white: 4.5 is the least for text. */
export function contrastOnWhite(color: Rgb): number {
	const [r, g, b] = color.map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)) as Rgb;
	return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** A letter with its words, ready to draw. */
export type PrintableLetter = MintedLetter & { text: LetterText };

/** A letter whose name and address leave no room for the rest, even in small print. */
export const TOO_LONG = 'the name and address are too long for one page';

export function prepareLetterForPdf(letter: PrintableLetter): PrintableLetter & {
	join_url: string;
	qr: QrMatrix;
} {
	const join_url = letter.join_url || letterJoinUrlFromWindow(letter.code);
	return { ...letter, join_url, qr: encodeJoinQr(join_url) };
}

const RENDER_SOURCE = `
function splitLongWord(word, font, size, maxWidth) {
  const parts = [];
  let part = '';
  for (const ch of word) {
    if (part && font.widthOfTextAtSize(part + ch, size) > maxWidth) { parts.push(part); part = ch; }
    else part += ch;
  }
  if (part) parts.push(part);
  return parts;
}

function wrapLetterLines(text, font, size, maxWidth) {
  const lines = [];
  for (const paragraph of String(text || '').split('\\n')) {
    let current = '';
    for (const word of paragraph.split(/\\s+/).filter(Boolean)) {
      for (const part of splitLongWord(word, font, size, maxWidth)) {
        const trial = current ? current + ' ' + part : part;
        if (font.widthOfTextAtSize(trial, size) <= maxWidth) current = trial;
        else { lines.push(current); current = part; }
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawLocalQr(page, qr, x, y, size, black, white) {
  if (!qr || !qr.size || !qr.modules) return;
  const n = qr.size;
  const quiet = 2;
  const cells = n + quiet * 2;
  const cell = size / cells;
  page.drawRectangle({ x: x, y: y, width: size, height: size, color: white });
  for (let r = 0; r < n; r++) {
    const row = qr.modules[r] || [];
    for (let c = 0; c < n; c++) {
      if (!row[c]) continue;
      page.drawRectangle({
        x: x + (c + quiet) * cell,
        y: y + size - (r + 1 + quiet) * cell,
        width: cell,
        height: cell,
        color: black,
      });
    }
  }
}

async function embedLogo(doc, branding) {
  const bytes = branding && branding.logoBytes;
  if (!bytes || !bytes.length) return null;
  const mime = branding.logoMime || '';
  try {
    return mime.indexOf('jpeg') >= 0 || mime.indexOf('jpg') >= 0 ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  } catch (e) {
    return null; // a logo in another format: the letter goes out with the realm's name alone
  }
}

// Places the letter with its body text at \`size\` points and returns what to draw, and how low it reaches.
function layOutLetter(letter, branding, logo, fonts, colors, size) {
  const text = letter.text;
  const margin = 56;
  const pageWidth = 595.28;
  const width = pageWidth - margin * 2;
  const leading = size * 1.4;
  const draws = [];
  let y = 841.89 - 40;

  const put = (line, x, at, font, points, color) =>
    draws.push((page) => page.drawText(line, { x: x, y: at, size: points, font: font, color: color || colors.ink }));
  const write = (content, font, points, x, maxWidth, lineHeight, color) => {
    for (const line of wrapLetterLines(content, font, points, maxWidth)) {
      y -= lineHeight;
      if (line) put(line, x, y, font, points, color);
    }
  };
  const listed = (marks, items) => items.forEach((item, i) => {
    put(marks[i], margin, y - leading, fonts.bold, size, colors.accent);
    write(item, fonts.regular, size, margin + 16, width - 16, leading);
    y -= 3;
  });

  if (text.demoTitle) {
    const pad = 8;
    const top = y;
    const first = y - 9 - pad + 2;
    const indent = fonts.bold.widthOfTextAtSize(text.demoTitle + ' ', 9);
    const oneLine = indent + fonts.regular.widthOfTextAtSize(text.demoBody, 9) <= width - pad * 2;
    const body = oneLine ? [text.demoBody] : wrapLetterLines(text.demoBody, fonts.regular, 9, width - pad * 2);
    const bottom = first - (oneLine ? 0 : body.length * 12) - pad;
    draws.push((page) => page.drawRectangle({
      x: margin, y: bottom, width: width, height: top - bottom, color: colors.demo, borderColor: colors.ink, borderWidth: 0.75,
    }));
    put(text.demoTitle, margin + pad, first, fonts.bold, 9);
    body.forEach((line, i) => put(line, margin + pad + (oneLine ? indent : 0), first - (oneLine ? 0 : (i + 1) * 12), fonts.regular, 9));
    y = bottom - 20;
  }

  const headTop = y;
  let nameX = margin;
  let headHeight = 24;
  if (logo) {
    const scale = Math.min(110 / logo.width, 52 / logo.height, 1);
    const w = logo.width * scale;
    const h = logo.height * scale;
    draws.push((page) => page.drawImage(logo, { x: margin, y: headTop - h, width: w, height: h }));
    nameX = margin + w + 12;
    headHeight = Math.max(headHeight, h);
  }
  const dateWidth = fonts.regular.widthOfTextAtSize(text.date, size);
  const middle = headTop - headHeight / 2;
  put(text.date, pageWidth - margin - dateWidth, middle - 6, fonts.regular, size);
  const nameLines = wrapLetterLines(branding.realmName || 'Realm', fonts.bold, 18, pageWidth - margin - dateWidth - 16 - nameX);
  nameLines.forEach((line, i) => put(line, nameX, middle - 6 + ((nameLines.length - 1) / 2 - i) * 21, fonts.bold, 18));
  const ruleY = headTop - Math.max(headHeight, nameLines.length * 21) - 8;
  draws.push((page) => page.drawRectangle({ x: margin, y: ruleY, width: width, height: 1.5, color: colors.accent }));
  y = ruleY - 12;

  write(letter.name || letter.id || '', fonts.bold, size + 1, margin, width * 0.6, leading);
  write(letter.address, fonts.regular, size, margin, width * 0.6, leading);
  y -= 18;

  write(text.subject, fonts.bold, size + 3, margin, width, (size + 3) * 1.3, colors.accent);
  y -= 8;
  write(text.greeting, fonts.regular, size, margin, width, leading);
  y -= 6;
  write(text.intro, fonts.regular, size, margin, width, leading);
  y -= 12;

  write(text.stepsTitle, fonts.bold, size + 1, margin, width, leading, colors.accent);
  y -= 4;
  listed(text.steps.map((s, i) => i + 1 + '.'), text.steps);
  y -= 10;

  const qrSize = 132;
  const gap = 18;
  const boxWidth = width - qrSize - gap;
  const boxBottom = y - qrSize;
  const boxTop = y;
  draws.push((page) => page.drawRectangle({
    x: margin, y: boxBottom, width: boxWidth, height: qrSize, borderColor: colors.accent, borderWidth: 1.25, color: colors.paper,
  }));
  put(text.codeLabel, margin + 16, boxTop - 30, fonts.regular, 10.5);
  const code = String(letter.code || '');
  let codeSize = 26;
  while (codeSize > 8 && fonts.bold.widthOfTextAtSize(code, codeSize) > boxWidth - 32) codeSize -= 1;
  put(code, margin + 16, boxTop - 74, fonts.bold, codeSize);
  put(text.validUntil, margin + 16, boxBottom + 20, fonts.bold, 10.5);
  draws.push((page) => drawLocalQr(page, letter.qr, margin + boxWidth + gap, boxBottom, qrSize, colors.black, colors.white));
  y = boxBottom - 4;
  write(letter.join_url || '', fonts.mono, 8, margin, width, 11);
  y -= 14;

  listed(text.notes.map(() => '\\u2022'), text.notes);
  y -= 14;

  write(text.office, fonts.bold, size, margin, width, leading, colors.accent);
  write(text.contact, fonts.regular, size, margin, width, leading);

  const foot = text.elsewhere.map((s) => wrapLetterLines(s, fonts.regular, 8, width));
  const footHeight = foot.reduce((sum, lines) => sum + lines.length * 10.5 + 5, 0) + 8;
  const footTop = 36 + footHeight;
  draws.push((page) => page.drawLine({
    start: { x: margin, y: footTop }, end: { x: pageWidth - margin, y: footTop }, thickness: 0.5, color: colors.muted,
  }));
  let at = footTop - 5;
  for (const lines of foot) {
    for (const line of lines) { at -= 10.5; put(line, margin, at, fonts.regular, 8, colors.muted); }
    at -= 5;
  }
  return { draws: draws, fits: y - 10 >= footTop };
}

async function renderRegistrationLetter(PDFLib, letter, branding) {
  const doc = await PDFLib.PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const fonts = {
    regular: await doc.embedFont(PDFLib.StandardFonts.Helvetica),
    bold: await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),
    mono: await doc.embedFont(PDFLib.StandardFonts.Courier),
  };
  const colors = {
    ink: PDFLib.rgb(0.12, 0.12, 0.14),
    muted: PDFLib.rgb(0.3, 0.3, 0.33),
    paper: PDFLib.rgb(0.97, 0.97, 0.98),
    demo: PDFLib.rgb(1, 0.98, 0.92),
    black: PDFLib.rgb(0, 0, 0),
    white: PDFLib.rgb(1, 1, 1),
  };
  colors.accent = colors.ink;
  if (branding.accent) {
    colors.accent = PDFLib.rgb(...branding.accent);
    colors.paper = PDFLib.rgb(...branding.accent.map((part) => 0.95 + part * 0.05)); // the same colour, very light
  }
  const logo = await embedLogo(doc, branding);
  // A long name or address takes more lines: the text then shrinks a little, so that the letter stays on one page.
  for (const size of [10.5, 10, 9.5, 9, 8.5, 8]) {
    const laidOut = layOutLetter(letter, branding, logo, fonts, colors, size);
    if (!laidOut.fits) continue;
    for (const draw of laidOut.draws) draw(page);
    return doc.save();
  }
  throw new Error('${TOO_LONG}');
}
`;

type PdfLibNs = {
	PDFDocument: unknown;
	StandardFonts: unknown;
	rgb: unknown;
};

let pdfLibPromise: Promise<PdfLibNs> | null = null;
let worker: Worker | null = null;
let jobSeq = 0;
const pending = new Map<number, { resolve: (b: Uint8Array) => void; reject: (e: Error) => void }>();

function loadPdfLib(): Promise<PdfLibNs> {
	if (pdfLibPromise) return pdfLibPromise;
	pdfLibPromise = (async () => {
		const existing = (globalThis as unknown as { PDFLib?: PdfLibNs }).PDFLib;
		if (existing) return existing;
		const res = await fetch(PDF_LIB_URL);
		if (!res.ok) throw new Error(`Failed to load pdf-lib (${res.status})`);
		const src = await res.text();
		const fn = new Function(`${src}\nreturn globalThis.PDFLib;`);
		const lib = fn() as PdfLibNs;
		if (!lib) throw new Error('pdf-lib did not initialize');
		return lib;
	})();
	return pdfLibPromise;
}

export async function renderLetterPdf(
	letter: PrintableLetter,
	branding: LetterBranding,
): Promise<Uint8Array> {
	const prepared = prepareLetterForPdf(letter);
	const PDFLib = await loadPdfLib();
	const fn = new Function('PDFLib', 'letter', 'branding', `${RENDER_SOURCE}\nreturn renderRegistrationLetter(PDFLib, letter, branding);`);
	return fn(PDFLib, prepared, branding);
}

async function ensureWorker(): Promise<Worker> {
	if (worker) return worker;
	const libRes = await fetch(PDF_LIB_URL);
	if (!libRes.ok) throw new Error(`Failed to load pdf-lib (${libRes.status})`);
	const libSrc = await libRes.text();
	const src = `
		${libSrc}
		${RENDER_SOURCE}
		self.onmessage = async function (event) {
			var data = event.data || {};
			try {
				var bytes = await renderRegistrationLetter(globalThis.PDFLib, data.letter, data.branding);
				self.postMessage({ id: data.id, ok: true, bytes: bytes }, [bytes.buffer]);
			} catch (err) {
				self.postMessage({ id: data.id, ok: false, error: String(err && err.message ? err.message : err) });
			}
		};
	`;
	const blob = new Blob([src], { type: 'application/javascript' });
	worker = new Worker(URL.createObjectURL(blob));
	worker.onmessage = (event: MessageEvent) => {
		const { id, ok, bytes, error } = event.data || {};
		const wait = pending.get(id);
		if (!wait) return;
		pending.delete(id);
		if (ok) wait.resolve(new Uint8Array(bytes));
		else wait.reject(new Error(error || 'PDF worker failed'));
	};
	worker.onerror = (event) => {
		const err = new Error(event.message || 'PDF worker crashed');
		for (const wait of pending.values()) wait.reject(err);
		pending.clear();
		worker = null;
	};
	return worker;
}

export async function renderLetterPdfInWorker(
	letter: PrintableLetter,
	branding: LetterBranding,
): Promise<Uint8Array> {
	try {
		const w = await ensureWorker();
		const id = ++jobSeq;
		return await new Promise((resolve, reject) => {
			pending.set(id, { resolve, reject });
			const logo = branding.logoBytes ? branding.logoBytes.slice() : null;
			const prepared = prepareLetterForPdf(letter);
			w.postMessage(
				{
					id,
					letter: prepared,
					branding: {
						realmName: branding.realmName,
						logoBytes: logo,
						logoMime: branding.logoMime,
						accent: branding.accent,
					},
				},
				logo ? [logo.buffer] : [],
			);
		});
	} catch {
		return renderLetterPdf(letter, branding);
	}
}

export function downloadPdfBytes(filename: string, bytes: Uint8Array): void {
	const copy = bytes.slice();
	const blob = new Blob([copy], { type: 'application/pdf' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.rel = 'noopener';
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Chrome drops a page's downloads past ten a second, and says nothing: a batch waits this long before the next one. */
export const DOWNLOAD_GAP_MS = 150;

export function downloadLetterPdf(letter: MintedLetter, bytes: Uint8Array): void {
	downloadPdfBytes(safeLetterFilename(letter), bytes);
}

/** The image in a ``data:`` URL, as a realm keeps an uploaded logo; null for any other address. */
export function dataUrlImage(url: string): { bytes: Uint8Array; mime: string } | null {
	const match = /^data:([^;,]+);base64,(.+)$/s.exec(url);
	if (!match) return null;
	return { mime: match[1]!, bytes: Uint8Array.from(atob(match[2]!), (ch) => ch.charCodeAt(0)) };
}

/** A PDF takes PNG and JPEG only: the browser draws any other image, such as the SVG logos the setup makes. */
async function asPng(url: string): Promise<{ bytes: Uint8Array; mime: string }> {
	const image = new Image();
	image.src = url;
	await image.decode();
	const scale = 512 / Math.max(image.width, image.height, 1);
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(image.width * scale);
	canvas.height = Math.round(image.height * scale);
	canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
	return dataUrlImage(canvas.toDataURL('image/png'))!;
}

export async function loadLogoBytes(logoUrl?: string): Promise<{ bytes: Uint8Array; mime: string } | null> {
	const urls = [logoUrl, '/custom/logo.png'].filter((u, i, all) => !!u && all.indexOf(u) === i) as string[];
	for (const url of urls) {
		try {
			const logo = dataUrlImage(url) ?? (await fetchImage(url)); // the page's policy lets nothing fetch a data URL
			return /png|jpe?g/.test(logo.mime) ? logo : await asPng(url);
		} catch {
			continue;
		}
	}
	return null;
}

async function fetchImage(url: string): Promise<{ bytes: Uint8Array; mime: string }> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`no image at ${url} (${res.status})`);
	return { bytes: new Uint8Array(await res.arrayBuffer()), mime: res.headers.get('content-type') || 'image/png' };
}
