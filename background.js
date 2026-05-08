const STORAGE_KEYS = {
  AUTO_RUN: "autoRunEnabled",
  DRY_RUN: "dryRunEnabled",
  STATUS: "automationStatus"
};

const FEEDBACK_PATH_HINTS = ["/student/feedback", "/student/startfeedback.php", "/student/feedbackoldsystem.php"];

function isFeedbackUrl(url) {
  if (!url) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch (error) {
    return false;
  }
  const hostOk = parsed.hostname.toLowerCase() === "portal.vmedulife.com";
  const path = parsed.pathname.toLowerCase();
  const pathOk = FEEDBACK_PATH_HINTS.some((hint) => path.includes(hint));
  return hostOk && pathOk;
}

async function getSettings() {
  const values = await chrome.storage.sync.get({
    [STORAGE_KEYS.AUTO_RUN]: false,
    [STORAGE_KEYS.DRY_RUN]: false
  });
  return {
    autoRun: Boolean(values[STORAGE_KEYS.AUTO_RUN]),
    dryRun: Boolean(values[STORAGE_KEYS.DRY_RUN])
  };
}

async function setStatus(status, detail = "") {
  await chrome.storage.sync.set({
    [STORAGE_KEYS.STATUS]: {
      status,
      detail,
      updatedAt: Date.now()
    }
  });
}

async function sendStartToTab(tabId, dryRun) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "AUTO_FEEDBACK_START", dryRun });
  } catch (error) {
    await setStatus("idle", "Unable to reach page script. Reload tab once.");
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.sync.set({
    [STORAGE_KEYS.AUTO_RUN]: false,
    [STORAGE_KEYS.DRY_RUN]: false,
    [STORAGE_KEYS.STATUS]: {
      status: "idle",
      detail: "Ready",
      updatedAt: Date.now()
    }
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message?.type === "POPUP_START") {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const settings = await getSettings();
      if (!tab?.id || !isFeedbackUrl(tab.url)) {
        await setStatus("idle", "Open a matching MVNU feedback page first.");
        sendResponse({ ok: false });
        return;
      }
      await setStatus("running", settings.dryRun ? "Dry run started." : "Automation started.");
      await sendStartToTab(tab.id, settings.dryRun);
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "POPUP_STOP") {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: "AUTO_FEEDBACK_STOP" }).catch(() => {});
      }
      await setStatus("stopped", "Stopped by user.");
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === "CONTENT_STATUS") {
      await setStatus(message.status || "idle", message.detail || "");
      sendResponse({ ok: true });
      return;
    }
  })();

  return true;
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete") return;
  if (!isFeedbackUrl(tab?.url)) return;
  const settings = await getSettings();
  if (!settings.autoRun) return;

  await setStatus("running", settings.dryRun ? "Auto-run dry mode active." : "Auto-run active.");
  await sendStartToTab(tabId, settings.dryRun);
});
