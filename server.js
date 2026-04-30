const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── In-memory leaderboard (replace with DB for production) ──
let leaderboard = [];
const LEADERBOARD_FILE = path.join(__dirname, 'leaderboard.json');

// Load existing leaderboard from file if it exists
if (fs.existsSync(LEADERBOARD_FILE)) {
  try {
    leaderboard = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf8'));
  } catch (e) {
    leaderboard = [];
  }
}

function saveLeaderboard() {
  fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(leaderboard, null, 2));
}

// ── API Routes ──────────────────────────────────────────────

// GET /api/leaderboard — top 10 scores
app.get('/api/leaderboard', (req, res) => {
  const top10 = leaderboard
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  res.json(top10);
});

// POST /api/score — submit a new score
app.post('/api/score', (req, res) => {
  const { name, score } = req.body;

  if (!name || typeof score !== 'number' || score < 0) {
    return res.status(400).json({ error: 'Invalid name or score' });
  }

  const entry = {
    name: String(name).slice(0, 12).toUpperCase(),
    score: Math.floor(score),
    date: new Date().toISOString()
  };

  leaderboard.push(entry);
  leaderboard.sort((a, b) => b.score - a.score);
  if (leaderboard.length > 100) leaderboard = leaderboard.slice(0, 100);

  saveLeaderboard();

  const rank = leaderboard.findIndex(e => e.name === entry.name && e.score === entry.score) + 1;
  res.json({ success: true, rank, entry });
});

// GET /api/health — health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Catch-all: serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start Server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🐍 Snakey server running at http://localhost:${PORT}`);
});
