// Reference strings anchoring standard URL components required by network calls.
const API_BASE = "https://openlibrary.org";
const COVERS_BASE = "https://covers.openlibrary.org/b/id";
const ZOOM_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`;

// Global application state object holding persistent variables and view statuses.
const app_state = {
    currentView: "home",
    activeCategory: null,
    activeBook: null,
    theme: "dark",
    accentColor: "red",
    searchQuery: "",
    cachedResults: {},
    booksCache: {},
    favorites: [],
    readingList: [],
    recentlyViewed: [],
    sidebarCollapsed: window.innerWidth <= 768,
    inspectorOpen: false,
    apiStatus: "connected",
    searchTimer: null,
    currentRequestId: 0,
    currentOffset: 0
};

// Static array mapping category names into corresponding navigation graphic codes.
const genres = [
    { name: "Fantasy", icon: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' },
    { name: "Historical", icon: '<path d="M3 21h18"></path><path d="M5 21V7l7-5 7 5v14"></path><path d="M9 21v-4a2 2 0 0 1 4 0v4"></path>' },
    { name: "Horror", icon: '<path d="M9 12h.01"></path><path d="M15 12h.01"></path><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"></path>' },
    { name: "Mystery", icon: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>' },
    { name: "Philosophy", icon: '<path d="M12 20v-6M6 20V8c0-3 3-6 6-6s6 3 6 6v12M6 20h12"></path>' },
    { name: "Romance", icon: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>' },
    { name: "Sci-Fi", icon: '<circle cx="12" cy="12" r="8"></circle><path d="M12 2v20M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>' },
    { name: "Technology", icon: '<rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line>' }
];

// Configuration objects correlating human readable names with hex codes.
const colors = [
    { name: "red", hex: "#ef4444" },
    { name: "orange", hex: "#f97316" },
    { name: "yellow", hex: "#eab308" },
    { name: "green", hex: "#22c55e" },
    { name: "blue", hex: "#3b82f6" },
    { name: "indigo", hex: "#6366f1" },
    { name: "violet", hex: "#8b5cf6" }
];

// Entry point function resolving all setup procedures consecutively.
function init() {
    loadLocalState();
    setupEventListeners();
    renderSidebar();
    renderMain();
}

// Memory extraction routine recovering previous custom session parameters safely.
function loadLocalState() {
    const saved = localStorage.getItem("lybra_state");
    if (saved) {
        const parsed = JSON.parse(saved);
        app_state.theme = parsed.theme || "dark";
        app_state.accentColor = parsed.accentColor || "red";
        app_state.sidebarCollapsed = parsed.sidebarCollapsed !== undefined ? parsed.sidebarCollapsed : (window.innerWidth <= 768);
        app_state.favorites = parsed.favorites || [];
        app_state.readingList = parsed.readingList || [];
        app_state.recentlyViewed = parsed.recentlyViewed || [];
    }
    document.documentElement.setAttribute("data-theme", app_state.theme);
    document.documentElement.setAttribute("data-accent", app_state.accentColor);
}

// Compression process serializing critical state objects into browser storage.
function saveLocalState() {
    localStorage.setItem("lybra_state", JSON.stringify({
        theme: app_state.theme,
        accentColor: app_state.accentColor,
        sidebarCollapsed: app_state.sidebarCollapsed,
        favorites: app_state.favorites,
        readingList: app_state.readingList,
        recentlyViewed: app_state.recentlyViewed
    }));
}

// Utility updater replacing targeted memory properties and flushing automatically.
function updateState(key, value) {
    app_state[key] = value;
    saveLocalState();
}

// Visual injection mechanism briefly flashing a message card across the screen.
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.add("visible");
    setTimeout(() => {
        toast.classList.remove("visible");
        toast.classList.add("hidden");
    }, 3000);
}

// Indicator controller editing text and CSS classes based on API connectivity.
function setApiStatus(status) {
    app_state.apiStatus = status;
    const text = document.getElementById("api-status-text");
    const dot = document.getElementById("api-status-dot");
    text.textContent = status.charAt(0).toUpperCase() + status.slice(1);
    dot.className = "status-dot " + status;
}

// Centralized attachment function binding logic strictly to designated HTML nodes.
function setupEventListeners() {
    document.getElementById("toggle-sidebar").addEventListener("click", () => {
        updateState("sidebarCollapsed", !app_state.sidebarCollapsed);
        renderSidebar();
    });

    const mobileMenuBtn = document.getElementById("mobile-menu-btn");
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener("click", () => {
            updateState("sidebarCollapsed", !app_state.sidebarCollapsed);
            renderSidebar();
        });
    }

    const overlay = document.getElementById("sidebar-overlay");
    if (overlay) {
        overlay.addEventListener("click", () => {
            updateState("sidebarCollapsed", true);
            renderSidebar();
        });
    }

    document.getElementById("theme-toggle").addEventListener("click", () => {
        updateState("theme", app_state.theme === "dark" ? "light" : "dark");
        document.documentElement.setAttribute("data-theme", app_state.theme);
    });

    const searchInput = document.getElementById("search-input");
    const clearSearch = document.getElementById("clear-search");
    const searchSubmit = document.getElementById("search-submit");

    searchInput.addEventListener("input", (e) => {
        const val = e.target.value;
        if (val.length > 0) {
            clearSearch.classList.remove("hidden");
        } else {
            clearSearch.classList.add("hidden");
        }
        clearTimeout(app_state.searchTimer);
        app_state.searchTimer = setTimeout(() => handleSearch(val), 500);
    });

    clearSearch.addEventListener("click", () => {
        searchInput.value = "";
        clearSearch.classList.add("hidden");
        handleSearch("");
    });

    searchSubmit.addEventListener("click", () => {
        handleSearch(searchInput.value);
    });

    document.getElementById("close-inspector").addEventListener("click", closeInspector);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if (!document.getElementById("image-viewer").classList.contains("hidden")) {
                closeImageViewer();
            } else if (app_state.inspectorOpen) {
                closeInspector();
            }
        }
    });

    document.getElementById("close-viewer").addEventListener("click", closeImageViewer);
    document.getElementById("image-viewer").addEventListener("click", (e) => {
        if (e.target.id === "image-viewer") closeImageViewer();
    });

    document.querySelectorAll("#bottom-nav .nav-item").forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            setView(item.getAttribute("data-view"));
        });
    });
}

// Constructive function applying relevant states towards the side menu framework.
function renderSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    
    if (app_state.sidebarCollapsed) {
        sidebar.classList.remove("expanded");
        sidebar.classList.add("collapsed");
        if (window.innerWidth <= 768 && overlay) overlay.classList.add("hidden");
    } else {
        sidebar.classList.add("expanded");
        sidebar.classList.remove("collapsed");
        if (window.innerWidth <= 768 && overlay) overlay.classList.remove("hidden");
    }

    const genresList = document.getElementById("genres-list");
    genresList.innerHTML = genres.map(g => `
        <a href="#" data-view="category" data-cat="${g.name.toLowerCase()}" class="nav-item ${app_state.currentView === 'category' && app_state.activeCategory === g.name.toLowerCase() ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${g.icon}</svg>
            <span class="nav-text">${g.name}</span>
        </a>
    `).join("");

    const colorsContainer = document.querySelector(".accent-colors");
    colorsContainer.innerHTML = colors.map(c => `
        <div class="color-dot ${app_state.accentColor === c.name ? 'active' : ''}" style="background-color: ${c.hex}" data-color="${c.name}" title="${c.name}"></div>
    `).join("");

    document.querySelectorAll(".nav-item[data-view]").forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const view = item.getAttribute("data-view");
            const cat = item.getAttribute("data-cat");
            if (window.innerWidth <= 768) {
                updateState("sidebarCollapsed", true);
                renderSidebar();
            }
            setView(view, cat);
        });
    });

    document.querySelectorAll(".color-dot").forEach(dot => {
        dot.addEventListener("click", () => {
            updateState("accentColor", dot.getAttribute("data-color"));
            document.documentElement.setAttribute("data-accent", app_state.accentColor);
            renderSidebar();
        });
    });

    updateNavActiveState();
}

// Highlight processor refreshing standard UI components reflecting the active navigation target.
function updateNavActiveState() {
    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
        if (item.getAttribute("data-view") === app_state.currentView) {
            if (app_state.currentView === "category") {
                if (item.getAttribute("data-cat") === app_state.activeCategory) {
                    item.classList.add("active");
                }
            } else {
                item.classList.add("active");
            }
        }
    });
    
    document.querySelectorAll("#bottom-nav .nav-item").forEach(item => {
        item.classList.toggle("active", item.getAttribute("data-view") === app_state.currentView);
    });
}

// Controller intercepting soft navigation commands managing resets and network calls.
function setView(view, category = null) {
    app_state.currentView = view;
    app_state.activeCategory = category;
    app_state.searchQuery = "";
    app_state.currentOffset = 0;
    app_state.currentRequestId++;
    document.getElementById("search-input").value = "";
    document.getElementById("clear-search").classList.add("hidden");
    closeInspector();
    updateNavActiveState();
    renderMain();
}

// Core parsing logic distributing the page rendering tasks matching defined configurations.
async function renderMain() {
    const container = document.getElementById("view-container");
    container.innerHTML = "";

    if (app_state.currentView === "home") {
        renderHomeSkeletons(container);
        await populateHome(container);
    } else if (app_state.currentView === "category") {
        renderGridSkeletons(container);
        await populateCategory(container, app_state.activeCategory);
    } else if (app_state.currentView === "search") {
        renderGridSkeletons(container);
        await populateSearch(container, app_state.searchQuery);
    } else if (["favorites", "readingList", "recentlyViewed"].includes(app_state.currentView)) {
        populateCollection(container, app_state.currentView);
    }
}

// HTML builder injecting fake empty representations specifically for the initial home layout.
function renderHomeSkeletons(container) {
    let html = `<div class="hero-section">
        <div class="skeleton hero-cover-wrapper"></div>
        <div class="hero-info" style="width: 100%">
            <div class="skeleton skeleton-text-short"></div>
            <div class="skeleton skeleton-text" style="height: 40px"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text" style="height: 60px"></div>
        </div>
    </div>`;
    ["Trending", "Classics"].forEach(title => {
        html += `
        <div class="category-row">
            <div class="row-header">
                <h2 class="row-title">${title}</h2>
            </div>
            <div class="row-content">
                ${Array(5).fill(0).map(() => `
                    <div class="book-card">
                        <div class="skeleton skeleton-cover"></div>
                        <div class="skeleton skeleton-text"></div>
                        <div class="skeleton skeleton-text-short"></div>
                    </div>
                `).join("")}
            </div>
        </div>`;
    });
    container.innerHTML = html;
}

// Generic HTML block rendering temporary cards pending standard list generation tasks.
function renderGridSkeletons(container) {
    container.innerHTML = `
        <div class="row-header"><h2 class="row-title">Loading...</h2></div>
        <div class="grid-view">
            ${Array(10).fill(0).map(() => `
                <div class="book-card">
                    <div class="skeleton skeleton-cover"></div>
                    <div class="skeleton skeleton-text"></div>
                    <div class="skeleton skeleton-text-short"></div>
                </div>
            `).join("")}
        </div>
    `;
}

// Protocol layer establishing isolated network communication asking for designated genres.
async function fetchSubject(subject, limit = 10, offset = 0) {
    setApiStatus("fetching");
    const subjectMap = {
        "trending": "bestsellers",
        "classics": "classic"
    };
    const mappedSubject = subjectMap[subject.toLowerCase()] || subject.toLowerCase();
    
    try {
        const res = await fetch(`${API_BASE}/subjects/${mappedSubject}.json?limit=${limit}&offset=${offset}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setApiStatus("connected");
        return data.works.map(formatBookData);
    } catch (e) {
        setApiStatus("disconnected");
        return [];
    }
}

// Custom data routine parsing arbitrary text queries matching valid server endpoints.
async function fetchSearchAPI(query, limit = 10, offset = 0) {
    setApiStatus("fetching");
    try {
        const res = await fetch(`${API_BASE}/search.json?q=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setApiStatus("connected");
        return data.docs.map(formatSearchData).filter(b => b.id);
    } catch (e) {
        setApiStatus("disconnected");
        return [];
    }
}

// Normalizer taking inconsistent raw API entries and translating them into standard interfaces.
function formatBookData(work) {
    return {
        id: work.key.replace("/works/", ""),
        title: work.title,
        author: work.authors && work.authors.length ? work.authors[0].name : "Unknown",
        cover: work.cover_id ? `${COVERS_BASE}/${work.cover_id}-M.jpg` : null,
        coverLarge: work.cover_id ? `${COVERS_BASE}/${work.cover_id}-L.jpg` : null,
        firstPublish: work.first_publish_year || "Unknown"
    };
}

// Secondary normalizer explicitly targeting the heavily divergent search endpoint formats.
function formatSearchData(doc) {
    return {
        id: doc.key ? doc.key.replace("/works/", "") : null,
        title: doc.title,
        author: doc.author_name && doc.author_name.length ? doc.author_name[0] : "Unknown",
        cover: doc.cover_i ? `${COVERS_BASE}/${doc.cover_i}-M.jpg` : null,
        coverLarge: doc.cover_i ? `${COVERS_BASE}/${doc.cover_i}-L.jpg` : null,
        firstPublish: doc.first_publish_year || "Unknown"
    };
}

// Specialized home block builder establishing explicit parallel lists without load mechanics.
async function populateHome(container) {
    const reqId = ++app_state.currentRequestId;
    const [trending, classics] = await Promise.all([
        fetchSubject("trending", 10, 0),
        fetchSubject("classics", 10, 0)
    ]);

    if (reqId !== app_state.currentRequestId) return;

    const heroBook = trending.length > 0 ? trending[0] : (classics.length > 0 ? classics[0] : null);
    let html = "";
    
    if (heroBook) {
        app_state.booksCache[heroBook.id] = heroBook;
        const heroCoverHtml = heroBook.cover 
            ? `<img src="${heroBook.cover}" class="hero-cover"><button class="zoom-btn" data-cover="${heroBook.coverLarge}">${ZOOM_SVG}</button>` 
            : `<div class="hero-cover empty-cover"></div>`;
            
        html += `
        <div class="hero-section">
            <div class="hero-cover-wrapper">
                ${heroCoverHtml}
            </div>
            <div class="hero-info">
                <span class="hero-badge">Book of the Day</span>
                <h1 class="hero-title">${heroBook.title}</h1>
                <p class="hero-author">by ${heroBook.author}</p>
                <p class="hero-snippet">Experience this featured title chosen from our daily trending list. Dive into a world of imagination and discovery.</p>
                <div class="hero-actions">
                    <button class="btn btn-primary action-details" data-id="${heroBook.id}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                        View Details
                    </button>
                    <button class="btn btn-action action-fav" data-id="${heroBook.id}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                        Favorite
                    </button>
                </div>
            </div>
        </div>`;
    }

    html += buildRow("Trending", "trending", trending);
    html += buildRow("Classics", "classics", classics);

    container.innerHTML = html;
    attachBookListeners(container);

    const detailsBtn = container.querySelector('.action-details');
    if (detailsBtn) {
        detailsBtn.addEventListener('click', (e) => {
            const bookData = app_state.booksCache[e.currentTarget.getAttribute("data-id")];
            openInspector(bookData);
        });
    }

    const favBtn = container.querySelector('.action-fav');
    if (favBtn) {
        favBtn.addEventListener('click', (e) => {
            const bookData = app_state.booksCache[e.currentTarget.getAttribute("data-id")];
            toggleCollection("favorites", bookData);
        });
    }
}

// Fragment assembler processing linear groupings mapping array sets to specific tags.
function buildRow(title, catKey, books) {
    if (!books || books.length === 0) return "";
    return `
    <div class="category-row">
        <div class="row-header">
            <h2 class="row-title">${title}</h2>
            <button class="row-trigger" data-view="category" data-cat="${catKey}">
                View All <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
        </div>
        <div class="row-content">
            ${books.map(buildBookCard).join("")}
        </div>
    </div>`;
}

// Compiler rendering unified book HTML syntax matching precalculated style rules.
function buildBookCard(book) {
    app_state.booksCache[book.id] = book;
    const coverHtml = book.cover ? `<img src="${book.cover}" class="book-cover" loading="lazy">` : `<div class="empty-cover"></div>`;
    const zoomHtml = book.coverLarge ? `<button class="zoom-btn" data-cover="${book.coverLarge}">${ZOOM_SVG}</button>` : ``;
    
    return `
    <div class="book-card" data-id="${book.id}">
        <div class="book-cover-container">
            ${coverHtml}
            ${zoomHtml}
        </div>
        <div class="book-info">
            <span class="book-title" title="${book.title}">${book.title}</span>
            <span class="book-author" title="${book.author}">${book.author}</span>
        </div>
    </div>`;
}

// Paginating list renderer generating endless book data targeting distinct genre types.
async function populateCategory(container, category, append = false) {
    const limit = 10;
    const reqId = ++app_state.currentRequestId;
    const books = await fetchSubject(category, limit, app_state.currentOffset);
    
    if (reqId !== app_state.currentRequestId) return;

    let hideLoadMore = books.length < limit;
    if (category === 'trending' && app_state.currentOffset >= 10) {
        hideLoadMore = true;
    }

    if (append) {
        app_state.cachedResults.current = app_state.cachedResults.current.concat(books);
        appendBooksToGrid(books);
        if (hideLoadMore) {
            const btn = document.getElementById('load-more-btn');
            if (btn) btn.style.display = 'none';
        }
    } else {
        app_state.cachedResults.current = books;
        const title = `${category.charAt(0).toUpperCase() + category.slice(1)} Books`;
        renderGrid(container, title, books, 'category');
        if (hideLoadMore) {
            const btn = document.getElementById('load-more-btn');
            if (btn) btn.style.display = 'none';
        }
    }
}

// Event receiver determining exact actions taken depending upon current query parameters.
async function handleSearch(query, append = false) {
    if (!query.trim()) {
        if (app_state.currentView === "search") {
            setView("home");
        }
        return;
    }
    
    if (!append) {
        app_state.searchQuery = query;
        app_state.currentView = "search";
        app_state.currentOffset = 0;
        updateNavActiveState();
        renderGridSkeletons(document.getElementById("view-container"));
    }
    
    const reqId = ++app_state.currentRequestId;
    const books = await fetchSearchAPI(query, 10, app_state.currentOffset);
    
    if (reqId !== app_state.currentRequestId) return;

    if (append) {
        app_state.cachedResults.current = app_state.cachedResults.current.concat(books);
        appendBooksToGrid(books);
        if (books.length < 10) {
            const btn = document.getElementById('load-more-btn');
            if (btn) btn.style.display = 'none';
        }
    } else {
        app_state.cachedResults.current = books;
        renderGrid(document.getElementById("view-container"), `Results for "${query}"`, books, 'search');
        if (books.length < 10) {
            const btn = document.getElementById('load-more-btn');
            if (btn) btn.style.display = 'none';
        }
    }
}

// Redirect method executing raw query inputs directly without external context blocks.
async function populateSearch(container, query) {
    handleSearch(query, false);
}

// Structural helper injecting newly fetched DOM objects safely behind older existing variants.
function appendBooksToGrid(books) {
    const grid = document.getElementById("current-grid");
    if (!grid) return;
    const temp = document.createElement("div");
    temp.innerHTML = books.map(buildBookCard).join("");
    Array.from(temp.children).forEach(child => grid.appendChild(child));
    attachBookListeners(grid);
}

// Primary framework constructor designing headers sorting boxes and deep arrays logically.
function renderGrid(container, title, books, type = null) {
    if (books.length === 0 && app_state.currentOffset === 0) {
        container.innerHTML = `
        <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <h2>No results found</h2>
        </div>`;
        return;
    }

    let clearBtn = "";
    if (type === "recentlyViewed") {
        clearBtn = `<button id="clear-recent" class="btn-clear">Clear All</button>`;
    }

    let loadMoreHtml = "";
    if (type === "category" || type === "search") {
        loadMoreHtml = `<div class="load-more-container"><button id="load-more-btn" class="btn btn-primary">Load More</button></div>`;
    }

    container.innerHTML = `
        <div class="row-header">
            <h2 class="row-title">${title}</h2>
            <div class="filter-sort-controls" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                <select id="sort-select-inline" class="inline-select">
                    <option value="relevance">Relevance</option>
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                    <option value="az">A to Z</option>
                    <option value="za">Z to A</option>
                </select>
                ${clearBtn}
            </div>
        </div>
        <div class="grid-view" id="current-grid">
            ${books.map(buildBookCard).join("")}
        </div>
        ${loadMoreHtml}
    `;
    
    attachBookListeners(container);
    
    const sortSelect = document.getElementById("sort-select-inline");
    if (sortSelect) {
        sortSelect.addEventListener("change", applySort);
    }
    
    const clearRecentBtn = document.getElementById("clear-recent");
    if (clearRecentBtn) {
        clearRecentBtn.addEventListener("click", () => {
            if (confirm("Are you sure you want to clear all recently viewed items?")) {
                app_state.recentlyViewed = [];
                saveLocalState();
                renderMain();
            }
        });
    }

    const loadMoreBtn = document.getElementById("load-more-btn");
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener("click", () => {
            const limit = 10;
            app_state.currentOffset += limit;
            if (app_state.currentView === "category") {
                populateCategory(container, app_state.activeCategory, true);
            } else if (app_state.currentView === "search") {
                handleSearch(app_state.searchQuery, true);
            }
        });
    }
}

// Filter assigning localized property strings against standard unpaginated library subsets.
function populateCollection(container, type) {
    app_state.currentRequestId++;
    const list = app_state[type] || [];
    app_state.cachedResults.current = list;
    const titles = {
        favorites: "My Favorites",
        readingList: "Reading List",
        recentlyViewed: "Recently Viewed"
    };
    renderGrid(container, titles[type], list, type);
}

// Event map executing clicks consistently independently avoiding massive DOM restructuring issues.
function attachBookListeners(container) {
    container.querySelectorAll(".book-card").forEach(card => {
        card.addEventListener("click", () => {
            const bookData = app_state.booksCache[card.getAttribute("data-id")];
            openInspector(bookData);
        });
    });

    container.querySelectorAll(".zoom-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            openImageViewer(btn.getAttribute("data-cover"));
        });
    });

    container.querySelectorAll(".row-trigger").forEach(btn => {
        btn.addEventListener("click", () => {
            setView(btn.getAttribute("data-view"), btn.getAttribute("data-cat"));
        });
    });
}

// Method expanding arbitrary URL paths filling entirely custom viewing screens logically.
function openImageViewer(src) {
    if (!src) return;
    const viewer = document.getElementById("image-viewer");
    const img = document.getElementById("viewer-img");
    img.src = src;
    viewer.classList.remove("hidden");
}

// Method resetting modal images preventing flicker transitioning between viewing sources rapidly.
function closeImageViewer() {
    const viewer = document.getElementById("image-viewer");
    const img = document.getElementById("viewer-img");
    viewer.classList.add("hidden");
    setTimeout(() => { img.src = ""; }, 200);
}

// Side widget builder revealing precise characteristics pertaining uniquely toward active subjects.
function openInspector(book, forceOpen = false) {
    if (!forceOpen && app_state.activeBook && app_state.activeBook.id === book.id && app_state.inspectorOpen) {
        closeInspector();
        return;
    }

    app_state.activeBook = book;
    app_state.inspectorOpen = true;
    
    document.querySelectorAll(".book-card.active").forEach(c => c.classList.remove("active"));
    const activeCards = document.querySelectorAll(`.book-card[data-id="${book.id}"]`);
    activeCards.forEach(c => c.classList.add("active"));
    
    const list = app_state.recentlyViewed;
    const existing = list.findIndex(b => b.id === book.id);
    if (existing !== -1) list.splice(existing, 1);
    list.unshift(book);
    if (list.length > 20) list.pop();
    saveLocalState();

    const inspector = document.getElementById("inspector");
    const content = document.getElementById("inspector-content");
    
    inspector.classList.remove("hidden");
    
    const coverHtml = book.cover 
        ? `<div class="inspector-cover-container">
               <img src="${book.cover}" class="inspector-cover">
               <button class="zoom-btn" data-cover="${book.coverLarge}">${ZOOM_SVG}</button>
           </div>` 
        : `<div class="inspector-cover-container"><div class="empty-cover"></div></div>`;
    
    const isFav = app_state.favorites.some(b => b.id === book.id);
    const isRead = app_state.readingList.some(b => b.id === book.id);

    content.innerHTML = `
        ${coverHtml}
        <div class="inspector-details">
            <h2 class="inspector-title">${book.title}</h2>
            <p class="inspector-author">by ${book.author}</p>
            <p style="color:var(--text-muted);font-size:0.85rem;margin-bottom:24px">First published: ${book.firstPublish}</p>
        </div>
        <div class="inspector-actions">
            <button class="btn btn-action ${isRead ? 'active' : ''}" id="btn-read-list">
                ${isRead ? 'In Reading List' : 'Add to Reading List'}
            </button>
            <button class="btn btn-action ${isFav ? 'active' : ''}" id="btn-fav">
                ${isFav ? 'Favorited' : 'Add to Favorites'}
            </button>
        </div>
    `;

    document.getElementById("btn-read-list").addEventListener("click", () => toggleCollection("readingList", book));
    document.getElementById("btn-fav").addEventListener("click", () => toggleCollection("favorites", book));
    
    const inspectorCoverContainer = content.querySelector(".inspector-cover-container");
    if (inspectorCoverContainer && book.coverLarge) {
        inspectorCoverContainer.addEventListener("click", () => {
            openImageViewer(book.coverLarge);
        });
        const inspectorZoomBtn = content.querySelector(".zoom-btn");
        if(inspectorZoomBtn) {
            inspectorZoomBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                openImageViewer(book.coverLarge);
            });
        }
    }
}

// Logic reversing visual inspector routines clearing classes eliminating visible elements neatly.
function toggleCollection(type, book) {
    const list = app_state[type];
    const existing = list.findIndex(b => b.id === book.id);
    
    if (existing !== -1) {
        list.splice(existing, 1);
    } else {
        list.push(book);
        const listName = type === 'favorites' ? 'Favorites' : 'Reading List';
        showToast(`Added ${book.title} to ${listName}`);
    }
    
    saveLocalState();
    openInspector(book, true); 
    
    if (app_state.currentView === type) {
        renderMain();
    }
}

// Command terminating the right side inspector and removing visual highlights.
function closeInspector() {
    app_state.inspectorOpen = false;
    app_state.activeBook = null;
    document.getElementById("inspector").classList.add("hidden");
    document.querySelectorAll(".book-card.active").forEach(c => c.classList.remove("active"));
}

// Utility iterating deeply over displayed objects shuffling them matching configured dropdown values.
function applySort() {
    if (!app_state.cachedResults.current || app_state.cachedResults.current.length === 0) return;
    const sortVal = document.getElementById("sort-select-inline").value;
    let sorted = [...app_state.cachedResults.current];
    
    if (sortVal === "az") {
        sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortVal === "za") {
        sorted.sort((a, b) => b.title.localeCompare(a.title));
    } else if (sortVal === "newest") {
        sorted.sort((a, b) => (b.firstPublish === "Unknown" ? 0 : b.firstPublish) - (a.firstPublish === "Unknown" ? 0 : a.firstPublish));
    } else if (sortVal === "oldest") {
        sorted.sort((a, b) => (a.firstPublish === "Unknown" ? 9999 : a.firstPublish) - (b.firstPublish === "Unknown" ? 9999 : b.firstPublish));
    }

    const container = document.getElementById("current-grid");
    if (container) {
        container.innerHTML = sorted.map(buildBookCard).join("");
        attachBookListeners(document.getElementById("view-container"));
    }
}

// Root trigger instantiating initialization phases precisely when DOM objects complete formulation.
document.addEventListener("DOMContentLoaded", init);