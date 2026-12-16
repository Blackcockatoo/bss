import { reject, utf8 } from "./envelope";

export type VaultKeys = { encryption: CryptoKey; signing: CryptoKey };
type Sealed<T> = { keys: VaultKeys; state: T; version: string } | null;
type Record = { keys: VaultKeys; iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer; version: string };

export interface Vault<T> {
  read(): Promise<Sealed<T>>;
  commit(expected: string | null, keys: VaultKeys, state: T): Promise<void>;
}

const recordKey = "state";
const aad = (version: string) => utf8.encode(`BSS Symbiosis v1 vault ${version}`);
const finished = (tx: IDBTransaction) => new Promise<void>((resolve, rejectWrite) => {
  tx.oncomplete = () => resolve();
  tx.onabort = () => rejectWrite(tx.error ?? new Error("Local storage transaction cancelled"));
});

export function indexedVault<T>(name = "bss-symbiosis-v1"): Vault<T> {
  let connection: Promise<IDBDatabase> | undefined;
  function open() {
    connection ??= new Promise<IDBDatabase>((resolve, rejectOpen) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("vault");
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          connection = undefined;
        };
        resolve(database);
      };
      request.onerror = () => rejectOpen(request.error);
      request.onblocked = () => rejectOpen(new Error("Close the other Symbiosis tab and try again"));
    }).catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
    return connection;
  }
  return {
    async read() {
      const database = await open();
      const tx = database.transaction("vault", "readonly");
      const result = tx.objectStore("vault").get(recordKey);
      await finished(tx);
      const record = result.result as Record | undefined;
      if (!record) return null;
      const raw = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: record.iv, additionalData: aad(record.version) },
        record.keys.encryption, record.data,
      );
      return { keys: record.keys, state: JSON.parse(new TextDecoder().decode(raw)) as T, version: record.version };
    },
    async commit(expected, keys, state) {
      const database = await open();
      const version = crypto.randomUUID();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: aad(version) },
        keys.encryption, utf8.encode(JSON.stringify(state)),
      );
      const tx = database.transaction("vault", "readwrite", { durability: "strict" });
      const store = tx.objectStore("vault");
      const current = store.get(recordKey);
      let conflict = false;
      current.onsuccess = () => {
        if (((current.result as Record | undefined)?.version ?? null) !== expected) {
          conflict = true;
          tx.abort();
          return;
        }
        store.put({ keys, iv, data, version } satisfies Record, recordKey);
      };
      try {
        await finished(tx);
      } catch (error) {
        if (conflict) reject("LOCAL STATE CHANGED IN ANOTHER TAB. TRY AGAIN.");
        throw error;
      }
    },
  };
}

export function createVaultKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
