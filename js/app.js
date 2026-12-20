const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v2";

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) {
  window.location.replace("index.html");
}

const REACTIONS = {
  like: { icon: "👍", labelMy: "Like", labelEn: "Like" },
  love: { icon: "❤️", labelMy: "Love", labelEn: "Love" },
  haha: { icon: "😂", labelMy: "Haha", labelEn: "Haha" },
  angry: { icon: "😡", labelMy: "Angry", labelEn: "Angry" }
};

function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const defaultState = {
  lang: "my",
  dark: false,
  tab: "home",
  filterType: "all", // all | photo | video
  search: "",
  availableMMK: 500000,
  reservedMMK: 0,
  posts: cloneData(BMK_DATA.posts),
  userReactions: {}, // { [postId]: "like" | "love" | "haha" | "angry" }
  savedIds: [],
  warehouse: [],
  auction: cloneData(BMK_DATA.auction),
  chats: cloneData(BMK_DATA.chats),
  notifications: cloneData(BMK_DATA.notifications)
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) || "{}");
    return { ...cloneData(defaultState), ...saved };
  } catch {
    return cloneData(defaultState);
  }
}

let state = loadState();
let openReactionPostId = null;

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
    home: state.lang === "my" ? "BMK · ပင်မစာမျက်နှာ" : "BMK · Feed",
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: state.lang === "my" ? "စကားပြောရန်" : "Chat",
    account: state.lang === "my" ? "အကောင့်" : "Account"
  };
  document.getElementById("headerTitle").textContent = titles[state.tab] || "BMK";
}

function getTotalReactions(post) {
  const r = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  return (r.like || 0) + (r.love || 0) + (r.haha || 0) + (r.angry || 0);
}

function renderHome() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.posts.filter((p) => {
    const matchType = state.filterType === "all" || p.type === state.filterType;
    const matchSearch =
      !q ||
      p.captionMy.toLowerCase().includes(q) ||
      p.captionEn.toLowerCase().includes(q) ||
      p.seller.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const filters = [
    { key: "all", label: state.lang === "my" ? "အားလုံး" : "All" },
    { key: "photo", label: state.lang === "my" ? "ပုံ (Photo)" : "Photo" },
    { key: "video", label: state.lang === "my" ? "ဗီဒီယို (Video)" : "Video" }
  ];

  return `
    <input
      id="searchInput"
      class="search-box"
      placeholder="${state.lang === "my" ? "စိတ်ကြိုက်ရှာရန် (ပစ္စည်း၊ ရောင်းသူ၊ မြို့၊ အမျိုးအစား)..." : "Search anything (item, seller, city, category)..."}"
      value="${state.search.replace(/"/g, "&quot;")}"
    />
    <div class="chips">
      ${filters.map((f) => `<button type="button" class="chip ${state.filterType === f.key ? "active" : ""}" data-ftype="${f.key}">${f.label}</button>`).join("")}
    </div>
    ${filtered.map((p) => {
      const myReaction = state.userReactions[p.id];
      const activeMeta = myReaction ? REACTIONS[myReaction] : REACTIONS.like;
      const isSaved = state.savedIds.includes(p.id);
      const totalReact = getTotalReactions(p);
      const mediaHtml =
        p.type === "video"
          ? `<video class="fb-media" src="${p.mediaUrl}" poster="${p.posterUrl || ""}" controls playsinline preload="metadata"></video>`
          : `<img class="fb-media" src="${p.mediaUrl}" alt="${p.category}" loading="lazy" />`;

      return `
        <article class="card fb-post" data-post-id="${p.id}">
          <div class="fb-post-head">
            <div class="fb-author-wrap">
              <div class="avatar">${p.seller.slice(0, 2).toUpperCase()}</div>
              <div>
                <strong>${p.seller}</strong>
                <div class="muted">${p.time} · ${p.city} · ${p.privacy}</div>
              </div>
            </div>
            <span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span>
          </div>

          <div class="fb-caption">${state.lang === "my" ? p.captionMy : p.captionEn}</div>

          <div class="fb-price-bar">
            <span class="muted">${p.category}</span>
            <span class="price">${formatMMK(p.price)}</span>
          </div>

          <div class="fb-media-wrap">${mediaHtml}</div>

          <div class="fb-stats">
            <span>👍 ${p.reactions.like} · ❤️ ${p.reactions.love} · 😂 ${p.reactions.haha} · 😡 ${p.reactions.angry} (${totalReact})</span>
            <span>${p.comments.length} comments · ${p.shares} shares</span>
          </div>

          <div class="fb-actions">
            <div class="reaction-picker-wrap">
              <div class="reaction-picker ${openReactionPostId === p.id ? "open" : ""}">
                ${Object.entries(REACTIONS).map(([key, meta]) => `
                  <button type="button" class="reaction-opt" data-react-post="${p.id}" data-react-key="${key}" title="${meta.labelEn}">${meta.icon}</button>
                `).join("")}
              </div>
              <button type="button" class="fb-action-btn ${myReaction ? "active" : ""}" data-toggle-picker="${p.id}" style="width:100%">
                ${activeMeta.icon} ${myReaction ? (state.lang === "my" ? activeMeta.labelMy : activeMeta.labelEn) : "Like"}
              </button>
            </div>
            <button type="button" class="fb-action-btn" data-comment-post="${p.id}">💬 Comment</button>
            <button type="button" class="fb-action-btn" data-share-post="${p.id}">↗️ Share</button>
            <button type="button" class="fb-action-btn ${isSaved ? "active" : ""}" data-save-post="${p.id}">🔖 ${isSaved ? "Saved" : "Save"}</button>
            <button type="button" class="fb-action-btn buy-btn" data-buy-post="${p.id}">🛒 ဝယ်</button>
          </div>
        </article>
      `;
    }).join("") || `<div class="card muted">ရှာဖွေမှုနဲ့ ကိုက်ညီတဲ့ Post မတွေ့ပါ။</div>`}
  `;
}

function renderWarehouse() {
  if (!state.warehouse.length) {
    return `
      <div class="card">
        <h3>${state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse"}</h3>
        <p class="muted">${state.lang === "my" ? "ပင်မစာမျက်နှာမှာ ဝယ်ပြီးရင် ဒီမှာ ပေါ်လာမယ်။" : "Nothing yet — buy something on Home and it appears here."}</p>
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
  const savedPosts = state.posts.filter((p) => state.savedIds.includes(p.id));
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
    <div class="card">
      <strong>Saved Posts (${savedPosts.length})</strong>
      ${savedPosts.map((p) => `<div class="muted" style="margin-top:8px">${p.mediaEmoji} ${state.lang === "my" ? p.captionMy : p.captionEn}</div>`).join("") || `<div class="muted" style="margin-top:6px">Save နှိပ်ထားတဲ့ Post မရှိသေးပါ။</div>`}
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

function openCommentModal(postId) {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = `Comments · ${post.seller}`;
  document.getElementById("modalBody").innerHTML = `
    <div id="commentList">
      ${post.comments.map((c) => `<div class="chat-bubble"><strong>${c.author}:</strong> ${c.text}</div>`).join("") || `<p class="muted">Comment မရှိသေးပါ။</p>`}
    </div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <input id="commentInput" class="input" placeholder="Comment ရေးရန်..." />
      <button type="button" id="addCommentBtn" class="btn btn-accent">Post</button>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("addCommentBtn").onclick = () => {
    const input = document.getElementById("commentInput");
    const text = input.value.trim();
    if (!text) return;
    post.comments.push({ author: session.name || "Me", text });
    saveState();
    openCommentModal(postId);
    render();
  };
}

function bindScreenEvents() {
  const search = document.getElementById("searchInput");
  if (search) {
    search.addEventListener("input", (e) => {
      state.search = e.target.value;
      saveState();
      render();
      const restored = document.getElementById("searchInput");
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });
  }

  document.querySelectorAll("[data-ftype]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filterType = btn.dataset.ftype;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-toggle-picker]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const pid = btn.dataset.togglePicker;
      openReactionPostId = openReactionPostId === pid ? null : pid;
      render();
    });
  });

  document.querySelectorAll("[data-react-post]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const pid = btn.dataset.reactPost;
      const key = btn.dataset.reactKey;
      const post = state.posts.find((p) => p.id === pid);
      if (!post) return;

      const prevKey = state.userReactions[pid];
      if (prevKey && post.reactions[prevKey] > 0) {
        post.reactions[prevKey] -= 1;
      }

      if (prevKey === key) {
        delete state.userReactions[pid];
      } else {
        post.reactions[key] = (post.reactions[key] || 0) + 1;
        state.userReactions[pid] = key;
      }

      openReactionPostId = null;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-comment-post]").forEach((btn) => {
    btn.addEventListener("click", () => openCommentModal(btn.dataset.commentPost));
  });

  document.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const post = state.posts.find((p) => p.id === btn.dataset.sharePost);
      if (!post) return;
      post.shares += 1;
      saveState();
      const shareUrl = `${window.location.origin}${window.location.pathname}#post-${post.id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {}
      render();
      alert("Share link copy လုပ်ပြီးပါပြီ!");
    });
  });

  document.querySelectorAll("[data-save-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.dataset.savePost;
      const idx = state.savedIds.indexOf(pid);
      if (idx >= 0) {
        state.savedIds.splice(idx, 1);
      } else {
        state.savedIds.unshift(pid);
      }
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = state.posts.find((p) => p.id === btn.dataset.buyPost);
      if (!post) return;
      if (state.availableMMK < post.price) {
        alert("Demo balance မလုံလောက်ပါ။ Wallet မှာ Top up လုပ်ပါ။");
        return;
      }
      state.availableMMK -= post.price;
      state.warehouse.unshift({
        title: state.lang === "my" ? post.captionMy : post.captionEn,
        price: post.price,
        emoji: post.mediaEmoji || "📦"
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

document.addEventListener("click", () => {
  if (openReactionPostId) {
    openReactionPostId = null;
    render();
  }
});

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.tab = btn.dataset.tab;
    openReactionPostId = null;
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
