const STORAGE_KEYS = {
  AUTO_RUN: "autoRunEnabled",
  DRY_RUN: "dryRunEnabled",
  STATUS: "automationStatus"
};

const autoRunEl = document.getElementById("autoRun");
const dryRunEl = document.getElementById("dryRun");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const statusEl = document.getElementById("status");

function renderStatus(statusObj) {
  const status = statusObj?.status || "idle";
  const detail = statusObj?.detail ? ` - ${statusObj.detail}` : "";
  statusEl.textContent = `Status: ${status}${detail}`;
}

async function loadState() {
  const data = await chrome.storage.sync.get({
    [STORAGE_KEYS.AUTO_RUN]: false,
    [STORAGE_KEYS.DRY_RUN]: false,
    [STORAGE_KEYS.STATUS]: { status: "idle", detail: "Ready" }
  });

  autoRunEl.checked = Boolean(data[STORAGE_KEYS.AUTO_RUN]);
  dryRunEl.checked = Boolean(data[STORAGE_KEYS.DRY_RUN]);
  renderStatus(data[STORAGE_KEYS.STATUS]);
}

async function saveSwitches() {
  await chrome.storage.sync.set({
    [STORAGE_KEYS.AUTO_RUN]: autoRunEl.checked,
    [STORAGE_KEYS.DRY_RUN]: dryRunEl.checked
  });
}

autoRunEl.addEventListener("change", saveSwitches);
dryRunEl.addEventListener("change", saveSwitches);

startBtn.addEventListener("click", async () => {
  await saveSwitches();
  chrome.runtime.sendMessage({ type: "POPUP_START" }, () => {
    loadState();
  });
});

stopBtn.addEventListener("click", async () => {
  chrome.runtime.sendMessage({ type: "POPUP_STOP" }, () => {
    loadState();
  });
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return;
  if (changes[STORAGE_KEYS.STATUS]) {
    renderStatus(changes[STORAGE_KEYS.STATUS].newValue);
  }
});

loadState();
