/** The QR code of a passport request, drawn in the page from its link, as role_manager and import_export draw theirs:
 *  no other site sees the request or the member, nor could it hand the member another request's code to scan. */

import qrcode from 'qrcode-generator';

/** The dark modules of the QR code of ``text``, row by row. */
export function qrModules(text: string): boolean[][] {
	const qr = qrcode(0, 'M');
	qr.addData(text);
	qr.make();
	const size = qr.getModuleCount();
	return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => qr.isDark(row, col)));
}

/** The QR code of ``text`` as an SVG image, with a quiet zone of ``margin`` modules. */
export function qrSvg(text: string, margin = 4): string {
	const modules = qrModules(text);
	const size = modules.length + margin * 2;
	const rects = modules.flatMap((line, row) =>
		line.flatMap((dark, col) => (dark ? [`<rect x="${col + margin}" y="${row + margin}" width="1" height="1"/>`] : [])),
	);
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
		`<rect width="${size}" height="${size}" fill="#fff"/><g fill="#000">${rects.join('')}</g></svg>`
	);
}

/** The QR code of ``text`` as the ``src`` of an image: a data URL, read from nowhere. */
export function qrDataUrl(text: string): string {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg(text))}`;
}
