const express = require('express');
const { exec } = require('child_process');

const app = express();
app.use(express.json());

const PORT = process.env.B2T_PORT || 4000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.post('/run', (req, res) => {
  const cmd = (req.body && req.body.cmd || '').trim();
  if (!cmd) {
    return res.status(400).json({ ok: false, error: 'empty command' });
  }

  console.log(`[run] ${cmd}`);

  exec(cmd, { timeout: 30000, shell: '/bin/bash', maxBuffer: 5 * 1024 * 1024 }, (err, stdout, stderr) => {
    res.json({
      ok: !err,
      stdout: stdout || '',
      stderr: stderr || '',
      error: err ? err.message : null,
    });
  });
});

app.get('/ping', (req, res) => res.json({ ok: true }));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`browser2term server listening on http://127.0.0.1:${PORT}`);
});
