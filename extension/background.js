/** Service worker — settings bridge only (no LLM keys). */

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
            "private_key",
          ],
          wordList: [],
        },
      });
    }
  });
});
