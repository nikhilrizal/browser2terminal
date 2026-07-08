const SERVER_BASE = 'http://127.0.0.1:4000';
const PING_INTERVAL_MS = 30000;

async function pingServer() {
  try {
    const r = await fetch(`${SERVER_BASE}/ping`);
    const json = await r.json();
    return { ok: !!json.ok };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

function updateBadge(connected) {
  if (connected) {
    chrome.action.setBadgeBackgroundColor({ color: '#22c55e' });
    chrome.action.setBadgeText({ text: ' ' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

async function refreshConnectionStatus() {
  const result = await pingServer();
  updateBadge(result.ok);
  return result;
}

chrome.runtime.onInstalled.addListener(() => refreshConnectionStatus());
chrome.runtime.onStartup.addListener(() => refreshConnectionStatus());
refreshConnectionStatus();
setInterval(refreshConnectionStatus, PING_INTERVAL_MS);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'ping') {
    refreshConnectionStatus().then(sendResponse);
    return true;
  }

  if (msg.type !== 'run') return;

  fetch(`${SERVER_BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cmd: msg.cmd }),
  })
    .then((r) => r.json())
    .then((json) => sendResponse(json))
    .catch((err) => sendResponse({ ok: false, error: String(err) }));

  return true;
});
