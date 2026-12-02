import { act, render } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPetRecord } from "@/lib/registry/registration";
import { useStore } from "@/lib/store";
import { getExpression } from "@/lib/expressions/studio";
import type { PetForm } from "@/lib/petForms";
import { AliveProvider, useAlive } from "./AliveContext";
import { CARE_CUES, careCue, directorVoicesCare } from "./careCues";

const seen: { director: ReturnType<typeof useAlive> } = { director: null };
function Probe() {
  const director = useAlive();
  useEffect(() => { seen.director = director; });
  return null;
}

async function mount(form: PetForm) {
  const hmacKey = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const record = await buildPetRecord({ hmacKey, random: () => .37 });
  render(<AliveProvider record={record} form={form} editing={false} controls={null}><Probe /></AliveProvider>);
  const director = seen.director!;
  return { director, play: vi.spyOn(director, "play") };
}

function care(action: "feed" | "clean" | "play" | "sleep") {
  act(() => useStore.setState(state => ({ lastAction: action, lastActionAt: Math.max(Date.now(), state.lastActionAt + 1) })));
}

afterEach(() => {
  seen.director = null;
  vi.restoreAllMocks();
});

describe("care action reactions on the living stage", () => {
  it("maps every care action to a real expression", () => {
    for (const cue of Object.values(CARE_CUES)) expect(getExpression(cue.expression)).toBeTruthy();
    expect(careCue("feed")?.expression).toBe("thanks");
    expect(careCue("unknown")).toBeNull();
    expect(careCue(null)).toBeNull();
  });

  it("lets the director voice Auralia's care reply, including repeats of the same action", async () => {
    const { play } = await mount("auralia");
    care("feed");
    care("feed");
    care("play");
    expect(play.mock.calls.map(([id, options]) => [id, options.source, options.record])).toEqual([
      ["thanks", "directed", false],
      ["thanks", "directed", false],
      ["zoomies", "directed", false],
    ]);
  });

  it("leaves Evolved and Geometry to their native care choreography", async () => {
    expect(directorVoicesCare("evolved")).toBe(false);
    expect(directorVoicesCare("geometry")).toBe(false);
    const { play, director } = await mount("geometry");
    care("clean");
    expect(play).not.toHaveBeenCalled();
    // The quiet window still applies to the native renderers.
    expect(director.isBlocked()).toBe(true);
  });
});
