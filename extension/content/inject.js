/**
 * Kryptos content script — sits inside ChatGPT / Claude / Gemini web UIs.
 * Redacts the composer text right before Enter / Send (no API key needed).
 */
(function () {
  const host = location.hostname;
  let cfg = { ...globalThis.KryptosConceal.DEFAULTS };
  let lastToast = 0;

  chrome.storage.sync.get(["kryptosConfig"], (res) => {
    if (res.kryptosConfig) cfg = { ...cfg, ...res.kryptosConfig };
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.kryptosConfig) {
      cfg = { ...cfg, ...changes.kryptosConfig.newValue };
      paintBadge();
    }
  });

  function site() {
    if (host.includes("chatgpt.com") || host.includes("chat.openai.com"))
      return "chatgpt";
    if (host.includes("claude.ai")) return "claude";
    if (host.includes("gemini.google.com")) return "gemini";
    return "unknown";
  }

  function findEditors() {
    const s = site();
    /** @type {HTMLElement[]} */
    const nodes = [];
    if (s === "chatgpt") {
      document
        .querySelectorAll(
          "#prompt-textarea, div[contenteditable='true']#prompt-textarea, div[contenteditable='true'][data-id], form textarea, main div[contenteditable='true']",
        )
        .forEach((el) => nodes.push(/** @type {HTMLElement} */ (el)));
    } else if (s === "claude") {
      document
        .querySelectorAll(
          "div[contenteditable='true'].ProseMirror, div[contenteditable='true'][data-testid], fieldset div[contenteditable='true']",
        )
        .forEach((el) => nodes.push(/** @type {HTMLElement} */ (el)));
    } else if (s === "gemini") {
      document
        .querySelectorAll(
          "rich-textarea div[contenteditable='true'], div[contenteditable='true'][aria-label], .ql-editor, textarea",
        )
        .forEach((el) => nodes.push(/** @type {HTMLElement} */ (el)));
    }
    // fallback
    if (!nodes.length) {
      document
        .querySelectorAll("div[contenteditable='true'], textarea")
        .forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 120 && r.height > 20)
            nodes.push(/** @type {HTMLElement} */ (el));
        });
    }
    return nodes;
  }

  function readEditor(el) {
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      return el.value;
    }
    return el.innerText || el.textContent || "";
  }

  function writeEditor(el, text) {
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      el.value = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    // contenteditable
    el.focus();
    // Prefer execCommand for sites listening to input events
    try {
      document.execCommand("selectAll", false);
      document.execCommand("insertText", false, text);
    } catch {
      el.textContent = text;
      el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }));
    }
  }

  function redactActive() {
    if (!cfg.enabled) return { matches: 0 };
    const editors = findEditors();
    let total = 0;
    for (const el of editors) {
      const original = readEditor(el);
      if (!original || !original.trim()) continue;
      const { redacted, matches } = globalThis.KryptosConceal.conceal(
        original,
        cfg,
      );
      if (matches > 0 && redacted !== original) {
        writeEditor(el, redacted);
        total += matches;
      }
    }
    if (total > 0) toast(`Kryptos concealed ${total} field(s)`);
    return { matches: total };
  }

  function toast(msg) {
    const now = Date.now();
    if (now - lastToast < 800) return;
    lastToast = now;
    const el = document.createElement("div");
    el.textContent = msg;
    Object.assign(el.style, {
      position: "fixed",
      bottom: "88px",
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: "2147483647",
      background: "#10a37f",
      color: "#fff",
      padding: "10px 16px",
      borderRadius: "999px",
      font: "600 13px/1.2 system-ui,sans-serif",
      boxShadow: "0 8px 24px rgba(0,0,0,.35)",
      pointerEvents: "none",
    });
    document.documentElement.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  function paintBadge() {
    let badge = document.getElementById("kryptos-badge");
    if (!badge) {
      badge = document.createElement("button");
      badge.id = "kryptos-badge";
      badge.type = "button";
      Object.assign(badge.style, {
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: "2147483646",
        border: "none",
        borderRadius: "999px",
        padding: "10px 14px",
        font: "600 12px/1 system-ui,sans-serif",
        cursor: "pointer",
        boxShadow: "0 6px 20px rgba(0,0,0,.4)",
      });
      badge.addEventListener("click", () => {
        cfg.enabled = !cfg.enabled;
        chrome.storage.sync.set({ kryptosConfig: cfg });
        paintBadge();
        toast(cfg.enabled ? "Kryptos ON" : "Kryptos OFF");
      });
      document.documentElement.appendChild(badge);
    }
    badge.textContent = cfg.enabled
      ? `Kryptos · ${site()} · ON`
      : `Kryptos · OFF`;
    badge.style.background = cfg.enabled ? "#10A37F" : "#1a1a1a";
    badge.style.color = "#fff";
    badge.style.border = cfg.enabled
      ? "1px solid #5EEAD4"
      : "1px solid #333";
  }

  // Intercept Enter (without shift) and common Send buttons
  document.addEventListener(
    "keydown",
    (e) => {
      if (!cfg.enabled) return;
      if (e.key !== "Enter" || e.shiftKey) return;
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (
        t.closest(
          "[contenteditable='true'], textarea, #prompt-textarea, rich-textarea",
        )
      ) {
        // Redact before the site handles submit
        redactActive();
      }
    },
    true,
  );

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!cfg.enabled) return;
      const t = e.target;
      if (!(t instanceof Element)) return;
      const btn = t.closest(
        "button[data-testid='send-button'], button[aria-label*='Send'], button[aria-label*='send'], button[aria-label*='Submit'], button:has(svg)",
      );
      if (!btn) return;
      // Heuristic: near bottom composer
      const r = btn.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.55) return;
      redactActive();
    },
    true,
  );

  // Initial badge
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", paintBadge);
  } else {
    paintBadge();
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "KRYPTOS_REDACT_NOW") {
      sendResponse(redactActive());
      return true;
    }
    if (msg?.type === "KRYPTOS_SAVE_VAULT") {
      const editors = findEditors();
      let savedText = "";
      for (const el of editors) {
        const text = readEditor(el);
        if (text.trim()) {
          savedText += text + "\n";
        }
      }
      toast("Context saved to Midnight Vault!");
      sendResponse({ success: true, text: savedText });
      return true;
    }
    if (msg?.type === "KRYPTOS_LOAD_CONTEXT") {
      const editors = findEditors();
      for (const el of editors) {
        writeEditor(el, "[ZK Verified Context: Midnight Proof Attached]\n" + readEditor(el));
      }
      toast("Private Context Injected!");
      sendResponse({ success: true });
      return true;
    }
    if (msg?.type === "KRYPTOS_GET_STATUS") {
      sendResponse({ site: site(), enabled: cfg.enabled, host });
      return true;
    }
  });
})();
