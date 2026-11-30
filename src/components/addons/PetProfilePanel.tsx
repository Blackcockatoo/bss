/**
 * PetProfilePanel - Combined panel showing coat of arms, crypto keys, and addon management
 */

"use client";

import { VisualCue } from "@/components/VisualCue";
import { Shield } from "lucide-react";
import React, { useState, useMemo } from "react";
import { CoatOfArmsRenderer } from "@/components/lineage/CoatOfArmsRenderer";
import { CryptoKeyDisplay } from "./CryptoKeyDisplay";
import { generateFounderCoatOfArms, getBlason } from "@/lib/lineage";
import { usePetHeraldry } from "../lineage/usePetHeraldry";
import { savePetHeraldry } from "@/lib/lineage/storage";
import "../living-genome/living-genome.css";
import { useIdentityProfileStore } from "@/lib/identity/profile";
import type { PetRecordV2 } from "@/lib/registry";

interface PetProfilePanelProps {
  petId?: string;
  petName?: string;
  onEditModeChange?: (enabled: boolean) => void;
  editMode?: boolean;
  record?: PetRecordV2 | null;
}

export const PetProfilePanel: React.FC<PetProfilePanelProps> = ({
  petId: legacyPetId = "auralia-default",
  petName: legacyPetName = "Auralia",
  onEditModeChange,
  editMode = false,
  record = null,
}) => {
  const [proposal, setProposal] = useState<{
    petId: string;
    coat: import("@/lib/lineage").CoatOfArms;
  } | null>(null);
  const [heraldryNotice, setHeraldryNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"coat" | "keys" | "addons">(
    "coat",
  );
  const profile = useIdentityProfileStore((state) => state.profile);
  const petId = record?.petId ?? legacyPetId;
  const petName = record?.name ?? legacyPetName;
  const pendingCoat = proposal?.petId === petId ? proposal.coat : null;

  const identityLabel = profile.username.trim() || "Unnamed Owner";
  const identityEmail =
    profile.email.trim() || "Add email on the Identity page";

  const { coat: coatOfArms, notice: loadNotice } = usePetHeraldry(
    petId,
    record?.lineage.generation ?? 0,
  );

  // Generate blazon description
  const blazon = useMemo(() => {
    if (!coatOfArms) return "";
    return getBlason(coatOfArms);
  }, [coatOfArms]);

  const regenerateCoatOfArms = () => {
    const candidate = generateFounderCoatOfArms(petId, Date.now());
    setProposal({
      petId,
      coat: {
        ...candidate,
        generation: record?.lineage.generation ?? coatOfArms?.generation ?? 0,
      },
    });
    setHeraldryNotice(null);
  };

  const saveNewCoat = () => {
    if (!pendingCoat) return;
    try {
      savePetHeraldry(petId, pendingCoat);
      setProposal(null);
      setHeraldryNotice(
        "New heraldry saved. Your genome and registered identity are unchanged.",
      );
    } catch {
      setHeraldryNotice(
        "The new shield could not be saved. Your previous heraldry has been kept.",
      );
    }
  };

  return (
    <div className="living-world lineage-profile bg-slate-950/95 border border-cyan-900/50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-950/60 to-slate-900/50 px-4 py-3 border-b border-slate-700">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Shield className="h-6 w-6 text-cyan-200" />
          {petName} Profile
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Lineage, Identity & Customization
        </p>
      </div>

      {record?.heptaProfile && (
        <div className="border-b border-cyan-900/50 bg-cyan-950/20 px-4 py-3">
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-cyan-300/70">
            Registered Character
          </p>
          <p className="mt-1 text-sm font-semibold capitalize text-white">
            {record.heptaProfile.temperament}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {record.heptaProfile.dominantAxis} /{" "}
            {record.heptaProfile.secondaryAxis}
            {" · "}generation {record.lineage.generation}
          </p>
        </div>
      )}

      {/* Owner Identity Summary */}
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-900/70">
        <p className="text-[0.65rem] uppercase tracking-[0.2em] text-slate-400">
          Owner Identity
        </p>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-700">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt="Owner avatar"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400"><VisualCue symbol="👤" /></span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-white truncate">{identityLabel}</p>
            <p className="text-xs text-slate-400 truncate">{identityEmail}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab("coat")}
          className={`flex-1 px-4 py-3 min-h-[44px] text-sm font-medium transition-colors ${
            activeTab === "coat"
              ? "bg-slate-800 text-white border-b-2 border-purple-500"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          Coat of Arms
        </button>
        <button
          onClick={() => setActiveTab("keys")}
          aria-pressed={activeTab === "keys"}
          className={`flex-1 px-4 py-3 min-h-[44px] text-sm font-medium transition-colors ${
            activeTab === "keys"
              ? "bg-slate-800 text-white border-b-2 border-green-500"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          Crypto Keys
        </button>
        <button
          onClick={() => setActiveTab("addons")}
          aria-pressed={activeTab === "addons"}
          className={`flex-1 px-4 py-3 min-h-[44px] text-sm font-medium transition-colors ${
            activeTab === "addons"
              ? "bg-slate-800 text-white border-b-2 border-blue-500"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          Addons
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Coat of Arms Tab */}
        {activeTab === "coat" && (
          <div className="space-y-4">
            {/* Coat of Arms Display */}
            <div className="heraldry-stage flex justify-center">
              <div className="relative">
                {coatOfArms ? (
                  <CoatOfArmsRenderer
                    coatOfArms={coatOfArms}
                    size={220}
                    label={`${petName} coat of arms`}
                    showMarkers={true}
                  />
                ) : (
                  <div className="w-44 h-52 bg-slate-800 rounded flex items-center justify-center text-slate-500">
                    Loading...
                  </div>
                )}
              </div>
            </div>

            {/* Blazon Description */}
            {blazon && (
              <div className="bg-slate-800/50 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-amber-400 mb-1">
                  Heraldic Blazon
                </h4>
                <p className="text-xs text-slate-300 italic">{blazon}</p>
              </div>
            )}

            {/* Coat Details */}
            {coatOfArms && (
              <div className="bg-slate-800/50 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-white mb-2">
                  Shield Details
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900/50 p-2 rounded">
                    <span className="text-slate-400">Division:</span>
                    <span className="text-white ml-1 capitalize">
                      {coatOfArms.division.replace("-", " ")}
                    </span>
                  </div>
                  <div className="bg-slate-900/50 p-2 rounded">
                    <span className="text-slate-400">Field:</span>
                    <span className="text-white ml-1 capitalize">
                      {coatOfArms.field}
                    </span>
                  </div>
                  <div className="bg-slate-900/50 p-2 rounded">
                    <span className="text-slate-400">Generation:</span>
                    <span className="text-white ml-1">
                      {coatOfArms.generation}
                    </span>
                  </div>
                  <div className="bg-slate-900/50 p-2 rounded">
                    <span className="text-slate-400">Charges:</span>
                    <span className="text-white ml-1">
                      {coatOfArms.charges.length}
                    </span>
                  </div>
                </div>

                {/* Charges List */}
                {coatOfArms.charges.length > 0 && (
                  <div className="mt-2">
                    <span className="text-slate-400 text-xs">Charges: </span>
                    <span className="text-amber-300 text-xs">
                      {coatOfArms.charges.map((c) => c.charge).join(", ")}
                    </span>
                  </div>
                )}
              </div>
            )}

            {(heraldryNotice || loadNotice) && (
              <p className="text-sm text-cyan-100" role="status">
                {heraldryNotice || loadNotice}
              </p>
            )}
            {pendingCoat && (
              <section
                className="rounded-2xl border border-cyan-800/60 bg-cyan-950/20 p-4"
                aria-label="New heraldry preview"
              >
                <p className="text-sm text-cyan-100 mb-3">
                  Preview a new shield. Your current design stays saved until
                  you choose Keep.
                </p>
                <div className="flex justify-center">
                  <CoatOfArmsRenderer
                    coatOfArms={pendingCoat}
                    size={150}
                    label="New shield preview"
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={saveNewCoat}
                    className="rounded-xl bg-cyan-700 px-3 text-sm text-white"
                  >
                    Keep new shield
                  </button>
                  <button
                    onClick={() => setProposal(null)}
                    className="rounded-xl border border-slate-600 px-3 text-sm text-slate-200"
                  >
                    Keep current shield
                  </button>
                </div>
              </section>
            )}
            {/* Regenerate Button */}
            <button
              onClick={regenerateCoatOfArms}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white text-sm py-2 px-4 rounded-lg transition-colors"
            >
              Preview new coat of arms
            </button>

            <p className="text-xs text-slate-500 text-center">
              Colours and symbols tell your companion’s story. Regenerating
              changes the decoration, while registered ancestry and DNA stay the
              same.
            </p>
          </div>
        )}

        {/* Crypto Keys Tab */}
        {activeTab === "keys" && <CryptoKeyDisplay showPrivate={true} />}

        {/* Addons Tab */}
        {activeTab === "addons" && (
          <div className="space-y-4">
            {/* Edit Mode Toggle */}
            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    Addon Edit Mode
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Enable to drag and reposition addons on your pet
                  </p>
                </div>
                <button
                  onClick={() => onEditModeChange?.(!editMode)}
                  className={`relative w-20 h-11 rounded-full transition-colors ${
                    editMode ? "bg-blue-600" : "bg-slate-600"
                  }`}
                  aria-label="Enable addon edit mode"
                  aria-pressed={editMode}
                >
                  <div
                    className={`absolute top-1 left-1 h-9 w-9 rounded-full bg-white transition-transform ${
                      editMode ? "translate-x-9" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Edit Mode Info */}
            {editMode && (
              <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-blue-300 mb-2">
                  Edit Mode Active
                </h4>
                <ul className="text-xs text-blue-200 space-y-1 list-disc list-inside">
                  <li>Hover over addons to see controls</li>
                  <li>Drag addons to reposition them</li>
                  <li>Click the lock icon to fix position</li>
                  <li>Click reset to return to default position</li>
                </ul>
              </div>
            )}

            {/* Quick Links */}
            <div className="space-y-2">
              <p className="text-sm text-slate-400">
                Manage your addons from the Inventory panel
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1"><VisualCue symbol="🎩" /></div>
                  <div className="text-xs text-slate-300">Headwear</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1"><VisualCue symbol="⚔️" /></div>
                  <div className="text-xs text-slate-300">Weapon</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1"><VisualCue symbol="✨" /></div>
                  <div className="text-xs text-slate-300">Aura</div>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-2xl mb-1"><VisualCue symbol="🐾" /></div>
                  <div className="text-xs text-slate-300">Companion</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PetProfilePanel;
