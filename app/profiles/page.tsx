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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    <div className="cg-page">
      <div className="cg-page-inner">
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
                  {active === c.id ? (
                    <Badge variant="success">active</Badge>
                  ) : null}
                </div>
                <p>{c.description}</p>
                <p className="mono" style={{ marginTop: "0.5rem" }}>
                  depth={c.depth} · {c.categories.length} categories ·{" "}
                  {c.wordList.length} words
                </p>
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                resetCiphers();
                setCiphers(loadCiphers());
                setActive("everyday");
              }}
            >
              Reset presets
            </Button>
          </div>

          {editing ? (
            <div className="card stack">
              <h2>Edit · {editing.name}</h2>

              <div className="ui-field">
                <Label htmlFor="cipher-name">Name</Label>
                <Input
                  id="cipher-name"
                  value={editing.name}
                  onChange={(e) => updateEditing({ name: e.target.value })}
                  placeholder="Cipher name"
                />
              </div>

              <div className="ui-field">
                <Label htmlFor="cipher-desc">Description</Label>
                <Input
                  id="cipher-desc"
                  value={editing.description}
                  onChange={(e) =>
                    updateEditing({ description: e.target.value })
                  }
                  placeholder="What this profile protects"
                />
              </div>

              <div className="ui-field">
                <Label htmlFor="cipher-depth">Depth</Label>
                <Select
                  value={editing.depth}
                  onValueChange={(v) => updateEditing({ depth: v as Depth })}
                >
                  <SelectTrigger id="cipher-depth" className="w-full">
                    <SelectValue placeholder="Select depth" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="surface">Surface</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="deep">Deep</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="ui-field">
                <Label>Categories</Label>
                <div className="ui-field-grid">
                  {ALL_CATEGORIES.map((cat) => {
                    const checked = editing.categories.includes(cat);
                    return (
                      <label key={cat} className="ui-check">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleCategory(cat)}
                        />
                        <span>{cat}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="ui-field">
                <Label htmlFor="word-list">Word list (comma-separated)</Label>
                <Input
                  id="word-list"
                  value={editing.wordList.join(", ")}
                  onChange={(e) =>
                    updateEditing({
                      wordList: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="AcmeCorp, ProjectNightshade"
                />
              </div>

              <div className="ui-field">
                <Label htmlFor="regex">Custom regex (one per line)</Label>
                <Textarea
                  id="regex"
                  value={editing.customPatterns.join("\n")}
                  onChange={(e) =>
                    updateEditing({
                      customPatterns: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder={"\\bCUS-\\d{4,}\\b"}
                />
              </div>

              <Button
                type="button"
                onClick={() => {
                  saveCiphers(loadCiphers());
                  setActiveCipherId(editing.id);
                  setActive(editing.id);
                }}
              >
                Save & set active
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
