const REPO_URL = 'https://github.com/nikhilrizal/browser2terminal';

const dotEl = document.getElementById('dot');
const statusText = document.getElementById('status-text');
const repoLink = document.getElementById('repo');

repoLink.href = REPO_URL;

function setStatus(connected, label) {
  dotEl.className = connected ? 'dot ok' : 'dot err';
  statusText.textContent = label;
  statusText.className = connected ? 'ok' : 'err';
}

function checkServer() {
  dotEl.className = 'dot';
  statusText.textContent = 'Checking server…';
  statusText.className = '';

  chrome.runtime.sendMessage({ type: 'ping' }, (resp) => {
    if (resp && resp.ok) {
      setStatus(true, 'Server connected');
    } else {
      setStatus(false, 'Server not running');
    }
  });
}

document.getElementById('refresh').addEventListener('click', checkServer);
checkServer();
