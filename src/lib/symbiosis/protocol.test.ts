// @vitest-environment node
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { INVITATION_LIFETIME, encodeEnvelope, parseEnvelope } from "./envelope";
import { createSymbiosis, type Symbiosis } from "./protocol";
import { createQrAssembler, qrFrames } from "./qr";
import { indexedVault } from "./vault";

let now: number;
let ids = 0;
beforeEach(() => { now = 1_799_000_000_000; });

function participant(alias: string) {
  const name = `symbiosis-test-${++ids}`;
  const reload = () => createSymbiosis(indexedVault(name), () => now);
  const client = reload();
  return { client, reload, ready: client.createIdentity(alias) };
}

async function connect(a: Symbiosis, b: Symbiosis) {
  const invite = await a.beginHandshake();
  const response = await b.respond(invite);
  await a.acceptResponse(response);
  const [alice, blue] = await Promise.all([a.dashboard(), b.dashboard()]);
  expect(alice?.handshake?.code).toMatch(/^(?:[0-9A-F]{4} ){7}[0-9A-F]{4}$/);
  expect(alice?.handshake?.code).toBe(blue?.handshake?.code);
  const id = alice!.handshake!.id;
  expect(alice?.relationships.find((item) => item.id === id)).toBeUndefined();
  expect(blue?.relationships.find((item) => item.id === id)).toBeUndefined();
  const confirm = await a.confirm("in-person");
  const receipt = await b.acceptProof(confirm, "trusted-remote");
  expect((await a.dashboard())?.relationships.find((item) => item.id === id)).toBeUndefined();
  await a.acceptProof(receipt!);
  return { invite, response, confirm, receipt, id };
}

describe("Symbiosis experimental Olm transport", () => {
  it("establishes two independently confirmed peers and exchanges Unicode on persisted sessions", async () => {
    const a = participant("Blue"), b = participant("Amber"), c = participant("Violet");
    await Promise.all([a.ready, b.ready, c.ready]);
    const { id, receipt } = await connect(a.client, b.client);
    const wire = await a.reload().encrypt(id, 'Bunurong 🐍\n{"place":"Frankston"}');
    expect(wire).not.toContain("Frankston");
    await expect(c.client.decrypt(wire)).rejects.toThrow("UNKNOWN RELATIONSHIP");
    await expect(b.reload().decrypt(wire)).resolves.toBe('Bunurong 🐍\n{"place":"Frankston"}');
    await expect(b.client.decrypt(wire)).rejects.toThrow("ALREADY PROCESSED");
    const reply = await b.reload().encrypt(id, "Reply");
    expect((await b.reload().dashboard())?.relationships[0].handshakeReceipt).toBe(receipt);
    await expect(a.reload().decrypt(reply)).resolves.toBe("Reply");
    expect(JSON.stringify(await a.client.dashboard())).not.toMatch(/pickle|sessionKey|root_key|privateKey/);
    expect((await a.reload().dashboard())?.relationships[0].messages).toBe(2);
  });

  it("rejects edited ciphertext without changing state and accepts bounded out-of-order packets", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const { id } = await connect(a.client, b.client);
    const first = await a.client.encrypt(id, "one");
    const second = await a.client.encrypt(id, "two");
    const third = await a.client.encrypt(id, "three");
    const message = parseEnvelope(third);
    expect(message.kind).toBe("message");
    if (message.kind !== "message") throw new Error();
    const i = Math.floor(message.cipher.body.length / 2);
    const body = message.cipher.body.slice(0, i) + (message.cipher.body[i] === "A" ? "B" : "A") + message.cipher.body.slice(i + 1);
    await expect(b.client.decrypt(encodeEnvelope({ ...message, cipher: { ...message.cipher, body } }))).rejects.toThrow("MODIFIED OR INVALID");
    expect((await b.client.dashboard())?.relationships[0].messages).toBe(0);
    await expect(b.client.decrypt(third)).resolves.toBe("three");
    await expect(b.client.decrypt(first)).resolves.toBe("one");
    await expect(b.client.decrypt(second)).resolves.toBe("two");
    expect(new Set([first, second, third]).size).toBe(3);
  });

  it("rotates its public ratchet key after two-way exchanges", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const { id } = await connect(a.client, b.client);
    const ratchetPublic = (wire: string) => {
      const message = parseEnvelope(wire);
      if (message.kind !== "message" || message.cipher.type !== 1) throw new Error("Expected an Olm normal message");
      // Olm v1 serializes a version byte followed by the 32-byte Curve25519 ratchet-key field.
      const packet = Buffer.from(message.cipher.body, "base64");
      expect(packet[1]).toBe(0x0a);
      expect(packet[2]).toBe(32);
      return packet.subarray(3, 35).toString("hex");
    };
    const first = await a.client.encrypt(id, "Sample");
    const second = await a.client.encrypt(id, "Sample");
    expect(first).not.toBe(second);
    expect(ratchetPublic(first)).toBe(ratchetPublic(second));
    await b.client.decrypt(first);
    await b.client.decrypt(second);
    await a.client.decrypt(await b.client.encrypt(id, "Ratchet reply"));
    const next = await a.client.encrypt(id, "Sample");
    expect(ratchetPublic(next)).not.toBe(ratchetPublic(second));
    await expect(b.client.decrypt(next)).resolves.toBe("Sample");
  });

  it("withholds output when persistence fails and recovers from the prior committed state", async () => {
    type Data = NonNullable<Parameters<typeof createSymbiosis>[0]> extends import("./vault").Vault<infer T> ? T : never;
    const backing = indexedVault<Data>(`symbiosis-test-${++ids}`);
    let fail = false;
    const a = createSymbiosis({
      read: backing.read,
      async commit(...args) {
        if (fail) throw new Error("Simulated write interruption");
        await backing.commit(...args);
      },
    }, () => now);
    const b = participant("Amber");
    await Promise.all([a.createIdentity("Blue"), b.ready]);
    const { id } = await connect(a, b.client);
    fail = true;
    await expect(a.encrypt(id, "Interrupted")).rejects.toThrow("Simulated write interruption");
    expect((await a.dashboard())?.relationships[0].latestEnvelope).toBeUndefined();
    expect((await a.dashboard())?.relationships[0].messages).toBe(0);
    fail = false;
    await expect(b.client.decrypt(await a.encrypt(id, "Retry"))).resolves.toBe("Retry");
  });

  it("prunes handshake material, rejects stale and replayed invitations and refuses unconfirmed proof", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const invite = await a.client.beginHandshake();
    now += INVITATION_LIFETIME;
    await expect(b.client.respond(invite)).rejects.toThrow("INVITATION EXPIRED");
    const completed = await connect(a.client, b.client);
    await expect(b.client.respond(completed.invite)).rejects.toThrow("INVITATION ALREADY PROCESSED");
    await expect(a.client.acceptProof(completed.receipt!)).rejects.toThrow("INVITATION ALREADY PROCESSED");
    expect((await a.client.dashboard())?.handshake).toBeUndefined();
    await expect(a.client.confirm("bad" as never)).rejects.toThrow("CHOOSE HOW");
  });

  it("never silently replaces a local identity and isolates concurrent peer sessions and writes", async () => {
    const a = participant("Blue"), b = participant("Amber"), c = participant("Violet");
    await Promise.all([a.ready, b.ready, c.ready]);
    const ab = await connect(a.client, b.client);
    const ac = await connect(a.client, c.client);
    const race = await Promise.allSettled([a.client.encrypt(ab.id, "one"), a.reload().encrypt(ab.id, "two")]);
    const winner = race.find((item) => item.status === "fulfilled");
    const loser = race.find((item) => item.status === "rejected");
    expect(winner?.status).toBe("fulfilled");
    expect(loser?.status).toBe("rejected");
    const wire = winner?.status === "fulfilled" ? winner.value : "";
    await expect(c.client.decrypt(wire)).rejects.toThrow("UNKNOWN RELATIONSHIP");
    const first = await b.client.decrypt(wire);
    expect(["one", "two"]).toContain(first);
    await expect(b.client.decrypt(await a.client.encrypt(ab.id, "safe retry"))).resolves.toBe("safe retry");
    await expect(c.client.decrypt(await a.client.encrypt(ac.id, "separate"))).resolves.toBe("separate");
    await expect(a.client.createIdentity("Different")).rejects.toThrow("CONFIRM IDENTITY REPLACEMENT");
    const oldIdentity = (await a.client.dashboard())?.fingerprint;
    await a.client.createIdentity("Different", true);
    expect((await a.client.dashboard())?.fingerprint).not.toBe(oldIdentity);
    expect((await a.client.dashboard())?.relationships).toHaveLength(0);
  });

  it("validates canonical envelopes and reassembles larger messages with arbitrary scan order", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const { id } = await connect(a.client, b.client);
    const text = "abc".repeat(1300);
    const wire = await a.client.encrypt(id, text);
    expect(() => parseEnvelope(wire.replace("1.olm", "9.olm"))).toThrow("UNSUPPORTED PROTOCOL VERSION");
    expect(() => parseEnvelope(wire + ".")).toThrow("MODIFIED OR INVALID");
    const frames = await qrFrames(wire);
    expect(frames.length).toBeGreaterThan(1);
    const assemble = createQrAssembler();
    for (const frame of [...frames].reverse()) {
      const result = await assemble(frame);
      if (result.value) {
        expect(result.value).toBe(wire);
        await expect(b.client.decrypt(result.value)).resolves.toBe(text);
      }
    }
  });

  it("rejects a replacement identity when reverifying a named relationship", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const { id } = await connect(a.client, b.client);
    await b.client.createIdentity("Amber", true);
    const invite = await a.client.beginHandshake(id);
    await expect(a.client.acceptResponse(await b.client.respond(invite))).rejects.toThrow("UNVERIFIED IDENTITY CHANGE");
    expect((await a.client.dashboard())?.relationships[0].status).toBe("verified");
  });

  it("retains local block decisions across deletion", async () => {
    const a = participant("Blue"), b = participant("Amber");
    await Promise.all([a.ready, b.ready]);
    const { id } = await connect(a.client, b.client);
    await a.client.manage(id, "block");
    await expect(a.client.decrypt(await b.client.encrypt(id, "blocked"))).rejects.toThrow("BLOCKED");
    await a.client.manage(id, "delete");
    await expect(a.client.respond(await b.client.beginHandshake())).rejects.toThrow("BLOCKED");
  });
});
