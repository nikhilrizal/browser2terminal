(() => {
  const PROCESSED = new WeakSet();
  const wrapperGroups = new Map();
  const wrapperBars = new Map();

  const WRAPPER_SELECTORS = [
    '[data-message-author-role="assistant"]',
    '[data-testid="conversation-turn"]',
    '[class*="model-response"]',
    '[class*="message-content"]',
    '[class*="markdown"]',
    'article',
  ];

  const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;

  function findWrapper(el) {
    let node = el;
    for (let i = 0; i < 8 && node; i++) {
      for (const sel of WRAPPER_SELECTORS) {
        if (node.matches && node.matches(sel)) return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  function runCmd(cmd) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'run', cmd }, (resp) => resolve(resp));
    });
  }

  function getCmdText(preEl) {
    const codeEl = preEl.querySelector('code') || preEl;
    return codeEl.innerText;
  }

  function showResult(preEl, resp) {
    let out = preEl.parentElement.querySelector(`.b2t-output[data-for="${preEl.dataset.b2tId}"]`);
    if (!out) {
      out = document.createElement('div');
      out.className = 'b2t-output';
      out.dataset.for = preEl.dataset.b2tId;
      out.style.cssText = `
        margin-top: 6px; border-radius: 8px; overflow: hidden;
        font-family: ${FONT};
      `;
      preEl.insertAdjacentElement('afterend', out);
    }

    const ok = resp && resp.ok;
    const accent = !resp ? '#f59e0b' : ok ? '#22c55e' : '#ef4444';
    const label = !resp ? '⚠ no response' : ok ? '✓ done' : '✗ ddd';
    const body = !resp
      ? 'Is the local server running? (node server.js)'
      : (resp.stdout || '') + (resp.stderr || '') + (resp.error ? `\n[error] ${resp.error}` : '') || '(no output)';

    out.innerHTML = '';

    const header = document.createElement('div');
    header.style.cssText = `
      display: flex; justify-content: space-between; align-items: center;
      padding: 4px 10px; font-size: 11px; font-weight: 600;
      background: ${accent}22; color: ${accent};
    `;
    const labelSpan = document.createElement('span');
    labelSpan.textContent = label;
    const closeBtn = document.createElement('span');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = 'cursor:pointer; opacity:0.7; padding:0 4px;';
    closeBtn.onclick = () => out.remove();
    header.appendChild(labelSpan);
    header.appendChild(closeBtn);

    const pre = document.createElement('pre');
    pre.style.cssText = `
      margin: 0; padding: 8px 10px; font-size: 12px; line-height: 1.4;
      white-space: pre-wrap; max-height: 220px; overflow: auto;
      background: ${accent}0d; color:rgb(0, 0, 0);
      border-top: 1px solid ${accent}33;
      font-family: 'SF Mono', Monaco, Consolas, monospace;
    `;
    pre.textContent = body;

    out.appendChild(header);
    out.appendChild(pre);
  }

  function pillButton(text, gradient) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText = `
      display: inline-flex; align-items: center; gap: 4px;
      background: ${gradient}; color: #fff; border: none; border-radius: 999px;
      padding: 3px 11px; font-size: 11px; font-weight: 600; font-family: ${FONT};
      cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.35);
      transition: transform 0.12s ease, opacity 0.12s ease; opacity: 0.92;
    `;
    btn.onmouseenter = () => { btn.style.opacity = '1'; btn.style.transform = 'scale(1.05)'; };
    btn.onmouseleave = () => { btn.style.opacity = '0.92'; btn.style.transform = 'scale(1)'; };
    return btn;
  }

  function makeRunButton(preEl) {
    const btn = pillButton('▶ Run', 'linear-gradient(135deg, #2563eb, #1d4ed8)');
    btn.style.position = 'absolute';
    btn.style.top = '6px';
    btn.style.right = '6px';
    btn.style.zIndex = '9999';

    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const original = btn.textContent;
      btn.textContent = '⏳ running';
      btn.disabled = true;
      const resp = await runCmd(getCmdText(preEl));
      showResult(preEl, resp);
      btn.textContent = original;
      btn.disabled = false;
    });
    return btn;
  }

  function makeRunAllBar(preEls) {
    const bar = document.createElement('div');
    bar.style.cssText = 'margin-bottom: 6px; display:flex; align-items:center; gap:10px;';

    const btn = pillButton(`▶▶ Run all ${preEls.length} steps`, 'linear-gradient(135deg, #8957e5, #6d28d9)');
    const status = document.createElement('span');
    status.style.cssText = `font-size:11px; color:#9ca3af; font-family:${FONT};`;

    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      btn.disabled = true;
      for (let i = 0; i < preEls.length; i++) {
        status.textContent = `step ${i + 1}/${preEls.length} running…`;
        const resp = await runCmd(getCmdText(preEls[i]));
        showResult(preEls[i], resp);
        if (!resp || !resp.ok) {
          status.textContent = `✗ stopped at step ${i + 1}/${preEls.length}`;
          btn.disabled = false;
          return;
        }
      }
      status.textContent = `✓ all ${preEls.length} steps done`;
      btn.disabled = false;
    });

    bar.appendChild(btn);
    bar.appendChild(status);
    preEls[0].insertAdjacentElement('beforebegin', bar);
    return bar;
  }

  function updateGroupButton(wrapper) {
    const preEls = wrapperGroups.get(wrapper);
    if (!preEls || preEls.length < 2) return;
    const old = wrapperBars.get(wrapper);
    if (old) old.remove();
    wrapperBars.set(wrapper, makeRunAllBar(preEls));
  }

  let counter = 0;

  function scan() {
    document.querySelectorAll('pre').forEach((preEl) => {
      if (PROCESSED.has(preEl)) return;
      if (preEl.closest('.b2t-output')) return; // never treat our own output as a runnable block
      PROCESSED.add(preEl);
      preEl.dataset.b2tId = String(counter++);

      if (getComputedStyle(preEl).position === 'static') {
        preEl.style.position = 'relative';
      }
      preEl.appendChild(makeRunButton(preEl));

      const wrapper = findWrapper(preEl);
      if (wrapper) {
        if (!wrapperGroups.has(wrapper)) wrapperGroups.set(wrapper, []);
        wrapperGroups.get(wrapper).push(preEl);
        updateGroupButton(wrapper);
      }
    });
  }

  scan();
  new MutationObserver(() => scan()).observe(document.body, { childList: true, subtree: true });
})();
