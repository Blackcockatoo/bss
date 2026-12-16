type Olm = typeof import("@kinsh/vodozemac-wasm");
let loaded: Promise<Olm> | undefined;

export function loadOlm(): Promise<Olm> {
  loaded ??= import("@kinsh/vodozemac-wasm").then(async (module) => {
    // The web entry point asynchronously instantiates its same-origin WASM.
    // The Node entry point instantiates from disk during import.
    if (typeof window !== "undefined") await module.default();
    return module;
  }).catch((error: unknown) => {
    loaded = undefined;
    throw error;
  });
  return loaded;
}
