const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.join(__dirname, '..');

// Локальні дані каталогу
const games = [
    { id: 1, title: "Фростпанк", minPlayers: 1, maxPlayers: 4, duration: "120-150 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/FrostPunkBoardGame.jpg" },
    { id: 2, title: "Тераформування Марса", minPlayers: 1, maxPlayers: 5, duration: "90-120 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/TerraformingMars.jpg" },
    { id: 3, title: "Монополія", minPlayers: 2, maxPlayers: 6, duration: "60-120 хв", genre: "Стратегії", played: false, owned: false, image: "assets/img/MonopolyBoardGame.jpg" },
    { id: 4, title: "Catan", minPlayers: 3, maxPlayers: 4, duration: "60-90 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/KATANBoardGame.jpg" },
    { id: 5, title: "Коса", minPlayers: 1, maxPlayers: 5, duration: "90-115 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/KosaBoardGame.jpg" },
    { id: 6, title: "Володар Перснів", minPlayers: 2, maxPlayers: 5, duration: "60-90 хв", genre: "Фентезі", played: false, owned: true, image: "assets/img/LotR.jpg" },
    { id: 7, title: "Відьмак", minPlayers: 1, maxPlayers: 6, duration: "90-150 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/TheWitcherBoardGame.jpg" },
    { id: 8, title: "DARKTIDE", minPlayers: 2, maxPlayers: 4, duration: "45-60 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/DARKTIDEBoardGame.jpg" }
];

// Роздача статичних файлів застосунку
app.use(express.static(ROOT_DIR));

// Головна сторінка застосунку
app.get('/', (req, res) => {
    res.sendFile(path.join(ROOT_DIR, 'boardgame-catalog.html'));
});

// GET /api/games
app.get('/api/games', (req, res) => {
    res.json(games);
});

// GET /api/games/:id
app.get('/api/games/:id', (req, res) => {
    const game = games.find(item => String(item.id) === req.params.id);
    if (!game) {
        return res.status(404).json({ error: `Гру з id=${req.params.id} не знайдено` });
    }
    res.json(game);
});

// 404 JSON
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API-ендпоінт не знайдено' });
});

app.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
});