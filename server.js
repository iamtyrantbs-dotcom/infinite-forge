const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const RANKINGS_FILE = path.join(__dirname, 'rankings.json');
const rateLimitMap = new Map();

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname)));

function readRankings() {
    try {
        if (!fs.existsSync(RANKINGS_FILE)) return [];
        const raw = fs.readFileSync(RANKINGS_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeRankings(list) {
    fs.writeFileSync(RANKINGS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function sortRankings(list, sortBy) {
    const key = sortBy === 'gold' ? 'gold' : 'bestPower';
    return [...list].sort((a, b) => (b[key] || 0) - (a[key] || 0)).slice(0, 50);
}

app.get('/api/rankings', (req, res) => {
    const list = readRankings();
    res.json(sortRankings(list, req.query.sort));
});

app.post('/api/rankings', (req, res) => {
    const { playerId, nickname, bestPower, gold, weaponName, sort } = req.body || {};
    if (typeof playerId !== 'string' || !playerId.trim() || playerId.length > 64) {
        return res.status(400).json({ error: 'Invalid playerId' });
    }
    const cleanName = String(nickname || '').trim().slice(0, 16);
    if (!cleanName) {
        return res.status(400).json({ error: 'Invalid nickname' });
    }
    const powerVal = Number(bestPower);
    const goldVal = Number(gold);
    if (!Number.isFinite(powerVal) || powerVal < 0 || !Number.isFinite(goldVal) || goldVal < 0) {
        return res.status(400).json({ error: 'Invalid numeric values' });
    }

    const now = Date.now();
    const last = rateLimitMap.get(playerId) || 0;
    if (now - last < 5000) {
        return res.status(429).json({ error: 'Too many requests' });
    }
    rateLimitMap.set(playerId, now);

    const list = readRankings();
    const cleanWeapon = String(weaponName || '').trim().slice(0, 40);
    const idx = list.findIndex(r => r.playerId === playerId);
    const prev = idx >= 0 ? list[idx] : null;
    const nextPower = prev ? Math.max(prev.bestPower || 0, powerVal) : powerVal;
    const nextWeapon = (!prev || powerVal >= (prev.bestPower || 0)) ? cleanWeapon : (prev.weaponName || cleanWeapon);
    const entry = {
        playerId,
        nickname: cleanName,
        bestPower: nextPower,
        gold: goldVal,
        weaponName: nextWeapon,
        updatedAt: now
    };
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);

    writeRankings(list);
    res.json({ ok: true, rankings: sortRankings(list, sort) });
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🔥 Infinite Forge Server running on port ${PORT}`);
});
