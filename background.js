chrome.runtime.onMessage.addListener(async (msg, sender, sendResponse) => {
  if (msg.action === "fetchMetadata") {
    try {
      const response = await fetch(msg.url);
      const html = await response.text();
      sendResponse({ html });
    } catch (error) {
      console.error("Error fetching metadata:", error);
      sendResponse({ error: error.toString() });
    }
    return true;
  }
});