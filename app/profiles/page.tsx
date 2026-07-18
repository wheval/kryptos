"use client";

import { useEffect, useState } from "react";
import type { CipherConfig, ConcealCategory, Depth } from "@/lib/conceal";
import {
  getActiveCipherId,
  loadCiphers,
  resetCiphers,
  saveCiphers,
  setActiveCipherId,
  upsertCipher,
} from "@/lib/profiles/ciphers";

const ALL_CATEGORIES: ConcealCategory[] = [
  "env",
  "api_key",
  "private_key",
  "jwt",
  "connection_string",
  "email",
  "phone",
  "ssn",
  "credit_card",
  "ip",
  "custom",
  "company",
];

export default function ProfilesPage() {
  const [ciphers, setCiphers] = useState<CipherConfig[]>([]);
  const [active, setActive] = useState("everyday");
  const [editId, setEditId] = useState("custom");

  useEffect(() => {
    setCiphers(loadCiphers());
    setActive(getActiveCipherId());
  }, []);

  const editing = ciphers.find((c) => c.id === editId) ?? ciphers[0];

  function updateEditing(patch: Partial<CipherConfig>) {
    if (!editing) return;
    const next = { ...editing, ...patch };
    upsertCipher(next);
    setCiphers(loadCiphers());
  }

  function toggleCategory(cat: ConcealCategory) {
    if (!editing) return;
    const has = editing.categories.includes(cat);
    const categories = has
      ? editing.categories.filter((c) => c !== cat)
      : [...editing.categories, cat];
    updateEditing({ categories });
  }

  return (
    <div className="gpt-page">
      <div className="gpt-page-inner">
      <h1>Ciphers</h1>
      <p className="sub">
        Privacy profiles for all-round AI use — everyday chat, work, sensitive
        topics, or fully custom rules.
      </p>

      <div className="grid-2">
        <div className="stack">
          {ciphers.map((c) => (
            <div
              key={c.id}
              className={`cipher-card${active === c.id ? " active" : ""}`}
              onClick={() => {
                setActive(c.id);
                setActiveCipherId(c.id);
                setEditId(c.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setActive(c.id);
                  setActiveCipherId(c.id);
                  setEditId(c.id);
                }
              }}
              role="button"
              tabIndex={0}
            >
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h4>{c.name}</h4>
                {active === c.id ? <span className="pill ok">active</span> : null}
              </div>
              <p>{c.description}</p>
              <p className="mono" style={{ marginTop: "0.5rem" }}>
                depth={c.depth} · {c.categories.length} categories ·{" "}
                {c.wordList.length} words
              </p>
            </div>
          ))}
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetCiphers();
              setCiphers(loadCiphers());
              setActive("developer");
            }}
          >
            Reset presets
          </button>
        </div>

        {editing ? (
          <div className="card stack">
            <h2>Edit · {editing.name}</h2>
            <label className="field">
              Name
              <input
                type="text"
                value={editing.name}
                onChange={(e) => updateEditing({ name: e.target.value })}
              />
            </label>
            <label className="field">
              Description
              <input
                type="text"
                value={editing.description}
                onChange={(e) => updateEditing({ description: e.target.value })}
              />
            </label>
            <label className="field">
              Depth
              <select
                value={editing.depth}
                onChange={(e) =>
                  updateEditing({ depth: e.target.value as Depth })
                }
              >
                <option value="surface">Surface</option>
                <option value="balanced">Balanced</option>
                <option value="deep">Deep</option>
              </select>
            </label>
            <div>
              <div className="muted" style={{ fontSize: "0.8rem", marginBottom: "0.4rem" }}>
                Categories
              </div>
              <div className="row">
                {ALL_CATEGORIES.map((cat) => (
                  <label
                    key={cat}
                    className="pill"
                    style={{ cursor: "pointer" }}
                  >
                    <input
                      type="checkbox"
                      checked={editing.categories.includes(cat)}
                      onChange={() => toggleCategory(cat)}
                    />{" "}
                    {cat}
                  </label>
                ))}
              </div>
            </div>
            <label className="field">
              Word list (comma-separated)
              <input
                type="text"
                value={editing.wordList.join(", ")}
                onChange={(e) =>
                  updateEditing({
                    wordList: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label className="field">
              Custom regex (one per line)
              <textarea
                value={editing.customPatterns.join("\n")}
                onChange={(e) =>
                  updateEditing({
                    customPatterns: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                saveCiphers(loadCiphers());
                setActiveCipherId(editing.id);
                setActive(editing.id);
              }}
            >
              Save & set active
            </button>
          </div>
        ) : null}
      </div>
      </div>
    </div>
  );
}
