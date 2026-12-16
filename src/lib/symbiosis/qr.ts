import QRCode from "qrcode";
import { MAX_ENVELOPE, MAX_QR_BYTES, PREFIX, digest, parseEnvelope, reject, utf8 } from "./envelope";

export const ART_STYLES = [
  "Living barcode", "Recursive serpent", "Cryptographic mandala", "Digital DNA",
  "Geometric identity seal", "Retro-futuristic transmission", "Black-and-cyan security glyph",
  "Printable cryptographic postcard", "MOSS60 Rosetta", "Living Seal",
  "Serpent Transmission", "Symbiotic Codex", "Hypercube Gate", "Toroidal transmission",
  "Möbius transmission", "Mathematical constellation",
] as const;
export type ArtStyle = typeof ART_STYLES[number];
const PART_SIZE = 1_200;
const PART_PREFIX = "bss-symbiosis-part:1.";
const PART_LIMIT = Math.ceil(MAX_ENVELOPE / PART_SIZE);

export async function qrFrames(value: string) {
  if (utf8.encode(value).length <= MAX_QR_BYTES) return [value];
  if (parseEnvelope(value).kind !== "message") reject("QR CAPACITY EXCEEDED. USE A FILE OR SHORTER INPUT.");
  const wire = value.trim();
  const checksum = await digest("multipart", wire);
  const count = Math.ceil(wire.length / PART_SIZE);
  return Array.from({ length: count }, (_, index) =>
    `${PART_PREFIX}${checksum}.${index + 1}.${count}.${wire.slice(index * PART_SIZE, (index + 1) * PART_SIZE)}`,
  );
}

export function createQrAssembler() {
  const sets = new Map<string, Map<number, string>>();
  return async (payload: string) => {
    if (!payload.startsWith(PART_PREFIX)) return { value: payload };
    if (payload.length > MAX_QR_BYTES) return reject("QR PART TOO LARGE");
    const [tag, checksum, index, count, ...body] = payload.split(".");
    const total = Number(count);
    const part = Number(index);
    const data = body.join(".");
    if (`${tag}.` !== PART_PREFIX || !/^[A-Za-z0-9_-]{43}$/.test(checksum ?? "") ||
        !Number.isInteger(total) || total < 2 || total > PART_LIMIT || count !== String(total) ||
        !Number.isInteger(part) || part < 1 || part > total || index !== String(part) ||
        !/^[A-Za-z0-9_.:-]+$/.test(data) || data.length > PART_SIZE ||
        (part < total && data.length !== PART_SIZE)) return reject("INVALID QR PART");
    const key = `${checksum}.${total}`;
    if (!sets.has(key) && sets.size >= 3) reject("TOO MANY SEQUENCES. CLEAR THE READER AND RETRY.");
    const parts = sets.get(key) ?? new Map<number, string>();
    if (parts.has(part) && parts.get(part) !== data) return reject("CONFLICTING QR PART");
    parts.set(part, data);
    sets.set(key, parts);
    if (parts.size !== total) return { progress: `${parts.size} of ${total} parts scanned` };
    const value = Array.from({ length: total }, (_, i) => parts.get(i + 1)).join("");
    sets.delete(key);
    if (await digest("multipart", value) !== checksum || parseEnvelope(value).kind !== "message") {
      return reject("INVALID QR SEQUENCE");
    }
    return { value };
  };
}

export const qrOptions = { errorCorrectionLevel: "M", margin: 4 } as const;

export function classify(value: string) {
  if (utf8.encode(value).length > MAX_ENVELOPE) reject("IMPORT TOO LARGE");
  if (value.trimStart().startsWith(PREFIX)) {
    const envelope = parseEnvelope(value);
    const labels = {
      identity: "Public identity", invite: "Handshake invitation", response: "Handshake response",
      confirm: "Handshake confirmation", receipt: "Handshake receipt",
      message: "Encrypted message", verification: "Public verification fingerprint",
    };
    return labels[envelope.kind];
  }
  if (value.startsWith("bss-symbiosis-part:")) reject("UNSUPPORTED QR SEQUENCE");
  if (/^\s*(https?:\/\/|www\.|javascript:|data:|file:|vbscript:|blob:)/i.test(value)) return "Ordinary QR · Check the destination before opening";
  return "Ordinary QR · readable by anyone";
}

export async function renderQr(canvas: HTMLCanvasElement, payload: string, pixels: number) {
  // Integer module scaling keeps the borders sharp through PNG export.
  const modules = QRCode.create(payload, qrOptions).modules.size + 8;
  await QRCode.toCanvas(canvas, payload, { ...qrOptions, scale: Math.max(1, Math.floor(pixels / modules)) });
  // qrcode sets inline pixel dimensions. Keep the backing image crisp while
  // letting the responsive stylesheet size the visible preview.
  canvas.style.removeProperty("width");
  canvas.style.removeProperty("height");
}

export function renderQrSvg(payload: string) {
  return QRCode.toString(payload, { ...qrOptions, type: "svg" });
}
