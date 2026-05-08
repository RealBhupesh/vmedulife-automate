const STATUS_MSG = "CONTENT_STATUS";
let isRunning = false;
let stopRequested = false;
let quickActionButton = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelay() {
  return 700 + Math.floor(Math.random() * 800);
}

async function publishStatus(status, detail) {
  try {
    await chrome.runtime.sendMessage({ type: STATUS_MSG, status, detail });
  } catch (error) {
    // Ignore when extension context reloads.
  }
  updateQuickActionState(status, detail);
}

function normalizeText(value) {
  return (value || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function isFeedbackPage(url) {
  try {
    const parsed = new URL(url);
    const hostOk = parsed.hostname.toLowerCase() === "portal.vmedulife.com";
    const path = parsed.pathname.toLowerCase();
    const pathOk =
      path.includes("/student/feedback") ||
      path.includes("/student/startfeedback.php") ||
      path.includes("/student/feedbackoldsystem.php");
    return hostOk && pathOk;
  } catch (error) {
    return false;
  }
}

function getLabelText(input) {
  const id = input.getAttribute("id");
  if (id) {
    const explicit = document.querySelector(`label[for="${id}"]`);
    if (explicit) return normalizeText(explicit.textContent);
  }
  const wrapped = input.closest("label");
  if (wrapped) return normalizeText(wrapped.textContent);
  const nearby = input.parentElement?.textContent || "";
  return normalizeText(nearby);
}

function getPriority(label) {
  if (!label) return 999;
  const rules = [
    { words: ["excellent"], score: 0 },
    { words: ["very good", "verygood"], score: 1 },
    { words: ["good"], score: 2 },
    { words: ["average", "fair"], score: 3 },
    { words: ["poor", "bad"], score: 4 }
  ];
  for (const rule of rules) {
    if (rule.words.some((w) => label.includes(w))) {
      return rule.score;
    }
  }
  return 200;
}

function visible(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findQuestionInputs() {
  const all = Array.from(document.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
  return all.filter((input) => !input.disabled && visible(input));
}

function groupByName(inputs) {
  const map = new Map();
  for (const input of inputs) {
    const key = input.name || `single_${Math.random().toString(36).slice(2)}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(input);
  }
  return map;
}

function chooseBestOption(options) {
  const scored = options.map((opt, index) => {
    const label = getLabelText(opt);
    return { opt, index, priority: getPriority(label), label };
  });
  scored.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.index - b.index;
  });
  return scored[0]?.opt || null;
}

async function answerCurrentPage(dryRun) {
  const inputs = findQuestionInputs();
  if (!inputs.length) return { answeredGroups: 0 };

  const groups = groupByName(inputs);
  let answeredGroups = 0;
  for (const [, options] of groups.entries()) {
    const target = chooseBestOption(options);
    if (!target) continue;
    if (!target.checked) {
      if (!dryRun) {
        target.click();
      }
      answeredGroups += 1;
      await sleep(50);
    }
  }

  return { answeredGroups };
}

function findButtonByText(words) {
  const candidates = Array.from(document.querySelectorAll("button, input[type='button'], input[type='submit'], a"));
  return candidates.find((el) => {
    const text = normalizeText(el.textContent || el.value || "");
    return words.some((w) => text.includes(w)) && visible(el);
  });
}

function findStartFeedbackButton() {
  return findButtonByText(["start feedback", "start", "attempt"]);
}

function findNextButton() {
  return findButtonByText(["next", "save and next", "continue"]);
}

function findSubmitButton() {
  return findButtonByText(["submit", "finish", "save and submit", "complete"]);
}

async function clickElement(el, dryRun) {
  if (!el) return false;
  if (!dryRun) el.click();
  return true;
}

async function waitForPageChange(previousUrl, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (location.href !== previousUrl) return true;
    await sleep(250);
  }
  return false;
}

async function runAutomation(dryRun) {
  if (isRunning) return;
  if (!isFeedbackPage(location.href)) {
    await publishStatus("idle", "Not on supported feedback page.");
    return;
  }

  isRunning = true;
  stopRequested = false;
  let totalAnswered = 0;

  await publishStatus("running", dryRun ? "Dry run started." : "Running automation.");

  for (let step = 0; step < 80; step += 1) {
    if (stopRequested) {
      await publishStatus("stopped", "Stopped by user.");
      isRunning = false;
      return;
    }

    const startButton = findStartFeedbackButton();
    if (startButton) {
      await publishStatus("running", "Opening feedback form...");
      const before = location.href;
      await clickElement(startButton, dryRun);
      await sleep(randomDelay());
      if (!dryRun) await waitForPageChange(before);
      continue;
    }

    const result = await answerCurrentPage(dryRun);
    totalAnswered += result.answeredGroups;

    const submitButton = findSubmitButton();
    if (submitButton) {
      await publishStatus("running", `Submitting final feedback (${totalAnswered} answers).`);
      await clickElement(submitButton, dryRun);
      isRunning = false;
      await publishStatus("submitted", dryRun ? "Dry run reached submit step." : "Feedback submitted.");
      return;
    }

    const nextButton = findNextButton();
    if (nextButton) {
      await publishStatus("running", `Answered ${totalAnswered} and moving next...`);
      const before = location.href;
      await clickElement(nextButton, dryRun);
      await sleep(randomDelay());
      if (!dryRun) await waitForPageChange(before);
      continue;
    }

    await publishStatus("idle", `No actionable controls found. Answered ${totalAnswered}.`);
    isRunning = false;
    return;
  }

  isRunning = false;
  await publishStatus("idle", "Stopped after max steps for safety.");
}

function getQuickButtonLabel(status, detail) {
  if (status === "running") return "Running...";
  if (status === "submitted") return "Submitted";
  if (status === "stopped") return "Stopped";
  if (detail && detail.toLowerCase().includes("not on supported")) return "Not Supported";
  return "Fill + Submit";
}

function updateQuickActionState(status, detail = "") {
  if (!quickActionButton) return;
  const label = getQuickButtonLabel(status, detail);
  quickActionButton.textContent = label;
  quickActionButton.disabled = status === "running";
  quickActionButton.style.opacity = status === "running" ? "0.7" : "1";
}

function injectQuickActionButton() {
  if (!isFeedbackPage(location.href)) return;
  if (document.getElementById("auto-feedback-quick-btn")) return;

  const style = document.createElement("style");
  style.id = "auto-feedback-quick-style";
  style.textContent = `
    #auto-feedback-quick-btn {
      position: fixed;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      z-index: 2147483647;
      border: 0;
      border-radius: 999px;
      padding: 10px 16px;
      background: #0b6bcb;
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
    }
    #auto-feedback-quick-btn:hover {
      background: #0959a8;
    }
  `;
  document.documentElement.appendChild(style);

  quickActionButton = document.createElement("button");
  quickActionButton.id = "auto-feedback-quick-btn";
  quickActionButton.type = "button";
  quickActionButton.textContent = "Fill + Submit";
  quickActionButton.title = "Auto fill highest grade and submit feedback";
  quickActionButton.addEventListener("click", async () => {
    if (isRunning) return;
    stopRequested = false;
    await runAutomation(false);
  });

  document.body.appendChild(quickActionButton);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "AUTO_FEEDBACK_START") {
    runAutomation(Boolean(message.dryRun));
    sendResponse({ ok: true });
    return true;
  }
  if (message?.type === "AUTO_FEEDBACK_STOP") {
    stopRequested = true;
    sendResponse({ ok: true });
    return true;
  }
  return false;
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", injectQuickActionButton);
} else {
  injectQuickActionButton();
}
