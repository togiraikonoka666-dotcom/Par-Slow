// server.js - Backend для "Пара слов"
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ messages: [], stats: { sent: 0, approved: 0 } }));
}

function readDB() { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
function writeDB(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }

app.post('/api/messages', (req, res) => {
    const { text } = req.body;
    if (!text || text.trim().length === 0) return res.status(400).json({ error: 'Текст обязателен' });
    if (text.length > 280) return res.status(400).json({ error: 'Максимум 280 символов' });

    const db = readDB();
    const message = { id: Date.now(), text: text.trim(), timestamp: new Date().toISOString(), status: 'pending' };
    db.messages.unshift(message);
    db.stats.sent++;
    writeDB(db);
    res.json({ success: true, message });
});

app.get('/api/messages', (req, res) => {
    const db = readDB();
    res.json(db.messages.filter(m => m.status === 'approved'));
});

app.get('/api/moderation', (req, res) => {
    const db = readDB();
    res.json(db.messages.filter(m => m.status === 'pending'));
});

app.post('/api/moderation/:id/approve', (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const idx = db.messages.findIndex(m => m.id == id);
    if (idx === -1) return res.status(404).json({ error: 'Сообщение не найдено' });
    db.messages[idx].status = 'approved';
    db.stats.approved++;
    writeDB(db);
    res.json({ success: true });
});

app.post('/api/moderation/:id/reject', (req, res) => {
    const { id } = req.params;
    const db = readDB();
    db.messages = db.messages.filter(m => m.id != id);
    writeDB(db);
    res.json({ success: true });
});

app.get('/api/stats', (req, res) => {
    const db = readDB();
    res.json({ ...db.stats, pending: db.messages.filter(m => m.status === 'pending').length });
});

app.use(express.static('public'));
app.listen(PORT, () => { console.log("Сервер: http://localhost:" + PORT); });
