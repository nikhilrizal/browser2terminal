# browser2term — Run ChatGPT, Gemini & Claude.ai Code Blocks Directly in Your Terminal

A free Chrome extension that adds a one-click **"▶ Run"** button to code blocks in ChatGPT, Gemini, and Claude.ai — so AI-suggested terminal commands execute on your machine instantly, without copy-pasting into a separate window. No API key, no per-token billing, works on the free tier of any of those sites.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
## Demo

![Loading the extension](loading-extension.png)




## The problem this solves

Most people debug with AI by copy-pasting: ask a question, get a command, alt-tab to a terminal, paste, run, alt-tab back, repeat. browser2term closes that loop with a button — read the command, click Run, see the output inline, right where the conversation already is.

## How it's different from Open Interpreter / Claude Code

| | browser2term | Open Interpreter | Claude Code |
|---|---|---|---|
| Works with free ChatGPT/Gemini web UI | ✅ | ❌ (needs API key) | ❌ (Claude only) |
| Cost per command | $0 | per-token API billing | per-token API billing |
| Where you chat | Browser, as normal | Terminal | Terminal |
| Setup | Local Node server + extension | pip install | npm install |

If you're already paying for an API key and living in a terminal, Claude Code or Open Interpreter is more capable. If you're using the free web chat and just want to skip the copy-paste step, browser2term is the lighter option.

## How it works

```
Gemini/ChatGPT/Claude page
   └─ content.js  (injects ▶ Run button on every <pre><code> block)
        └─ chrome.runtime.sendMessage → background.js
              └─ fetch http://127.0.0.1:4000/run  (bypasses CORS via host_permissions)
                    └─ server.js → child_process.exec(cmd) → result back up the chain
```

## ⚠️ Read before running this on your machine

This tool executes whatever text is in a clicked code block, verbatim, in your real shell — there is no sandbox. It's meant for *you*, reviewing *your own* AI conversations, clicking Run only on commands you've actually read. Don't run the server with elevated privileges, don't expose it beyond `127.0.0.1`, and don't wire it up to auto-run. See [Security notes](#security-notes) below.

## Quick start

### 1. Run the server
```bash
cd server
npm install
node server.js
```
Leave it running. It only binds to `127.0.0.1` — not reachable from your network.

### 2. Load the Chrome extension
1. `chrome://extensions` → enable "Developer mode"
2. "Load unpacked" → select the `extension/` folder
3. Click the extension icon to confirm the server shows **Server connected**

### 3. Copy the .nik.prompt 
      always start with this .nik.prompt

### 4. Use it
Open chatgpt.com / gemini.google.com / claude.ai, ask for a command, click the blue "▶ Run" button that appears on the code block.

## Features
- ✅ Works on free ChatGPT, Gemini, and Claude.ai web chat — no API key required
- ✅ One-click run, output shown inline (color-coded success/failure)
- ✅ Multi-command replies get a "▶▶ Run all" button that executes steps in order and stops on first failure
- ✅ Localhost-only server, bound to `127.0.0.1`

## Security notes
- This executes **whatever text is in the code block**, verbatim, in your shell. Always read the command before clicking Run — a malicious page or a poisoned AI response could put something destructive in a code block.
- Server is `127.0.0.1`-only by design. Don't change that to `0.0.0.0` unless you put real auth + TLS in front of it.
- Don't run the server as root.
- No allowlist/blocklist on commands yet. PRs welcome for a command-filtering layer (e.g. blocking `rm -rf`, `sudo`, `curl | bash` patterns server-side).

## Roadmap / ideas
- Command allowlist/blocklist before `exec`
- Confirm-dialog option instead of always-run-on-click
- Multi-machine support over Tailscale (point `SERVER_URL` at a remote box)
- Firefox port

## Contributing
Issues and PRs welcome — especially fixes for site-specific selectors (`WRAPPER_SELECTORS` in `extension/content.js`) when ChatGPT/Gemini/Claude.ai update their page markup.

## License
MIT — see [LICENSE](LICENSE)
