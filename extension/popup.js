const enabledEl = document.getElementById("enabled");
const redactSecretsEl = document.getElementById("redactSecrets");
const redactPiiEl = document.getElementById("redactPii");
const restoreEl = document.getElementById("restore");
const siteEl = document.getElementById("site");
const saveVaultBtn = document.getElementById("saveVault");
const loadContextBtn = document.getElementById("loadContext");
const dashBtn = document.getElementById("dashboard");

const SECRETS = ["api_key", "jwt", "env", "connection_string", "private_key"];
const PII = ["email", "phone", "ssn", "credit_card", "bank_account", "ip"];

function updateStorage() {
  chrome.storage.sync.get(["kryptosConfig"], (res) => {
    let cats = [];
    if (redactSecretsEl.checked) cats.push(...SECRETS);
    if (redactPiiEl.checked) cats.push(...PII);

    const cfg = {
      ...(res.kryptosConfig || {}),
      enabled: enabledEl.checked,
      restore: restoreEl.checked,
      categories: cats,
    };
    chrome.storage.sync.set({ kryptosConfig: cfg });
  });
}

chrome.storage.sync.get(["kryptosConfig"], (res) => {
  const cfg = res.kryptosConfig || { enabled: true, categories: [...SECRETS, ...PII] };
  enabledEl.checked = cfg.enabled !== false;
  restoreEl.checked = cfg.restore !== false;
  
  const cats = cfg.categories || [];
  redactSecretsEl.checked = SECRETS.some(s => cats.includes(s));
  redactPiiEl.checked = PII.some(p => cats.includes(p));
});

enabledEl.addEventListener("change", updateStorage);
redactSecretsEl.addEventListener("change", updateStorage);
redactPiiEl.addEventListener("change", updateStorage);
restoreEl.addEventListener("change", updateStorage);

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  if (!tab?.id) return;
  const url = tab.url || "";
  siteEl.textContent = url.includes("chatgpt") || url.includes("openai")
    ? "Site: ChatGPT"
    : url.includes("claude")
      ? "Site: Claude"
      : url.includes("gemini")
        ? "Site: Gemini"
        : "Site: not supported (open ChatGPT / Claude / Gemini)";

  saveVaultBtn.addEventListener("click", () => {
    chrome.tabs.sendMessage(
      tab.id,
      { type: "KRYPTOS_SAVE_VAULT" },
      (resp) => {
        if (chrome.runtime.lastError) {
          siteEl.textContent = "Reload the AI tab, then try again.";
          return;
        }
        siteEl.textContent = `Saved to Midnight Vault!`;
      },
    );
  });

  loadContextBtn.addEventListener("click", () => {
    chrome.tabs.sendMessage(
      tab.id,
      { type: "KRYPTOS_LOAD_CONTEXT" },
      (resp) => {
        if (chrome.runtime.lastError) {
          siteEl.textContent = "Reload the AI tab, then try again.";
          return;
        }
        siteEl.textContent = `ZK Context Injected!`;
      },
    );
  });
});

dashBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/" });
});
