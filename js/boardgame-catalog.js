const LS_Key = 'boardGamesData';
const DB_Name = 'catalogDB';
const DB_Ver = 1;
const STORE_Name = 'games';
const LS_Migrated_Key = 'boardGamesMigrated';

function saveToLocalStorage(items) {
    localStorage.setItem(LS_Key, JSON.stringify(items));
}

function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(LS_Key);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

function openDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error('IndexedDB не підтримується у цьому браузері або режимі.'));
            return;
        }
        const request = indexedDB.open(DB_Name, DB_Ver);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_Name)) {
                db.createObjectStore(STORE_Name, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// CRUD-операції IndexedDB
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_Name, 'readonly');
        const request = tx.objectStore(STORE_Name).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_Name, 'readwrite');
        tx.objectStore(STORE_Name).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_Name, 'readwrite');
        tx.objectStore(STORE_Name).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Hash-based навігація SPA
function getCurrentPath() {
    return location.hash.slice(1) || '/';
}

function navigate(path) {
    const cleanPath = path.startsWith('#') ? path.slice(1) : path;
    if (getCurrentPath() !== cleanPath) {
        location.hash = cleanPath;
    }
}

// Таблиця маршрутів SPA: патерни URL та відповідні view-функції
const routes = [
    { path: '/', view: renderHome },
    { path: '/games/:id', view: renderGameDetail },
    { path: '/owned', view: renderOwned }
];

// Зіставлення шляху з таблицею маршрутів і витягування параметрів (:id)
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);
    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}

function GameCard({ id, title, minPlayers, maxPlayers, genre, played, image, filter, onTogglePlayed, onDelete, isFeatured, isAnimationPaused, owned, onToggleOwned }) {
    const cardClass = [
        "game_card",
        isFeatured ? "game_card--featured" : "",
        isFeatured && isAnimationPaused ? "game_card--paused" : ""
    ].filter(Boolean).join(" ");

    return (
        <article className={cardClass}>
            {isFeatured && <span className="featured_badge">⭐ Гра дня</span>}
            <h3 className="game_title">Настільна гра "{title}"</h3>
            <span className="player_badge">👥 {minPlayers}-{maxPlayers} гравці</span>
            <p className="game_genre" onClick={() => filter && filter(genre)}>Жанр: {genre}</p>
            <img className="game_img" src={image} alt={`Обкладинка настільної гри ${title}`}/>
            <a className="card_link" href={`#/games/${id}`} data-link>Детальніше →</a>
            <div style={{ marginTop: "10px", display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
                <button type="button" className="filter_button" onClick={() => onTogglePlayed(id)}>
                    {played ? "✅ Вже зіграно" : "⏳ Ще не зіграно"}
                </button>
                <button type="button" className="filter_button" onClick={() => onToggleOwned(id)}>
                    {owned ? "📦 У колекції" : "➕ В колекцію"}
                </button>
                <button type="button" className="filter_button" onClick={() => onDelete(id)}>
                    Видалити
                </button>
            </div>
        </article>
    );
}

// View маршруту '/' — повний каталог і форма додавання
function renderHome(ctx) {
    return (
        <>
            <section className="filters">
                <h2 className="filter_title">Додавання ігор</h2>
                <form id="add-game-form" className="filter_form" onSubmit={ctx.addGame}>
                    <div className="form_group">
                        <label className="filter_label" htmlFor="game-title">Назва гри:</label>
                        <input className="filter_input" type="text" id="game-title" name="title" placeholder="Напр. Дюна" required/>
                    </div>
                    <div className="form_group">
                        <label className="filter_label" htmlFor="min-players">Мін. гравців:</label>
                        <input className="filter_input" type="number" id="min-players" name="minPlayers" min="1" max="20" placeholder="1" required/>
                    </div>
                    <div className="form_group">
                        <label className="filter_label" htmlFor="max-players">Макс. гравців:</label>
                        <input className="filter_input" type="number" id="max-players" name="maxPlayers" min="1" max="20" placeholder="4" required/>
                    </div>
                    <div className="form_group">
                        <label className="filter_label" htmlFor="game-genre">Жанр:</label>
                        <select className="filter_input" id="game-genre" name="genre" required>
                            <option value="Стратегії">Стратегії</option>
                            <option value="Фентезі">Фентезі</option>
                            <option value="Сімейні">Сімейні</option>
                        </select>
                    </div>
                    <button type="submit" className="filter_button">Додати гру</button>
                    <p id="form-error" className="error_message" aria-live="polite"></p>
                </form>
            </section>

            <section id="games-catalog" className="category_section">
                <h2 className="category_title">Каталог</h2>
                {ctx.dbError && (
                    <p className="error_message" style={{ textAlign: "center", marginBottom: "15px" }} role="alert">
                        {ctx.dbError}
                    </p>
                )}
                <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap", marginBottom: "15px" }}>
                    <button type="button" className="filter_button" onClick={() => ctx.changeGenre(null)}>
                        Показати всі жанри
                    </button>
                    <button type="button" className="filter_button" onClick={() => ctx.setIsAnimationPaused(p => !p)}>
                        {ctx.isAnimationPaused ? "▶ Відновити анімацію" : "⏸ Пауза анімації"}
                    </button>
                </div>
                <div id="games-list" className={`game_grid ${ctx.isFiltering ? "game_grid--filtering" : ""}`}>
                    {ctx.visibleItems.map(item => (
                        <GameCard
                            key={item.id}
                            {...item}
                            filter={ctx.changeGenre}
                            onTogglePlayed={ctx.togglePlayed}
                            onDelete={ctx.deleteGame}
                            isFeatured={item.id === ctx.featuredGameId}
                            onToggleOwned={ctx.toggleOwned}
                            isAnimationPaused={ctx.isAnimationPaused}
                        />
                    ))}
                </div>
            </section>
        </>
    );
}

// View маршруту '/owned' — фільтр ігор у колекції (owned: true)
function renderOwned(ctx) {
    const ownedGames = ctx.items.filter(game => game.owned);
    return (
        <section className="category_section">
            <h2 className="category_title">У колекції ({ownedGames.length})</h2>
            <div className="game_grid">
                {ownedGames.map(item => (
                    <GameCard
                        key={item.id}
                        {...item}
                        filter={null}
                        onTogglePlayed={ctx.togglePlayed}
                        onDelete={ctx.deleteGame}
                        isFeatured={false}
                        isAnimationPaused={ctx.isAnimationPaused}
                    />
                ))}
            </div>
        </section>
    );
}

// View маршруту '/games/:id' — сторінка деталей гри
function renderGameDetail(ctx, params) {
    const game = ctx.items.find(item => String(item.id) === String(params.id));
    if (!game) return renderNotFound(`Гру з ID "${params.id}" не знайдено.`);

    return (
        <section className="detail_card">
            <h2 className="category_title">Настільна гра "{game.title}"</h2>
            <img className="detail_img" src={game.image} alt={`Обкладинка настільної гри ${game.title}`}/>
            <div className="detail_meta">
                <span className="player_badge">👥 Гравці: {game.minPlayers}–{game.maxPlayers}</span>
                <span className="player_badge">⏱ Тривалість: {game.duration}</span>
                <span className="player_badge">🎲 Жанр: {game.genre}</span>
            </div>
            <p><strong>Статус:</strong> {game.played ? "✅ Вже зіграно" : "⏳ Ще не зіграно"}</p>
            <p><strong>У колекції:</strong> {game.owned ? "📦 Так" : "🛒 Ні"}</p>
            <div className="detail_actions">
                <button type="button" className="filter_button" onClick={() => ctx.togglePlayed(game.id)}>
                    {game.played ? "✅ Вже зіграно" : "⏳ Ще не зіграно"}
                </button>
                <a className="filter_button" style={{ textDecoration: "none" }} href="#/" data-link>
                    ← До каталогу
                </a>
            </div>
        </section>
    );
}

// Сторінка 404
function renderNotFound(message) {
    return (
        <section className="not_found">
            <h2 className="category_title">404 — Сторінку не знайдено</h2>
            <p>{message || "Запитаний маршрут не існує."}</p>
            <a className="filter_button" style={{ textDecoration: "none", display: "inline-block" }} href="#/" data-link>
                На головну
            </a>
        </section>
    );
}

function App() {
    // const defaultGames = [
    //     { id: 1, title: "Фростпанк", minPlayers: 1, maxPlayers: 4, duration: "120-150 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/FrostPunkBoardGame.jpg" },
    //     { id: 2, title: "Тераформування Марса", minPlayers: 1, maxPlayers: 5, duration: "90-120 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/TerraformingMars.jpg" },
    //     { id: 3, title: "Монополія", minPlayers: 2, maxPlayers: 6, duration: "60-120 хв", genre: "Стратегії", played: false, owned: false, image: "assets/img/MonopolyBoardGame.jpg" },
    //     { id: 4, title: "Catan", minPlayers: 3, maxPlayers: 4, duration: "60-90 хв", genre: "Стратегії", played: false, owned: true, image: "assets/img/KATANBoardGame.jpg" },
    //     { id: 5, title: "Коса", minPlayers: 1, maxPlayers: 5, duration: "90-115 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/KosaBoardGame.jpg" },
    //     { id: 6, title: "Володар Перснів", minPlayers: 2, maxPlayers: 5, duration: "60-90 хв", genre: "Фентезі", played: false, owned: true, image: "assets/img/LotR.jpg" },
    //     { id: 7, title: "Відьмак", minPlayers: 1, maxPlayers: 6, duration: "90-150 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/TheWitcherBoardGame.jpg" },
    //     { id: 8, title: "DARKTIDE", minPlayers: 2, maxPlayers: 4, duration: "45-60 хв", genre: "Фентезі", played: false, owned: false, image: "assets/img/DARKTIDEBoardGame.jpg" }
    // ];

    async function fetchGamesFromServer() {
        const response = await fetch('/api/games');
        if (!response.ok) {
            throw new Error(`Помилка сервера: ${response.status}`);
        }
        return response.json();
    }

    const [items, setItems] = React.useState([]);
    const [selectedGenre, setSelectedGenre] = React.useState(null);
    const [dbError, setDbError] = React.useState("");
    const [currentPath, setCurrentPath] = React.useState(getCurrentPath());
    const [isFiltering, setIsFiltering] = React.useState(false);
    const [isAnimationPaused, setIsAnimationPaused] = React.useState(false);
    const filterTimerRef = React.useRef(null);

    // Обробка hashchange та кліків по посиланнях
    React.useEffect(() => {
        const onHashChange = () => setCurrentPath(getCurrentPath());
        const onLinkClick = (event) => {
            const link = event.target.closest('a[data-link]');
            if (!link) return;
            event.preventDefault();
            navigate(link.getAttribute('href'));
        };

        window.addEventListener('hashchange', onHashChange);
        document.addEventListener('click', onLinkClick);
        return () => {
            window.removeEventListener('hashchange', onHashChange);
            document.removeEventListener('click', onLinkClick);
        };
    }, []);

    // Завантаження даних та одноразова міграція
    React.useEffect(() => {
        async function loadData() {
            try {
                const serverGames = await fetchGamesFromServer();

                let dbData = await getAllItems();
                const isMigrated = localStorage.getItem(LS_Migrated_Key) === 'true';

                if (dbData.length === 0 && !isMigrated) {
                    let localData = loadFromLocalStorage();
                    if (!localData || localData.length === 0) localData = serverGames;

                    for (const game of localData) await addItem(game);
                    saveToLocalStorage(localData);
                    localStorage.setItem(LS_Migrated_Key, 'true');
                    dbData = localData;
                } else if (!isMigrated) {
                    localStorage.setItem(LS_Migrated_Key, 'true');
                }
                setItems(dbData);
            } catch (error) {
                console.error("Помилка завантаження даних:", error);
                setDbError("Не вдалося відкрити IndexedDB. Показано дані з localStorage.");
                setItems(loadFromLocalStorage());
            }
        }
        loadData();
    }, []);

    function getGameOfTheDayId(list) {
        if (!list.length) return null;
        const unplayed = list.filter(game => !game.played);
        const pool = unplayed.length ? unplayed : list;
        return pool[new Date().getDate() % pool.length].id;
    }

    function changeGenre(genre) {
        if (filterTimerRef.current) clearTimeout(filterTimerRef.current);
        setIsFiltering(true);
        filterTimerRef.current = setTimeout(() => {
            setSelectedGenre(genre);
            setIsFiltering(false);
        }, 220);
    }

    async function togglePlayed(selectedId) {
        try {
            const target = items.find(game => game.id === selectedId);
            if (!target) return;
            const updated = { ...target, played: !target.played };
            await addItem(updated);
            const newList = items.map(game => game.id === selectedId ? updated : game);
            setItems(newList);
            saveToLocalStorage(newList);
        } catch (error) {
            setDbError("Не вдалося оновити статус гри в IndexedDB.");
        }
    }

    async function toggleOwned(selectedId) {
        try {
            const target = items.find(game => game.id === selectedId);
            if (!target) return;
            const updated = { ...target, owned: !target.owned };
            await addItem(updated);
            const newList = items.map(game => game.id === selectedId ? updated : game);
            setItems(newList);
            saveToLocalStorage(newList);
        } catch (error) {
            setDbError("Не вдалося оновити статус колекції в IndexedDB.");
        }
    }

    async function deleteGame(id) {
        try {
            await deleteItem(id);
            const newList = items.filter(game => game.id !== id);
            setItems(newList);
            saveToLocalStorage(newList);
        } catch (error) {
            setDbError("Не вдалося видалити гру з IndexedDB.");
        }
    }

    async function addGame(event) {
        event.preventDefault();
        const form = event.target;
        const minPlayers = Number(form.elements.minPlayers.value);
        const maxPlayers = Number(form.elements.maxPlayers.value);

        if (minPlayers > maxPlayers) {
            alert("Мінімальна кількість гравців не може перевищувати максимальну!");
            return;
        }

        const newGame = {
            id: Date.now(),
            title: form.elements.title.value.trim(),
            minPlayers,
            maxPlayers,
            duration: "60 хв",
            genre: form.elements.genre.value,
            played: false,
            owned: true,
            image: "assets/img/Placeholder.jpg"
        };

        try {
            await addItem(newGame);
            const newList = [...items, newGame];
            setItems(newList);
            saveToLocalStorage(newList);
            form.reset();
        } catch (error) {
            setDbError("Не вдалося зберегти нову гру в IndexedDB.");
        }
    }

    const visibleItems = selectedGenre ? items.filter(game => game.genre === selectedGenre) : items;
    const featuredGameId = getGameOfTheDayId(visibleItems);
    const matched = matchRoute(currentPath);

    const ctx = {
        items, visibleItems, dbError, isFiltering, isAnimationPaused,
        setIsAnimationPaused, featuredGameId, changeGenre, togglePlayed, toggleOwned, deleteGame, addGame
    };

    return matched ? matched.view(ctx, matched.params) : renderNotFound();
}

ReactDOM.createRoot(document.getElementById('main-section')).render(<App/>);