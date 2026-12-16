import {
  INVALID, INVITATION_LIFETIME, MAX_MESSAGE_BYTES, aliasSchema, base64url, checkTime, comparisonCode,
  digest, encodeEnvelope, parseEnvelope, publicFingerprint, randomId, readBase64url, reject,
  signatureInput, unsignedData, utf8,
  type Cipher, type Envelope, type Invite, type PublicIdentity, type Response, type UnsignedEnvelope,
} from "./envelope";
import { loadOlm } from "./olm";
import { createVaultKey, indexedVault, type Vault } from "./vault";

type Proof = Extract<Envelope, { kind: "confirm" | "receipt" }>;
type Signed = Extract<Envelope, { sig: string }>;
export type Verification = "in-person" | "trusted-remote";
type RelationshipStatus = "verified" | "archived" | "blocked";
type Relationship = {
  id: string;
  peer: PublicIdentity;
  fingerprint: string;
  visual: string;
  label: string;
  method: Verification;
  created: number;
  exchanged?: number;
  messages: number;
  status: RelationshipStatus;
  pickle?: string;
  seen: string[];
  latestEnvelope?: string;
  handshakeReceipt?: string;
};
type Pending = {
  role: "initiator" | "responder";
  invite: Invite;
  response?: Response;
  account?: string;
  session?: string;
  output: string;
  verification?: Verification;
  expectedPeer?: PublicIdentity;
};
type State = {
  identity: PublicIdentity;
  pending?: Pending;
  pins: { identity: PublicIdentity; blocked: boolean }[];
  relationships: Relationship[];
  consumed: { id: string; expires: number }[];
};
type HandshakeSummary = {
  role: Pending["role"];
  id: string;
  expires: number;
  fingerprint?: string;
  code?: string;
  peer?: string;
  peerFingerprint?: string;
  output: string;
  next: "response" | "confirm" | "receipt";
};
export type RelationshipSummary = Omit<Relationship, "pickle" | "seen">;
export type Dashboard = {
  identity: PublicIdentity;
  fingerprint: string;
  publicEnvelope: string;
  handshake?: HandshakeSummary;
  relationships: RelationshipSummary[];
};

const signingAlgorithm = { name: "ECDSA", namedCurve: "P-256" };
const signatureAlgorithm = { name: "ECDSA", hash: "SHA-256" };
const samePeer = (a: PublicIdentity, b: PublicIdentity) => a.device === b.device && a.signingKey === b.signingKey;
const pickCipher = (wire: string): Cipher => JSON.parse(wire) as Cipher;

function validAlias(alias: string) {
  const parsed = aliasSchema.safeParse(alias);
  return parsed.success ? parsed.data : reject("ENTER AN ALIAS BETWEEN 1 AND 40 CHARACTERS");
}

function requireConfirm(method: Verification) {
  if (method !== "in-person" && method !== "trusted-remote") reject("CHOOSE HOW YOU COMPARED THE VERIFICATION CODE");
}

async function sign<T extends UnsignedEnvelope>(key: CryptoKey, input: T) {
  const signature = await crypto.subtle.sign(signatureAlgorithm, key, signatureInput(input));
  return { ...input, sig: base64url(new Uint8Array(signature)) };
}

async function verify(envelope: Signed, identity: PublicIdentity) {
  let valid = false;
  try {
    const key = await crypto.subtle.importKey("raw", readBase64url(identity.signingKey), signingAlgorithm, false, ["verify"]);
    valid = await crypto.subtle.verify(signatureAlgorithm, key, readBase64url(envelope.sig), signatureInput(envelope));
  } catch {
    reject();
  }
  if (!valid) reject();
}

async function transcript(invite: Invite, response: Response) {
  // Canonical unsigned fields avoid including the potentially malleable representation
  // of an otherwise valid ECDSA signature in the compared transcript.
  return digest("transcript", JSON.stringify([unsignedData(invite), unsignedData(response)]));
}

function verifyPeer(state: State, peer: PublicIdentity) {
  if (state.identity.device === peer.device || state.identity.signingKey === peer.signingKey) reject("CHOOSE A DIFFERENT PARTICIPANT DEVICE");
  const pin = state.pins.find(({ identity }) => identity.device === peer.device);
  if (pin?.blocked) reject("RELATIONSHIP BLOCKED");
  if (pin && !samePeer(pin.identity, peer)) reject("UNVERIFIED IDENTITY CHANGE");
}

function remember(state: State, invite: Invite, now: number) {
  state.consumed = state.consumed.filter((item) => item.expires > now);
  if (state.consumed.length >= 128) reject("TOO MANY RECENT INVITATIONS. WAIT FOR THEM TO EXPIRE.");
  state.consumed.push({ id: invite.id, expires: invite.expires });
}

function requireFresh(state: State, invite: Invite, now: number) {
  checkTime(invite, now);
  if (state.consumed.some((item) => item.id === invite.id)) reject("INVITATION ALREADY PROCESSED");
}

async function establish(state: State, peer: PublicIdentity, id: string, visual: string, pickle: string, method: Verification, now: number) {
  verifyPeer(state, peer);
  if (!state.pins.some(({ identity }) => samePeer(identity, peer))) {
    if (state.pins.length >= 64) reject("TRUSTED DEVICE LIMIT REACHED");
    state.pins.push({ identity: peer, blocked: false });
  }
  if (state.relationships.length >= 32) reject("RELATIONSHIP GARDEN IS FULL");
  for (const old of state.relationships) {
    if (old.status === "verified" && samePeer(old.peer, peer)) {
      old.status = "archived";
      delete old.pickle;
      old.seen = [];
      delete old.latestEnvelope;
      delete old.handshakeReceipt;
    }
  }
  state.relationships.push({
    id, peer, fingerprint: await publicFingerprint(peer), visual, method, label: peer.alias,
    created: now, messages: 0, status: "verified", pickle, seen: [],
  });
}

const sessionControl = (kind: "confirm" | "receipt", hash: string) => JSON.stringify(["bss-symbiosis", 1, kind, hash]);

export function createSymbiosis(vault: Vault<State> = indexedVault(), clock = Date.now) {
  async function requireVault() {
    return (await vault.read()) ?? reject("CREATE A LOCAL IDENTITY FIRST");
  }

  async function mutate<T>(update: (state: State, signing: CryptoKey) => Promise<T> | T) {
    const entry = await requireVault();
    const result = await update(entry.state, entry.keys.signing);
    await vault.commit(entry.version, entry.keys, entry.state);
    return result;
  }

  async function createIdentity(alias: string, replace = false) {
    const label = validAlias(alias);
    const existing = await vault.read();
    if (existing && !replace) reject("CONFIRM IDENTITY REPLACEMENT FIRST");
    const keys = await crypto.subtle.generateKey(signingAlgorithm, false, ["sign", "verify"]);
    const identity: PublicIdentity = {
      alias: label, device: randomId(), created: clock(),
      signingKey: base64url(new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey))),
    };
    await vault.commit(existing?.version ?? null, { signing: keys.privateKey, encryption: await createVaultKey() }, {
      identity, relationships: [], pins: [], consumed: [],
    });
  }

  async function dashboard(): Promise<Dashboard | null> {
    const entry = await vault.read();
    if (!entry) return null;
    const { identity, pending, relationships } = entry.state;
    let handshake: HandshakeSummary | undefined;
    if (pending && clock() < pending.invite.expires) {
      const hash = pending.response && await transcript(pending.invite, pending.response);
      const peer = pending.role === "responder" ? pending.invite.identity : pending.response?.identity;
      handshake = {
        role: pending.role, next: pending.role === "responder" ? "confirm" : pending.session ? "receipt" : "response",
        id: pending.invite.id, expires: pending.invite.expires, output: pending.output,
        fingerprint: hash, code: hash && comparisonCode(hash),
        peer: peer?.alias,
        peerFingerprint: peer && await publicFingerprint(peer),
      };
    }
    return {
      identity, handshake, fingerprint: await publicFingerprint(identity),
      publicEnvelope: encodeEnvelope(await sign(entry.keys.signing, { kind: "identity", identity })),
      relationships: relationships.map(({ pickle, seen, ...relationship }) => {
        void pickle;
        void seen;
        return relationship;
      }),
    };
  }

  async function beginHandshake(relationshipId?: string) {
    const { Account } = await loadOlm();
    return mutate(async (state, signing) => {
      if (state.pending && state.pending.invite.expires > clock()) reject("FINISH OR CANCEL THE CURRENT HANDSHAKE FIRST");
      const now = clock();
      const target = relationshipId ? state.relationships.find(({ id }) => id === relationshipId) : undefined;
      if (relationshipId && (!target || target.status === "blocked")) reject("RE-VERIFICATION UNAVAILABLE");
      using account = new Account();
      const invite = await sign(signing, {
        kind: "invite", id: randomId(), identity: state.identity,
        ephemeral: JSON.parse(account.identityKeys()).curve25519 as string,
        issued: now, expires: now + INVITATION_LIFETIME,
      });
      const output = encodeEnvelope(invite);
      state.pending = { role: "initiator", invite, account: account.pickle(), output, expectedPeer: target?.peer };
      return output;
    });
  }

  async function respond(input: string) {
    const invite = parseEnvelope(input);
    if (invite.kind !== "invite") reject("IMPORT A HANDSHAKE INVITATION");
    await verify(invite, invite.identity);
    const { Account } = await loadOlm();
    return mutate(async (state, signing) => {
      requireFresh(state, invite, clock());
      verifyPeer(state, invite.identity);
      if (state.pending && state.pending.invite.expires > clock()) reject("FINISH OR CANCEL THE CURRENT HANDSHAKE FIRST");
      using account = new Account();
      account.generateOneTimeKeys(1);
      const [prekey] = Object.values(JSON.parse(account.oneTimeKeys()).curve25519 as Record<string, string>);
      const response = await sign(signing, {
        kind: "response", id: invite.id, invitation: await digest("invitation", encodeEnvelope(invite)),
        identity: state.identity, prekey, ephemeral: JSON.parse(account.identityKeys()).curve25519 as string,
      });
      const output = encodeEnvelope(response);
      state.pending = { role: "responder", invite, response, account: account.pickle(), output };
      return output;
    });
  }

  async function acceptResponse(input: string) {
    const response = parseEnvelope(input);
    if (response.kind !== "response") reject("IMPORT A HANDSHAKE RESPONSE");
    await verify(response, response.identity);
    return mutate(async (state) => {
      const pending = state.pending;
      if (!pending || pending.role !== "initiator" || pending.response) reject("NO MATCHING INVITATION AWAITS A RESPONSE");
      requireFresh(state, pending.invite, clock());
      verifyPeer(state, response.identity);
      if (pending.expectedPeer && !samePeer(pending.expectedPeer, response.identity)) reject("UNVERIFIED IDENTITY CHANGE");
      if (response.id !== pending.invite.id ||
          response.invitation !== await digest("invitation", encodeEnvelope(pending.invite))) reject();
      pending.response = response;
    });
  }

  async function confirm(method: Verification) {
    requireConfirm(method);
    const { Account } = await loadOlm();
    return mutate(async (state, signing) => {
      const pending = state.pending;
      if (!pending?.response || !pending.account || pending.role !== "initiator") reject("IMPORT THE OTHER DEVICE’S RESPONSE FIRST");
      requireFresh(state, pending.invite, clock());
      const hash = await transcript(pending.invite, pending.response);
      using account = Account.fromPickle(pending.account);
      using session = account.createOutboundSession(pending.response.ephemeral, pending.response.prekey);
      const cipher = pickCipher(session.encrypt(sessionControl("confirm", hash)));
      const proof = await sign(signing, { kind: "confirm", id: pending.invite.id, transcript: hash, cipher });
      pending.session = session.pickle();
      delete pending.account;
      pending.verification = method;
      pending.output = encodeEnvelope(proof);
      return pending.output;
    });
  }

  async function acceptProof(input: string, method?: Verification) {
    const proof = parseEnvelope(input);
    if (proof.kind !== "confirm" && proof.kind !== "receipt") reject("IMPORT A HANDSHAKE CONFIRMATION OR RECEIPT");
    const { Account, Session } = await loadOlm();
    return mutate(async (state, signing) => {
      const now = clock();
      const pending = state.pending;
      if (state.consumed.some(({ id }) => id === proof.id)) reject("INVITATION ALREADY PROCESSED");
      if (!pending?.response || proof.id !== pending.invite.id) reject("NO MATCHING HANDSHAKE");
      requireFresh(state, pending.invite, now);
      const hash = await transcript(pending.invite, pending.response);
      if (proof.transcript !== hash) reject();
      let receipt: string | undefined;
      if (proof.kind === "confirm") {
        if (!method || pending.role !== "responder" || !pending.account || proof.cipher.type !== 0) reject();
        requireConfirm(method);
        await verify(proof, pending.invite.identity);
        using account = Account.fromPickle(pending.account);
        using inbound = account.createInboundSession(proof.cipher.body);
        if (inbound.senderIdentityKey !== pending.invite.ephemeral || inbound.plaintext !== sessionControl("confirm", hash)) reject();
        using session = inbound.takeSession();
        const cipher = pickCipher(session.encrypt(sessionControl("receipt", hash)));
        receipt = encodeEnvelope(await sign(signing, { kind: "receipt", id: proof.id, transcript: hash, cipher } satisfies Omit<Proof, "sig">));
        await establish(state, pending.invite.identity, proof.id, hash, session.pickle(), method, now);
        state.relationships.at(-1)!.handshakeReceipt = receipt;
      } else {
        if (pending.role !== "initiator" || !pending.session || !pending.verification || proof.cipher.type !== 1) reject();
        await verify(proof, pending.response.identity);
        using session = Session.fromPickle(pending.session);
        if (session.decrypt(proof.cipher.type, proof.cipher.body) !== sessionControl("receipt", hash)) reject();
        await establish(state, pending.response.identity, proof.id, hash, session.pickle(), pending.verification, now);
      }
      remember(state, pending.invite, now);
      delete state.pending;
      return receipt;
    });
  }

  function relationshipFor(state: State, id: string) {
    const relationship = state.relationships.find((item) => item.id === id);
    if (!relationship) reject("UNKNOWN RELATIONSHIP");
    if (relationship.status === "blocked") reject("RELATIONSHIP BLOCKED");
    if (relationship.status !== "verified" || !relationship.pickle) reject("RE-VERIFICATION REQUIRED");
    return relationship as Relationship & { pickle: string };
  }

  async function encrypt(id: string, plaintext: string) {
    if (!plaintext.length || utf8.encode(plaintext).length > MAX_MESSAGE_BYTES) reject("ENTER A MESSAGE OF UP TO 4,096 UTF-8 BYTES");
    const { Session } = await loadOlm();
    return mutate((state) => {
      const relationship = relationshipFor(state, id);
      using session = Session.fromPickle(relationship.pickle);
      const cipher = pickCipher(session.encrypt(plaintext));
      const wire = encodeEnvelope({ kind: "message", session: id, cipher });
      relationship.pickle = session.pickle();
      relationship.latestEnvelope = wire;
      relationship.messages++;
      relationship.exchanged = clock();
      return wire;
    });
  }

  async function decrypt(input: string) {
    const message = parseEnvelope(input);
    if (message.kind !== "message") reject("IMPORT AN ENCRYPTED MESSAGE");
    const { Session } = await loadOlm();
    return mutate(async (state) => {
      const relationship = relationshipFor(state, message.session);
      const token = await digest("replay", JSON.stringify(message.cipher));
      if (relationship.seen.includes(token)) reject("MESSAGE ALREADY PROCESSED");
      using session = Session.fromPickle(relationship.pickle);
      let plaintext: string;
      try {
        plaintext = session.decrypt(message.cipher.type, message.cipher.body);
      } catch {
        return reject();
      }
      if (utf8.encode(plaintext).length > MAX_MESSAGE_BYTES) reject();
      relationship.pickle = session.pickle();
      relationship.seen = [...relationship.seen.slice(-255), token];
      relationship.messages++;
      relationship.exchanged = clock();
      return plaintext;
    });
  }

  async function manage(id: string, action: "rename" | "archive" | "block" | "delete", name = "") {
    return mutate((state) => {
      const relationship = state.relationships.find((item) => item.id === id);
      if (!relationship) reject("UNKNOWN RELATIONSHIP");
      if (action === "rename") {
        relationship.label = validAlias(name);
        return;
      }
      if (action === "delete") {
        state.relationships = state.relationships.filter((item) => item.id !== id);
        return;
      }
      const affected = action === "block"
        ? state.relationships.filter((item) => samePeer(item.peer, relationship.peer))
        : [relationship];
      for (const item of affected) {
        item.status = action === "block" || item.status === "blocked" ? "blocked" : "archived";
        delete item.pickle;
        delete item.latestEnvelope;
        delete item.handshakeReceipt;
        item.seen = [];
      }
      if (action === "block") {
        const pin = state.pins.find(({ identity }) => samePeer(identity, relationship.peer));
        if (pin) pin.blocked = true;
      }
    });
  }

  async function cancelHandshake() {
    return mutate((state) => {
      if (state.pending && state.pending.invite.expires > clock()) remember(state, state.pending.invite, clock());
      delete state.pending;
    });
  }

  return { createIdentity, dashboard, beginHandshake, respond, acceptResponse, confirm, acceptProof, cancelHandshake, encrypt, decrypt, manage };
}

export type Symbiosis = ReturnType<typeof createSymbiosis>;
