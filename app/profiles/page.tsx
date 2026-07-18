"use client";

import { useEffect, useState } from "react";
import { PRESET_PROFILES } from "@/lib/profiles/presets";
import type { CipherProfile, ConcealMode, DetectorKind } from "@/lib/profiles/types";
import {
  ACTIVE_PROFILE_KEY,
  PROFILE_STORAGE_KEY,
} from "@/lib/profiles/types";
import { hashProfile } from "@/lib/profiles/hash";

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<CipherProfile[]>(PRESET_PROFILES);
  const [active, setActive] = useState(profiles[0].id);
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) setProfiles(JSON.parse(raw));
      const a = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (a) setActive(a as CipherProfile["id"]);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    (async () => {
      const h: Record<string, string> = {};
      for (const p of profiles) h[p.id] = await hashProfile(p);
      setHashes(h);
    })();
  }, [profiles]);

  function persist(next: CipherProfile[]) {
    setProfiles(next);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  }

  function update(id: string, patch: Partial<CipherProfile>) {
    persist(profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  const current = profiles.find((p) => p.id === active) ?? profiles[0];

  function toggleDetector(d: DetectorKind) {
    const has = current.detectors.includes(d);
    const detectors = has
      ? current.detectors.filter((x) => x !== d)
      : [...current.detectors, d];
    update(current.id, { detectors });
  }

  return (
    <div>
      <h1>Cipher profiles</h1>
      <p className="muted">
        Define what privacy feels like for you — env files, customer data, custom words.
      </p>

      <div className="row" style={{ marginBottom: "1rem" }}>
        {profiles.map((p) => (
          <button
            key={p.id}
            type="button"
            className={p.id === active ? "primary" : undefined}
            onClick={() => {
              setActive(p.id);
              localStorage.setItem(ACTIVE_PROFILE_KEY, p.id);
            }}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="card">
        <h2>{current.name}</h2>
        <p className="muted">{current.description}</p>

        <label>Mode</label>
        <select
          value={current.mode}
          onChange={(e) => update(current.id, { mode: e.target.value as ConcealMode })}
        >
          <option value="review">Review before send</option>
          <option value="auto">Auto (still shows findings)</option>
          <option value="block">Block if high findings</option>
        </select>

        <h3>Detectors</h3>
        {(["env", "pii", "custom"] as DetectorKind[]).map((d) => (
          <label key={d} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
            <input
              type="checkbox"
              checked={current.detectors.includes(d)}
              onChange={() => toggleDetector(d)}
              style={{ width: "auto" }}
            />
            {d === "env" && "Env & secrets (.env, API keys, PEM, URIs)"}
            {d === "pii" && "Customer / PII (email, phone, IDs)"}
            {d === "custom" && "Custom word list"}
          </label>
        ))}

        <label style={{ marginTop: "1rem" }}>Custom words (comma-separated)</label>
        <input
          value={current.customWords.join(", ")}
          onChange={(e) =>
            update(current.id, {
              customWords: e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        />

        <p className="muted" style={{ marginTop: "1rem", fontSize: "0.8rem" }}>
          profileHash: {hashes[current.id]?.slice(0, 24) ?? "…"}…
        </p>
      </div>
    </div>
  );
}
