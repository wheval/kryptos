/** Service worker — settings bridge only (no LLM keys). */

// Let content scripts read and write the in-memory session store, which holds
// the placeholder → real value map for each conversation.
function openSessionStore() {
  chrome.storage.session
    ?.setAccessLevel?.({ accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS" })
    .catch(() => {});
}
openSessionStore();
chrome.runtime.onStartup.addListener(openSessionStore);

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["kryptosConfig"], (res) => {
    if (!res.kryptosConfig) {
      chrome.storage.sync.set({
        kryptosConfig: {
          enabled: true,
          categories: [
            "api_key",
            "jwt",
            "env",
            "connection_string",
            "email",
            "phone",
            "ssn",
            "credit_card",
            "bank_account",
            "ip",
            "private_key",
          ],
          restore: true,
          wordList: [],
        },
      });
    }
  });
});
