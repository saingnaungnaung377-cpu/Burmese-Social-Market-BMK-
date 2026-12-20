const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v1";

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) {
  window.location.replace("index.html");
}

const defaultState = {
  lang: "my",
  dark: false,
  tab: "home",
  category: "All",
  search: "",
  availableMMK: 500000,
  reservedMMK: 0,
  warehouse: [],
  auction: structuredClone(BMK_DATA.auction),
  chats: structuredClone(BMK_DATA.chats),
  notifications: structuredClone(BMK_DATA.notifications)
};

function loadState() {
  try {
    return { ...defaultState, ...JSON.parse(localStorage.getItem(STATE_KEY) || "{}") };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function formatMMK(num) {
  return `${Number(num).toLocaleString()} MMK`;
}

function applyShellPrefs() {
  document.body.classList.toggle("dark", state.dark);
  const unread = state.notifications.filter((n) => n.unread).length;
  const dot = document.getElementById("notifDot");
  dot.textContent = unread;
  dot.classList.toggle("hidden", unread === 0);

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.tab);
  });

  const titles = {
    home: state.lang === "my" ? "မြန်မာ ဈေးကွက်" : "BMK Market",
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: state.lang === "my" ? "စကားပြောရန်" : "Chat",
    account: state.lang === "my" ? "အကောင့်" : "Account"
  };
  document.getElementById("headerTitle").textContent = titles[state.tab] || "BMK";
}

function renderHome() {
  const cats = ["All", "Fashion", "Electronics", "Food", "Yangon"];
  const filtered = BMK_DATA.products.filter((p) => {
    const matchCat =
      state.category === "All" ||
      p.category === state.category ||
      p.city === state.category;
    const q = state.search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.titleMy.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      p.seller.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return `
    <input id="searchInput" class="search-box" placeholder="${state.lang === "my" ? "ပစ္စည်း၊ နေရာ ရှာရန်..." : "Search items or city..."}" value="${state.search}" />
    <div class="chips">
      ${cats.map((c) => `<button type="button" class="chip ${state.category === c ? "active" : ""}" data-cat="${c}">${c}</button>`).join("")}
    </div>
    ${filtered.map((p) => `
      <article class="card card-row">
        <div class="thumb">${p.emoji}</div>
        <div style="flex:1">
          <strong>${state.lang === "my" ? p.titleMy : p.titleEn}</strong>
          <div class="muted">${p.seller} · ${p.city}</div>
          <div class="price">${formatMMK(p.price)}</div>
        </div>
        <button type="button" class="btn btn-primary" data-buy="${p.id}">${state.lang === "my" ? "ဝယ်" : "Buy"}</button>
      </article>
    `).join("") || `<div class="card muted">No matching items.</div>`}
  `;
}

function renderWarehouse() {
  if (!state.warehouse.length) {
    return `
      <div class="card">
        <h3>${state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse"}</h3>
        <p class="muted">${state.lang === "my" ? "ပင်မစာမျက်နှာ (Home) မှာ ဝယ်ပြီးရင် ဒီမှာ ပေါ်လာမယ်။" : "Nothing yet — buy something on Home and it appears here."}</p>
      </div>
    `;
  }
  return state.warehouse.map((item) => `
    <div class="card card-row">
      <div class="thumb">${item.emoji}</div>
      <div style="flex:1">
        <strong>${item.title}</strong>
        <div class="muted">${formatMMK(item.price)}</div>
      </div>
    </div>
  `).join("");
}

function renderAuction() {
  const a = state.auction;
  return `
    <div class="card wallet-banner">
      <div class="stat-box">
        <span class="muted">Available</span>
        <strong>${formatMMK(state.availableMMK)}</strong>
      </div>
      <div class="stat-box">
        <span class="muted">Reserved</span>
        <strong>${formatMMK(state.reservedMMK)}</strong>
      </div>
    </div>
    <div class="card">
      <strong>${a.item}</strong>
      <div class="muted">Seller: ${a.seller} · Highest: ${formatMMK(a.highestBid)}</div>
      <div style="margin-top:10px;display:flex;gap:8px">
        <input id="bidInput" type="number" class="input" placeholder="Your bid (MMK)" min="${a.highestBid + 1000}" step="1000" />
        <button type="button" id="bidBtn" class="btn btn-primary">Confirm Bid</button>
      </div>
    </div>
    <div class="card">
      <strong>Bid history</strong>
      ${a.bids.slice().reverse().map((b) => `<div class="muted" style="margin-top:6px">${b.user} · ${formatMMK(b.amount)}</div>`).join("")}
    </div>
  `;
}

function renderChat() {
  return `
    <div class="card">
      ${state.chats.map((m) => `<div class="chat-bubble ${m.me ? "me" : ""}"><strong>${m.sender}:</strong> ${m.text}</div>`).join("")}
      <div style="display:flex;gap:8px;margin-top:10px">
        <input id="chatInput" class="input" placeholder="Type a message..." />
        <button type="button" id="sendChatBtn" class="btn btn-accent">Send</button>
      </div>
    </div>
  `;
}

function renderAccount() {
  return `
    <div class="card">
      <strong>${session.name || "Member"}</strong>
      <div class="muted">${session.contact || "Guest mode"}</div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-outline" data-open-modal="wallet">Wallet</button>
        <button type="button" class="btn btn-outline" data-open-modal="settings">Settings</button>
        <button type="button" id="logoutBtn" class="btn btn-primary">Log out</button>
      </div>
    </div>
  `;
}

function render() {
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  const views = {
    home: renderHome,
    warehouse: renderWarehouse,
    auction: renderAuction,
    chat: renderChat,
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function bindScreenEvents() {
  const search = document.getElementById("searchInput");
  if (search) {
    search.addEventListener("input", (e) => {
      state.search = e.target.value;
      saveState();
      render();
    });
  }

  document.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.cat;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = BMK_DATA.products.find((x) => x.id === btn.dataset.buy);
      if (!p) return;
      if (state.availableMMK < p.price) {
        alert("Demo balance မလုံလောက်ပါ။ Wallet မှာ Top up လုပ်ပါ။");
        return;
      }
      state.availableMMK -= p.price;
      state.warehouse.unshift({
        title: state.lang === "my" ? p.titleMy : p.titleEn,
        price: p.price,
        emoji: p.emoji
      });
      saveState();
      alert("ဝယ်ယူပြီးပါပြီ! Warehouse ထဲ ရောက်သွားပါပြီ။");
    });
  });

  const bidBtn = document.getElementById("bidBtn");
  if (bidBtn) {
    bidBtn.addEventListener("click", () => {
      const amount = Number(document.getElementById("bidInput").value);
      if (!amount || amount <= state.auction.highestBid) {
        alert(`လက်ရှိ အမြင့်ဆုံး (${formatMMK(state.auction.highestBid)}) ထက် ပိုများတဲ့ ဈေးထည့်ပါ။`);
        return;
      }
      if (state.availableMMK < amount) {
        alert("Available balance မလုံလောက်ပါ။");
        return;
      }
      const prevReserve = state.reservedMMK;
      state.availableMMK += prevReserve;
      state.availableMMK -= amount;
      state.reservedMMK = amount;
      state.auction.highestBid = amount;
      state.auction.bids.push({ user: session.name || "Me", amount });
      saveState();
      render();
    });
  }

  const sendChatBtn = document.getElementById("sendChatBtn");
  if (sendChatBtn) {
    sendChatBtn.addEventListener("click", () => {
      const input = document.getElementById("chatInput");
      const text = input.value.trim();
      if (!text) return;
      state.chats.push({ sender: "Me", text, me: true });
      saveState();
      render();
    });
  }

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "index.html";
    });
  }
}

function openUtilityModal(type) {
  const modal = document.getElementById("utilityModal");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");

  if (type === "wallet") {
    title.textContent = "Demo Wallet (MMK)";
    body.innerHTML = `
      <p class="muted">Demo wallet — virtual balance only. No real money.</p>
      <div class="wallet-banner" style="margin-bottom:12px">
        <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
        <div class="stat-box"><span class="muted">Reserved</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
      </div>
      <button type="button" id="topupBtn" class="btn btn-primary" style="width:100%">Top up +10,000 MMK</button>
    `;
    document.getElementById("topupBtn").onclick = () => {
      state.availableMMK += 10000;
      saveState();
      openUtilityModal("wallet");
      render();
    };
  } else if (type === "notifications") {
    title.textContent = "Notifications";
    state.notifications.forEach((n) => (n.unread = false));
    saveState();
    applyShellPrefs();
    body.innerHTML = state.notifications.map((n) => `<div class="chat-bubble">${n.text}</div>`).join("");
  } else if (type === "settings") {
    title.textContent = "Settings";
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px">
        <button type="button" id="toggleDarkBtn" class="btn btn-outline">Dark Mode: ${state.dark ? "ON" : "OFF"}</button>
        <button type="button" id="toggleLangBtn" class="btn btn-outline">Language: ${state.lang === "my" ? "မြန်မာ" : "English"}</button>
      </div>
    `;
    document.getElementById("toggleDarkBtn").onclick = () => {
      state.dark = !state.dark;
      saveState();
      openUtilityModal("settings");
      render();
    };
    document.getElementById("toggleLangBtn").onclick = () => {
      state.lang = state.lang === "my" ? "en" : "my";
      saveState();
      openUtilityModal("settings");
      render();
    };
  }

  modal.classList.remove("hidden");
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.tab = btn.dataset.tab;
    saveState();
    render();
  });
});

document.querySelectorAll("[data-open-modal]").forEach((btn) => {
  btn.addEventListener("click", () => openUtilityModal(btn.dataset.openModal));
});

document.getElementById("closeModalBtn").addEventListener("click", () => {
  document.getElementById("utilityModal").classList.add("hidden");
});

render();
