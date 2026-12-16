import { z } from "zod";

export const PREFIX = "bss-symbiosis:";
export const VERSION = 1;
export const SUITE = "olm-v1-p256";
export const MAX_ENVELOPE = 12_000;
export const MAX_MESSAGE_BYTES = 4_096;
export const INVITATION_LIFETIME = 15 * 60_000;
export const MAX_QR_BYTES = 1_750;
export const utf8 = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export class SymbiosisError extends Error {}
export const INVALID = "MESSAGE MODIFIED OR INVALID";

export function reject(message = INVALID): never {
  throw new SymbiosisError(message);
}

export function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function readBase64url(value: string): Uint8Array<ArrayBuffer> {
  const bytes = Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  if (base64url(bytes) !== value) reject();
  return bytes;
}

export const randomId = () => base64url(crypto.getRandomValues(new Uint8Array(16)));
export const digest = async (scope: string, data: string) =>
  base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(`BSS Symbiosis v1 ${scope}\0${data}`))));

export function comparisonCode(hash: string): string {
  const bytes = readBase64url(hash).slice(0, 16);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.match(/.{4}/g)!.join(" ").toUpperCase();
}

export const aliasSchema = z.string().trim().min(1).max(40).regex(/^[^\p{Cc}\p{Cf}\u2028\u2029]+$/u);
const key = z.string().regex(/^[A-Za-z0-9+/]{43}$/);
const id = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
const hash = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const time = z.number().int().nonnegative().max(8_640_000_000_000_000);
const sign = z.string().regex(/^[A-Za-z0-9_-]{86}$/);
const cipher = z.strictObject({
  type: z.union([z.literal(0), z.literal(1)]),
  body: z.string().min(40).max(6_400).regex(/^[A-Za-z0-9+/]+$/),
});
const publicIdentity = z.strictObject({
  device: id,
  alias: aliasSchema,
  signingKey: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
  created: time,
});
const envelopeSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("identity"), identity: publicIdentity, sig: sign }),
  z.strictObject({
    kind: z.literal("invite"), id, identity: publicIdentity,
    ephemeral: key, issued: time, expires: time, sig: sign,
  }),
  z.strictObject({
    kind: z.literal("response"), id, invitation: hash, identity: publicIdentity,
    ephemeral: key, prekey: key, sig: sign,
  }),
  z.strictObject({ kind: z.literal("confirm"), id, transcript: hash, cipher, sig: sign }),
  z.strictObject({ kind: z.literal("receipt"), id, transcript: hash, cipher, sig: sign }),
  z.strictObject({ kind: z.literal("message"), session: id, cipher }),
  z.strictObject({ kind: z.literal("verification"), fingerprint: hash }),
]);

export type Envelope = z.infer<typeof envelopeSchema>;
export type PublicIdentity = z.infer<typeof publicIdentity>;
export type Cipher = z.infer<typeof cipher>;
export type Invite = Extract<Envelope, { kind: "invite" }>;
export type Response = Extract<Envelope, { kind: "response" }>;
type Signed = Extract<Envelope, { sig: string }>;
type Unsigned<T> = T extends Signed ? Omit<T, "sig"> : never;
export type UnsignedEnvelope = Unsigned<Signed>;

export function unsignedData(envelope: Signed | UnsignedEnvelope): UnsignedEnvelope {
  const parsed = envelopeSchema.parse({ ...envelope, sig: "A".repeat(86) });
  if (!("sig" in parsed)) return reject();
  const { sig, ...canonical } = parsed;
  void sig;
  return canonical;
}

export function signatureInput(envelope: Signed | UnsignedEnvelope): Uint8Array<ArrayBuffer> {
  return utf8.encode(JSON.stringify([PREFIX, VERSION, SUITE, "signature", unsignedData(envelope)]));
}

export function encodeEnvelope(envelope: Envelope): string {
  const record = envelopeSchema.parse(envelope);
  return `${PREFIX}${VERSION}.${SUITE}.${base64url(utf8.encode(JSON.stringify(record)))}`;
}

export function parseEnvelope(input: string): Envelope {
  if (input.length > MAX_ENVELOPE) reject("IMPORT TOO LARGE");
  const [version, suite, payload, extra] = input.trim().split(".");
  if (version !== PREFIX + VERSION || suite !== SUITE) {
    reject(input.trimStart().startsWith(PREFIX) ? "UNSUPPORTED PROTOCOL VERSION" : INVALID);
  }
  try {
    if (!payload || extra !== undefined || !/^[A-Za-z0-9_-]+$/.test(payload)) reject();
    const envelope = envelopeSchema.parse(JSON.parse(decoder.decode(readBase64url(payload))));
    if (encodeEnvelope(envelope) !== input.trim()) reject();
    return envelope;
  } catch {
    return reject();
  }
}

export async function publicFingerprint(identity: PublicIdentity) {
  return digest("identity", JSON.stringify([identity.device, identity.signingKey]));
}

export function checkTime(invitation: Invite, now: number) {
  if (invitation.expires - invitation.issued !== INVITATION_LIFETIME ||
      now < invitation.issued - 60_000 || now >= invitation.expires) {
    reject("INVITATION EXPIRED OR DEVICE CLOCK INCORRECT");
  }
}
