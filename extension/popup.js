const enabledEl = document.getElementById("enabled");
const siteEl = document.getElementById("site");
const redactBtn = document.getElementById("redact");
const dashBtn = document.getElementById("dashboard");

chrome.storage.sync.get(["kryptosConfig"], (res) => {
  const cfg = res.kryptosConfig || { enabled: true };
  enabledEl.checked = cfg.enabled !== false;
});

enabledEl.addEventListener("change", () => {
  chrome.storage.sync.get(["kryptosConfig"], (res) => {
    const cfg = { ...(res.kryptosConfig || {}), enabled: enabledEl.checked };
    chrome.storage.sync.set({ kryptosConfig: cfg });
  });
});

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

  redactBtn.addEventListener("click", () => {
    chrome.tabs.sendMessage(
      tab.id,
      { type: "KRYPTOS_REDACT_NOW" },
      (resp) => {
        if (chrome.runtime.lastError) {
          siteEl.textContent = "Reload the AI tab, then try again.";
          return;
        }
        siteEl.textContent = `Concealed ${resp?.matches ?? 0} field(s)`;
      },
    );
  });
});

dashBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/chat" });
});
