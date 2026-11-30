// @ts-check
/**
 * PNG auf eine Breite zuschneiden, ohne Zusatzpaket. Chrome rendert ohne Fenster nie schmaler als
 * 500 px; die schmale Ansicht läuft deshalb in einem Iframe, und rechts daneben bleibt ein grauer
 * Rand. Ein Agent las diesen Rand als Überlauf (Runde 21). Hier wird er abgeschnitten.
 *
 * Kann nur, was Chrome schreibt: 8 Bit je Kanal, RGB oder RGBA, ohne Zeilensprung. Alles andere
 * bleibt unverändert.
 */
import { deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

/** CRC32 für die PNG-Blöcke. */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});
const crc32 = (/** @type {Buffer} */ buf) => {
	let c = 0xffffffff;
	for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
};

/** @param {string} type @param {Buffer} data */
function chunk(type, data) {
	const head = Buffer.alloc(8);
	head.writeUInt32BE(data.length, 0);
	head.write(type, 4, 'ascii');
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
	return Buffer.concat([head, data, crc]);
}

/** Paeth-Vorhersage aus der PNG-Norm. */
const paeth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => {
	const p = a + b - c;
	const pa = Math.abs(p - a);
	const pb = Math.abs(p - b);
	const pc = Math.abs(p - c);
	return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/**
 * @param {Buffer} png
 * @param {number} width Zielbreite in Pixeln, von links
 * @returns {Buffer} das zugeschnittene Bild, oder das Original, wenn es nichts zu tun gibt
 */
export function cropWidth(png, width) {
	if (!png.subarray(0, 8).equals(SIGNATURE)) return png;
	let pos = 8;
	/** @type {Buffer[]} */
	const idat = [];
	let w = 0;
	let h = 0;
	/** @type {Buffer | null} */
	let ihdr = null;
	while (pos < png.length) {
		const len = png.readUInt32BE(pos);
		const type = png.toString('ascii', pos + 4, pos + 8);
		const data = png.subarray(pos + 8, pos + 8 + len);
		if (type === 'IHDR') ihdr = Buffer.from(data);
		if (type === 'IDAT') idat.push(data);
		pos += 12 + len;
	}
	if (!ihdr) return png;
	w = ihdr.readUInt32BE(0);
	h = ihdr.readUInt32BE(4);
	const [depth, color, , , interlace] = ihdr.subarray(8);
	const bpp = color === 6 ? 4 : color === 2 ? 3 : 0;
	if (depth !== 8 || !bpp || interlace || width >= w) return png;

	const raw = inflateSync(Buffer.concat(idat));
	const stride = w * bpp;
	const out = Buffer.alloc(h * (1 + width * bpp));
	let prev = Buffer.alloc(stride);
	for (let y = 0; y < h; y++) {
		const filter = raw[y * (stride + 1)];
		const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
		for (let x = 0; x < stride; x++) {
			const a = x >= bpp ? line[x - bpp] : 0;
			const b = prev[x];
			const c = x >= bpp ? prev[x - bpp] : 0;
			const add = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter] ?? 0;
			line[x] = (line[x] + add) & 0xff;
		}
		// Zeile ohne Filter (Typ 0) in die Ausgabe: einfach und für Bildschirmfotos klein genug.
		line.copy(out, y * (1 + width * bpp) + 1, 0, width * bpp);
		prev = line;
	}
	ihdr.writeUInt32BE(width, 0);
	return Buffer.concat([
		SIGNATURE,
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(out)),
		chunk('IEND', Buffer.alloc(0))
	]);
}

/**
 * Die oberen `height` Pixel eines PNG. Billig: Jede Zeile hängt nur von den Zeilen darüber ab, die
 * gefilterten Zeilen bleiben also, wie sie sind; nur entpacken, kürzen, neu packen.
 * @param {Buffer} png @param {number} height
 * @returns {Buffer | null} das gekürzte Bild, oder null, wenn es nicht höher ist oder sich nicht lesen lässt
 */
export function cropHeight(png, height) {
	if (!png.subarray(0, 8).equals(SIGNATURE)) return null;
	let pos = 8;
	/** @type {Buffer[]} */
	const idat = [];
	/** @type {Buffer | null} */
	let ihdr = null;
	while (pos < png.length) {
		const len = png.readUInt32BE(pos);
		const type = png.toString('ascii', pos + 4, pos + 8);
		const data = png.subarray(pos + 8, pos + 8 + len);
		if (type === 'IHDR') ihdr = Buffer.from(data);
		if (type === 'IDAT') idat.push(data);
		pos += 12 + len;
	}
	if (!ihdr) return null;
	const w = ihdr.readUInt32BE(0);
	const h = ihdr.readUInt32BE(4);
	const [depth, color, , , interlace] = ihdr.subarray(8);
	const bpp = color === 6 ? 4 : color === 2 ? 3 : 0;
	if (depth !== 8 || !bpp || interlace || height >= h) return null;
	const raw = inflateSync(Buffer.concat(idat));
	ihdr.writeUInt32BE(height, 4);
	return Buffer.concat([
		SIGNATURE,
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(raw.subarray(0, height * (1 + w * bpp)))),
		chunk('IEND', Buffer.alloc(0))
	]);
}

/** Höhe, ab der eine Ansicht zusätzlich als Bild „oben“ erscheint: verkleinert ist sie sonst unlesbar. */
export const TOP_HEIGHT = 1200;

/**
 * Neben `ansicht-320.png` das Bild `ansicht-320-oben.png` mit den oberen TOP_HEIGHT Pixeln, wenn
 * die Ansicht deutlich höher ist. Gibt den Pfad zurück, sonst null.
 * @param {string | null | undefined} png
 * @param {{ read: (p: string) => Buffer, write: (p: string, b: Buffer) => void }} fs
 */
export function writeTopImage(png, fs) {
	if (!png) return null;
	const full = fs.read(png);
	// Höhe steht im IHDR direkt hinter Signatur, Länge, Typ und Breite.
	if (full.length < 24 || full.readUInt32BE(20) < TOP_HEIGHT * 1.5) return null;
	const top = cropHeight(full, TOP_HEIGHT);
	if (!top) return null;
	const file = png.replace(/\.png$/, '-oben.png');
	fs.write(file, top);
	return file;
}
