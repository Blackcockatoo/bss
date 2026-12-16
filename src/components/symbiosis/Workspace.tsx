"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { ChamberMap, Observatory, Orbits, chambers, type Tool as Module } from "./Cosmos";
import { comparisonCode, digest, encodeEnvelope, MAX_QR_BYTES, parseEnvelope, SymbiosisError, utf8 } from "@/lib/symbiosis/envelope";
import type { Dashboard, RelationshipSummary, Symbiosis, Verification } from "@/lib/symbiosis/protocol";
import styles from "./symbiosis.module.css";
import { useHandshakeAudio } from "./useHandshakeAudio";

const QrOutput = dynamic(() => import("./QrOutput").then((module) => module.QrOutput), { ssr: false });
const QrReader = dynamic(() => import("./QrReader"), { ssr: false });
const Organism = dynamic(() => import("./Art").then((module) => module.Organism), { ssr: false });
const SecurityLaboratory = dynamic(() => import("./SecurityLaboratory"));
const Interference = dynamic(() => import("./Art").then((module) => module.Interference), { ssr: false });

function useWorkspace() {
  const [service, setService] = useState<Symbiosis>();
  const [view, setView] = useState<Dashboard | null>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void import("@/lib/symbiosis/protocol").then(async ({ createSymbiosis }) => {
      if (!globalThis.isSecureContext || !globalThis.crypto?.subtle || !globalThis.indexedDB) {
        throw new Error("Vault unavailable.");
      }
      const instance = createSymbiosis();
      const state = await instance.dashboard();
      if (active) {
        setService(instance);
        setView(state);
      }
    }).catch(() => { if (active) setNotice("The local vault is unavailable. Use a supported browser in a secure window."); });
    return () => { active = false; };
  }, []);

  async function operate<T>(action: () => Promise<T>, success: string, receive?: (result: T) => void): Promise<boolean> {
    setBusy(true);
    setNotice("");
    try {
      const result = await action();
      receive?.(result);
      if (service) {
        try { setView(await service.dashboard()); }
        catch { /* A refresh failure does not undo a committed action. */ }
      }
      setNotice(success);
      return true;
    } catch (error) {
      setNotice(error instanceof SymbiosisError ? error.message : "Operation failed. Check browser storage or the imported data and try again.");
      if (service) {
        try { setView(await service.dashboard()); }
        catch { setView(undefined); }
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { service, view, busy, notice, operate };
}

function Output({ value, title, ordinary }: { value: string; title?: string; ordinary?: boolean }) {
  return <QrOutput key={value} value={value} title={title} ordinary={ordinary} />;
}

function Import({ value, setValue }: { value: string; setValue: (value: string) => void }) {
  return <>
    <label>Paste the envelope<textarea rows={3} value={value} maxLength={12_000} spellCheck={false} onChange={(event) => setValue(event.target.value)} /></label>
    <ReaderPanel setValue={setValue} />
  </>;
}

function ReaderPanel({ setValue }: { setValue: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className={styles.actions}><button onClick={() => setOpen(!open)}>{open ? "Close local reader" : "Open local reader"}</button></div>
    {open && <QrReader onValue={(value) => { setValue(value); setOpen(false); }} />}
  </>;
}

function Identity({ service, view, operate, reduced }: {
  service?: Symbiosis; view?: Dashboard | null; operate: ReturnType<typeof useWorkspace>["operate"]; reduced?: boolean;
}) {
  const [alias, setAlias] = useState("");
  const [petName, setPetName] = useState("");
  useEffect(() => {
    let active = true;
    void import("@/lib/registry/repository").then(async ({ createPetRepository }) => {
      const pet = await createPetRepository().loadActiveRecord();
      if (active && pet) setPetName(pet.name);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  if (view) return <div className={styles.identity}>
    <Organism fingerprint={view.fingerprint} style="Recursive serpent" birth={!reduced} />
    <div><h3>{view.identity.alias}</h3>{petName && <p>MetaPet guardian · {petName}</p>}<p>Local identity · Peers verify it during a handshake.</p>
      <code className={styles.code}>{comparisonCode(view.fingerprint)}</code>
      <details><summary>Device details</summary><dl>
        <dt>Public signing key</dt><dd>{view.identity.signingKey}</dd>
        <dt>Public device ID</dt><dd>{view.identity.device}</dd>
        <dt>Created</dt><dd>{new Date(view.identity.created).toLocaleString()}</dd>
        <dt>Version</dt><dd>Symbiosis 1</dd>
      </dl></details>
    </div>
    <Output value={view.publicEnvelope} title="Public identity QR and envelope" />
  </div>;
  return <form onSubmit={(event) => {
    event.preventDefault();
    if (service) void operate(() => service.createIdentity(alias), "Local identity created.");
  }}>
    <p>Choose a public alias. You control when you share it. Your MetaPet’s genome stays separate from your keys.</p>
    <label>Public alias<input value={alias} maxLength={40} onChange={(event) => setAlias(event.target.value)} required autoComplete="off" /></label>
    <button disabled={!service}>Create local identity</button>
  </form>;
}

function HandshakePanel({ service, view, operate, reduced }: {
  service: Symbiosis; view: Dashboard; operate: ReturnType<typeof useWorkspace>["operate"]; reduced: boolean;
}) {
  const [input, setInput] = useState("");
  const [method, setMethod] = useState<Verification | "">("");
  const [receipt, setReceipt] = useState("");
  const pending = view.handshake;
  const [complete, setComplete] = useState("");
  const audio = useHandshakeAudio(reduced);
  const sound = <div className={styles.actions}>
    <button type="button" aria-pressed={audio.enabled} disabled={reduced} onClick={() => void audio.toggle()}>Handshake sound</button>
    <span>{reduced ? "Silent in reduced sensory mode" : audio.enabled ? "On for this visit to Intersection" : "Off"}</span>
    {audio.unavailable && <p role="status">Audio is unavailable on this device.</p>}
  </div>;

  function resolveHarmony() {
    if (!pending?.fingerprint || !pending.peerFingerprint) return;
    setComplete(pending.fingerprint);
    audio.play(view.fingerprint, pending.peerFingerprint, pending.fingerprint);
  }

  if (!pending) {
    const latestReceipt = receipt || view.relationships.findLast((item) => item.handshakeReceipt)?.handshakeReceipt;
    return <>
      {complete && <figure className={styles.packet} data-packet="opened">
        <div><Organism fingerprint={complete} generator="Clifford torus"/></div>
        <figcaption>Two identities. One verified relationship.</figcaption>
      </figure>}
      {sound}
      {latestReceipt && <Output value={latestReceipt} title="Send this receipt to finish on the other device" />}
      <p>Begin a new handshake or import an invitation. Agree who starts before you exchange envelopes.</p>
      <button onClick={() => { setReceipt(""); setInput(""); setMethod(""); setComplete(""); void operate(service.beginHandshake, "Invitation ready."); }}>Create invitation</button>
      <Import value={input} setValue={setInput} />
      <button disabled={!input.trim()} onClick={() => operate(() => service.respond(input), "Response ready. Compare the entire verification code.", () => { setInput(""); setComplete(""); })}>Accept invitation</button>
    </>;
  }
  const needsComparison = Boolean(pending.code && pending.next !== "receipt");
  return <>
    {sound}
    <p className={styles.eyebrow}>{pending.role === "initiator" ? "Initiating device" : "Responding device"} · Invitation {pending.id}</p>
    <p>Expires at {new Date(pending.expires).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} on this device.</p>
    <Output value={pending.output} title={pending.next === "response" ? "Send this to the other device" : pending.next === "receipt" ? "Send your signed confirmation" : pending.role === "responder" ? "Return this response to the initiator" : "Original invitation"} />
    {needsComparison && <div className={styles.verification}>
      <div className={styles.convergence} aria-hidden="true">
        <Organism fingerprint={view.fingerprint}/><Organism fingerprint={pending.peerFingerprint ?? ""}/>
      </div>
      {pending.peerFingerprint && <Interference first={view.fingerprint} second={pending.peerFingerprint}/>}
      <figure><Organism fingerprint={pending.fingerprint ?? ""} generator="Tesseract"/>
        <figcaption>Shared transcript geometry. Compare the full code below.</figcaption></figure>
      <h3>Compare with {pending.peer}</h3>
      <code className={styles.code}>{pending.code}</code>
      <p>Read all eight groups together, in person or through a trusted call. If any part differs, cancel and start again.</p>
      <label>I compared the full code and it matches
        <select value={method} onChange={(event) => setMethod(event.target.value as Verification | "")}>
          <option value="">Choose verification method</option><option value="in-person">In person</option><option value="trusted-remote">Trusted remote call</option>
        </select>
      </label>
    </div>}
    {!(pending.next === "response" && pending.code) && <Import value={input} setValue={setInput} />}
    <div className={styles.actions}>
      {pending.next === "response" && !pending.code && <button disabled={!input.trim()} onClick={() => operate(() => service.acceptResponse(input), "Compare the full verification code before confirming.", () => setInput(""))}>Import response</button>}
      {pending.next === "response" && pending.code && <button disabled={!method} onClick={() => {
        if (method) void operate(() => service.confirm(method), "Send your confirmation. Then import the other device’s receipt.");
      }}>Confirm matching code</button>}
      {pending.next === "confirm" && <button disabled={!method || !input.trim()} onClick={() => {
        if (method) void operate(() => service.acceptProof(input, method), "HANDSHAKE COMPLETE — RELATIONSHIP ESTABLISHED. Send the receipt.", (wire) => { setReceipt(wire ?? ""); setInput(""); resolveHarmony(); });
      }}>Verify and create receipt</button>}
      {pending.next === "receipt" && <button disabled={!input.trim()} onClick={() => operate(() => service.acceptProof(input), "HANDSHAKE COMPLETE — RELATIONSHIP ESTABLISHED", () => { setInput(""); resolveHarmony(); })}>Import receipt and finish</button>}
      <button onClick={() => operate(service.cancelHandshake, "Invitation cancelled.", () => { setInput(""); setMethod(""); })}>Cancel invitation</button>
    </div>
  </>;
}

function Garden({ view, service, operate, onHandshake }: {
  view: Dashboard; service: Symbiosis; operate: ReturnType<typeof useWorkspace>["operate"]; onHandshake: (relationshipId?: string) => void;
}) {
  const [edit, setEdit] = useState("");
  const [label, setLabel] = useState("");
  const [confirm, setConfirm] = useState<{ id: string; action: "archive" | "block" | "delete" }>();
  if (!view.relationships.length) return <><p>Your garden grows with each verified relationship.</p><button onClick={() => onHandshake()}>Open The Handshake</button></>;
  return <>
    <Orbits relationships={view.relationships} fingerprint={view.fingerprint}/>
    <div className={styles.garden}>
    {view.relationships.map((relationship) => <article id={`relationship-${relationship.id}`} className={styles.relationship} key={relationship.id}>
      <Organism fingerprint={relationship.visual} stage={relationship.messages % 7} />
      <h3>{relationship.label}</h3>
      <p>{relationship.status} · {relationship.method === "in-person" ? "Verified in person" : "Verified remotely"}</p>
      <p>{relationship.messages} successful local message operations · Visual stage {relationship.messages % 7 + 1}</p>
      <details><summary>Verification and dates</summary>
        <code className={styles.code}>{comparisonCode(relationship.fingerprint)}</code>
        <p>Established {new Date(relationship.created).toLocaleDateString()}.{relationship.exchanged && ` Last exchange ${new Date(relationship.exchanged).toLocaleString()}.`}</p>
        <Output title="Public verification QR" value={encodeEnvelope({ kind: "verification", fingerprint: relationship.fingerprint })} />
      </details>
      {edit === relationship.id && <label>Local name<input value={label} maxLength={40} onChange={(event) => setLabel(event.target.value)} /></label>}
      <div className={styles.actions}>
        {edit === relationship.id
          ? <button onClick={() => operate(() => service.manage(relationship.id, "rename", label), "Relationship renamed.", () => setEdit(""))}>Save name</button>
          : <button onClick={() => { setEdit(relationship.id); setLabel(relationship.label); }}>Rename</button>}
        {relationship.status !== "blocked" && <button onClick={() => onHandshake(relationship.id)}>Reverify with a fresh handshake</button>}
        {relationship.status === "verified" && <button onClick={() => setConfirm({ id: relationship.id, action: "archive" })}>Archive</button>}
        {relationship.status !== "blocked" && <button onClick={() => setConfirm({ id: relationship.id, action: "block" })}>Block</button>}
        <button onClick={() => setConfirm({ id: relationship.id, action: "delete" })}>Delete locally</button>
      </div>
      {confirm?.id === relationship.id && <div className={styles.warning} role="group" aria-label="Confirm relationship change">
        <p>Confirm {confirm.action}. This removes usable session keys from this device. The other person keeps their own copies.</p>
        <div className={styles.actions}>
          <button onClick={() => operate(() => service.manage(relationship.id, confirm.action), "Local relationship updated.", () => setConfirm(undefined))}>Confirm {confirm.action}</button>
          <button onClick={() => setConfirm(undefined)}>Keep relationship</button>
        </div>
      </div>}
    </article>)}
  </div></>;
}

type PacketPhase = "awaiting" | "sealing" | "sealed" | "authenticating" | "opened" | "rejected";

const packetLabel: Record<PacketPhase, string> = {
  awaiting: "Ciphertext received · awaiting authentication",
  sealing: "Encrypting and saving locally",
  sealed: "Encrypted transmission ready",
  authenticating: "Checking authenticity",
  opened: "Authenticated transmission",
  rejected: "Transmission rejected",
};

function TransmissionMark({ wire, phase, relationship }: { wire: string; phase: PacketPhase; relationship?: string }) {
  const [visual, setVisual] = useState<{ wire: string; seed: string }>();
  useEffect(() => {
    let active = true;
    // Parse before hashing. Drafts, invalid imports and plaintext never enter the renderer.
    try {
      const envelope = parseEnvelope(wire);
      if (envelope.kind === "message") {
        const publicEnvelope = encodeEnvelope(envelope);
        void digest("visual/transmission/v1", publicEnvelope).then((seed) => {
          if (active) setVisual({ wire, seed });
        }).catch(() => undefined);
      }
    } catch { /* An invalid import has no ciphertext artwork. */ }
    return () => { active = false; };
  }, [wire]);
  const seed = visual && visual.wire === wire ? visual.seed : "";
  return <figure className={styles.packet} data-packet={phase} aria-label={packetLabel[phase]}>
    <div key={phase} className={styles.packetMotion} aria-hidden="true">
      {relationship && (phase === "authenticating" || phase === "rejected") && <div className={styles.approach}>
        <Organism fingerprint={relationship} generator="Fourier"/>
      </div>}
      {seed ? <Organism fingerprint={seed} generator={phase === "opened" ? "Rose" : "Clifford torus"}/>
        : <div className={styles.packetSignal}/>}
    </div>
    <figcaption>{packetLabel[phase]}</figcaption>
  </figure>;
}

function EncryptPanel({ relationships, service, operate }: {
  relationships: RelationshipSummary[]; service: Symbiosis; operate: ReturnType<typeof useWorkspace>["operate"];
}) {
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [wire, setWire] = useState("");
  const [phase, setPhase] = useState<PacketPhase>();
  const verified = relationships.filter(({ status }) => status === "verified");
  const relationship = verified.find(({ id }) => id === selected) ?? verified[0];
  if (!relationship) return <p>Finish a handshake to create an encrypted message.</p>;
  return <>
    <form onSubmit={(event) => {
      event.preventDefault();
      setWire("");
      setPhase("sealing");
      void operate(() => service.encrypt(relationship.id, text), "Encrypted locally. Ready to share.", (value) => {
        setText(""); setWire(value); setPhase("sealed");
      }).then((success) => { if (!success) setPhase("rejected"); });
    }}>
      <label>Verified relationship<select value={relationship.id} onChange={(event) => { setSelected(event.target.value); setWire(""); setText(""); setPhase(undefined); }}>
        {verified.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Message<textarea value={text} rows={5} maxLength={4096} spellCheck={false} autoComplete="off" onChange={(event) => setText(event.target.value)} /></label>
      <p>{utf8.encode(text).length} / 4,096 bytes · Plain text, links or short structured data.</p>
      <button disabled={!text || utf8.encode(text).length > 4096}>Encrypt locally</button>
    </form>
    {phase && <TransmissionMark wire={wire} phase={phase}/>}
    {wire ? <Output value={wire} title="Encrypted message" />
      : phase !== "sealing" && relationship.latestEnvelope && parseEnvelope(relationship.latestEnvelope).kind === "message"
        ? <Output value={relationship.latestEnvelope} title="Share the last encrypted envelope again" /> : null}
  </>;
}

function DecryptPanel({ service, operate, relationships }: { service: Symbiosis; operate: ReturnType<typeof useWorkspace>["operate"]; relationships: RelationshipSummary[] }) {
  const [imported, setImported] = useState("");
  const [plaintext, setPlaintext] = useState("");
  const [opened, setOpened] = useState("");
  const [phase, setPhase] = useState<PacketPhase>("awaiting");
  let relationship: string | undefined;
  try {
    const envelope = parseEnvelope(opened || imported);
    if (envelope.kind === "message") relationship = relationships.find((item) => item.id === envelope.session)?.visual;
  } catch { /* Invalid input has no matching visual relationship. */ }

  function submit(event: FormEvent) {
    event.preventDefault();
    setPlaintext("");
    setOpened("");
    setPhase("authenticating");
    void operate(() => service.decrypt(imported), "MESSAGE AUTHENTICATED", (text) => {
      setPlaintext(text); setOpened(imported); setImported(""); setPhase("opened");
    }).then((success) => { if (!success) setPhase("rejected"); });
  }
  return <>
    <Import value={imported} setValue={(value) => {
      setImported(value); setPlaintext(""); setOpened(""); setPhase("awaiting");
    }} />
    <form onSubmit={submit}><button disabled={!imported.trim()}>Authenticate and decrypt</button></form>
    {(opened || imported) && <TransmissionMark wire={opened || imported} phase={phase} relationship={relationship}/>}
    {plaintext && <div className={styles.output}><h3>Authenticated message</h3>
      <pre>{plaintext}</pre><button onClick={() => { setPlaintext(""); setOpened(""); }}>Clear plaintext</button>
    </div>}
  </>;
}

function QrCreator({ view }: { view?: Dashboard | null }) {
  const [category, setCategory] = useState("ordinary");
  const [input, setInput] = useState("");
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  return <>
    <label>QR category<select value={category} onChange={(event) => { setCategory(event.target.value); setValue(""); setInput(""); setNotice(""); }}>
      <option value="ordinary">Ordinary QR</option>
      <option value="identity" disabled={!view}>Public identity QR</option>
      <option value="verification" disabled={!view}>Public verification QR</option>
      <option value="handshake">Handshake QR</option>
      <option value="message">Encrypted message QR</option>
    </select></label>
    {category === "ordinary" && <p>Anyone can read ordinary QR contents. Use Encrypt first for private test messages.</p>}
    {category !== "identity" && category !== "verification" && <label>{category === "ordinary" ? "Text or website" : "Paste the existing envelope"}
      <textarea value={input} maxLength={12_000} rows={3} spellCheck={false} onChange={(event) => setInput(event.target.value)} />
    </label>}
    <button onClick={() => {
      setNotice("");
      setValue("");
      try {
        if (category === "identity" && view) return setValue(view.publicEnvelope);
        if (category === "verification" && view) return setValue(encodeEnvelope({ kind: "verification", fingerprint: view.fingerprint }));
        if (!input.trim()) throw new Error();
        if (category === "ordinary") {
          if (utf8.encode(input).length > MAX_QR_BYTES) {
            setNotice("Ordinary QR codes support up to 1,750 UTF-8 bytes.");
            return;
          }
          return setValue(input);
        }
        const { kind } = parseEnvelope(input);
        if (category === "message" ? kind !== "message" : !["invite", "response", "confirm", "receipt"].includes(kind)) throw new Error();
        setValue(input.trim());
      } catch {
        setNotice("Enter content that matches the selected category.");
      }
    }}>Prepare QR</button>
    {notice && <p role="status">{notice}</p>}
    {value && <Output value={value} ordinary={category === "ordinary"} />}
  </>;
}

function KeyVault({ service, view, operate }: {
  service?: Symbiosis; view?: Dashboard | null; operate: ReturnType<typeof useWorkspace>["operate"];
}) {
  const [replacement, setReplacement] = useState("");
  return <>
    <dl>
      <dt>Public identity key</dt><dd>Share it using My Identity.</dd>
      <dt>Private signing key</dt><dd>Browser-managed and non-exportable.</dd>
      <dt>Session state</dt><dd>Encrypted in this browser’s IndexedDB. This includes limited retained skipped keys.</dd>
      <dt>Plaintext retention</dt><dd>Temporary display only. Clear it when finished or leave Decrypt.</dd>
      <dt>Recovery</dt><dd>Browser data removal or device loss requires a new identity and fresh handshakes.</dd>
    </dl>
    {service && view && <details className={styles.warning}>
      <summary>Replace this identity and destroy local sessions</summary>
      <p>The old identity and usable sessions on this device will be removed. Contacts must verify the new identity.</p>
      <label>Type REPLACE to confirm<input value={replacement} onChange={(event) => setReplacement(event.target.value)} autoComplete="off" /></label>
      <button disabled={replacement !== "REPLACE"} onClick={() => operate(() => service.createIdentity(view.identity.alias, true), "Identity replaced. Start fresh handshakes.", () => setReplacement(""))}>Replace identity</button>
    </details>}
  </>;
}

function ProtocolInformation() {
  return <>
    <p>Symbiosis envelope v1 · experimental Olm sessions with P-256 signed handshakes.</p>
    <dl>
      <dt>Identity verification</dt><dd>Compare the entire code over a channel you already trust. Camera scanning can work remotely.</dd>
      <dt>Message keys</dt><dd>Olm derives a fresh key for each message. Fresh DH material arrives at applicable ratchet steps during two-way exchange.</dd>
      <dt>Visual stage</dt><dd>MOSS60 geometry uses public or ciphertext-derived data. Art advances with local activity. It does not indicate a cryptographic ratchet step.</dd>
      <dt>Device trust</dt><dd>Your browser, device and site delivery control live keys and plaintext. A restored browser snapshot can also restore old state.</dd>
      <dt>Transport metadata</dt><dd>Anyone handling the envelope may see its size, timing and public routing fields. Share with a transport you trust.</dd>
    </dl>
  </>;
}

export default function Workspace() {
  const [module, setModule] = useState<Module>("My Identity");
  const [reduced, setReduced] = useState(false);
  const chamber = chambers.find(({tools}) => (tools as readonly string[]).includes(module));
  const { service, view, notice, busy, operate } = useWorkspace();
  const operationOnly = <p>Set up your local identity in My Identity to use this section.</p>;
  let content: ReactNode;
  switch (module) {
    case "My Identity": content = <Identity service={service} view={view} operate={operate} reduced={reduced} />; break;
    case "The Handshake": content = service && view ? <HandshakePanel service={service} view={view} operate={operate} reduced={reduced}/> : operationOnly; break;
    case "Relationship Garden": content = service && view ? <Garden service={service} view={view} operate={operate} onHandshake={(id) => {
      setModule("The Handshake");
      if (id) void operate(() => service.beginHandshake(id), "Reverification invitation ready. Share it with the same device.");
    }} /> : operationOnly; break;
    case "Encrypt": content = service && view ? <EncryptPanel service={service} relationships={view.relationships} operate={operate} /> : operationOnly; break;
    case "Decrypt": content = service && view ? <DecryptPanel service={service} operate={operate} relationships={view.relationships}/> : operationOnly; break;
    case "QR Creator": content = <QrCreator view={view} />; break;
    case "QR Reader": content = <QrReader />; break;
    case "Mathematics Observatory": content = <Observatory key={view?.fingerprint ?? "sample"} fingerprint={view?.fingerprint}/>; break;
    case "Key Vault": content = <KeyVault service={service} view={view} operate={operate} />; break;
    case "Protocol Information": content = <ProtocolInformation />; break;
    case "Security Laboratory": content = <SecurityLaboratory />; break;
  }
  return <>
    <aside className={styles.warning}><ShieldCheck aria-hidden="true" /><p><strong>Experimental preview.</strong> Use test data only. Independent security review is pending.</p></aside>
    <label className={styles.sensory}><input type="checkbox" checked={reduced} onChange={(event) => setReduced(event.target.checked)}/> Reduced sensory mode</label>
    <ChamberMap selected={module} onSelect={setModule} fingerprint={view?.fingerprint ?? ""}/>
    <div className={styles.chamber} data-reduced={reduced}>
      {module === "Security Laboratory" ? content : <section className={styles.panel} aria-labelledby="module-title">
        <p className={styles.eyebrow}>{chamber?.name}</p>
        <h2 id="module-title">{module}</h2>
        <fieldset disabled={busy} className={styles.fieldset}>{content}</fieldset>
      </section>}
    </div>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
  </>;
}
