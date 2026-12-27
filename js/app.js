const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v14";
const PREV_STATE_KEYS = ["bmk_state_v13", "bmk_state_v12", "bmk_state_v11", "bmk_state_v10"];
const MAX_VIDEO_SECONDS = 180;
const AUTO_RELEASE_MS = 60 * 60 * 1000; // Delivery ရောက်ပြီး ၁ နာရီအတွင်း Auto-Release
const SELLER_HANDOVER_DEADLINE_MS = 24 * 60 * 60 * 1000; // ရောင်းထွက်ပြီး ၂၄ နာရီအတွင်း Delivery အပ်ရန်
const WITHDRAW_WINDOW_MS = 60 * 60 * 1000;
const AUCTION_DURATION_MS = 24 * 60 * 60 * 1000;
const FEE_RATE = 0.001;
const SELLER_PICKUP_FEE_MMK = 1500;

const BMK_OFFICE_ORIGIN = {
  hub: "BMK Official Office",
  address: "No. 48, Pyay Road, Hlaing Township, Yangon",
  phone: "09-400000000"
};

const DELIVERY_SERVICEABLE_CITIES = [
  "yangon", "mandalay", "nay pyi taw", "bago", "mawlamyine",
  "taunggyi", "pyay", "pathein", "monywa",
  "ရန်ကုန်", "မန္တလေး", "နေပြည်တော်", "ပဲခူး", "မော်လမြိုင်", "တောင်ကြီး", "ပြည်", "ပုသိမ်", "မုံရွာ"
];

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) window.location.replace("index.html");

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80";

const REACTIONS = {
  like: { icon: "👍", labelMy: "Like", labelEn: "Like" },
  love: { icon: "❤️", labelMy: "Love", labelEn: "Love" },
  haha: { icon: "😂", labelMy: "Haha", labelEn: "Haha" },
  angry: { icon: "😡", labelMy: "Angry", labelEn: "Angry" }
};

function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const baseData = typeof BMK_DATA !== "undefined" ? BMK_DATA : {
  sellers: {},
  posts: [],
  auction: {
    id: "featured_lot",
    item: "Demo Auction Item",
    seller: "BMK Official",
    highestBid: 10000,
    highestBidder: "",
    status: "Open",
    endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
    bids: []
  },
  chats: [],
  notifications: []
};

const emptyAddress = () => ({
  recipientName: session?.name || "",
  phone: "",
  city: "Yangon",
  township: "",
  streetAddress: "",
  note: ""
});

const defaultState = {
  lang: "my",
  dark: false,
  tab: "home",
  filterType: "all",
  warehouseFilter: "auto",
  warehouseFolder: "All",
  warehouseCategory: "All",
  search: "",
  availableMMK: 500000,
  reservedMMK: 0,
  escrowMMK: 0,
  sellerWalletMMK: 0,
  bmkPlatformFeeMMK: 0,
  bankPin: "123456",
  userPassword: "password123",
  userAddress: emptyAddress(),
  sellerPickupAddress: emptyAddress(),
  sellers: cloneData(baseData.sellers || {}),
  posts: cloneData(baseData.posts || []),
  soldArchive: [],
  escrowOrders: [],
  userReactions: {},
  commentReactions: {},
  replyReactions: {},
  followedSellers: [],
  savedIds: [],
  warehouse: [],
  boxDraftIds: [],
  auctionLots: [],
  auction: {
    id: "featured_lot",
    item: "Demo Auction Item",
    seller: "BMK Official",
    highestBid: 10000,
    highestBidder: "",
    status: "Open",
    endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
    bids: [],
    ...(baseData.auction || {})
  },
  chatThreads: [
    {
      id: "t_bmk_support",
      name: "BMK Support",
      avatar: DEFAULT_AVATAR,
      online: true,
      messages: (baseData.chats || []).map((m, i) => ({
        id: `m_${i}`,
        sender: m.sender || "BMK Support",
        text: m.text || "",
        me: Boolean(m.me),
        time: "Now"
      }))
    },
    {
      id: "t_seller_demo",
      name: "Ko Kyaw Shop",
      avatar: DEFAULT_AVATAR,
      online: false,
      messages: [
        { id: "m_s1", sender: "Ko Kyaw Shop", text: "မင်္ဂလာပါ ဘာများကူညီပေးရမလဲ?", me: false, time: "10:15 AM" }
      ]
    }
  ],
  activeChatThreadId: null,
  notifications: (baseData.notifications || []).map((n, i) => ({
    id: n.id || `n_init_${i}`,
    text: n.text || "",
    time: n.time || "Earlier",
    unread: Boolean(n.unread),
    targetTab: n.targetTab || "home",
    targetId: n.targetId || ""
  }))
};

function normalizeWarehouseItem(item, index) {
  const purchasedAt = item.purchasedAt || new Date().toISOString();
  const deadline = item.withdrawDeadline || new Date(new Date(purchasedAt).getTime() + WITHDRAW_WINDOW_MS).toISOString();
  return {
    id: item.id || `wh_${Date.now()}_${index}`,
    orderId: item.orderId || "",
    title: item.title || "Item",
    price: Number(item.price || 0),
    emoji: item.emoji || "📦",
    mediaUrl: item.mediaUrl || "",
    seller: item.seller || "BMK Seller",
    city: item.city || "Myanmar",
    category: item.category || "General",
    folder: item.folder || "",
    lockedAction: item.lockedAction || null,
    status: item.status || "In Warehouse",
    purchasedAt,
    withdrawDeadline: deadline,
    storageFeeApplied: Boolean(item.storageFeeApplied),
    storageFeeMMK: Number(item.storageFeeMMK || 0),
    deliveryAddress: item.deliveryAddress || null,
    trackingCode: item.trackingCode || "",
    serviceable: item.serviceable !== false
  };
}

function normalizeLot(lot, index) {
  return {
    id: lot.id || `lot_${Date.now()}_${index}`,
    mode: lot.mode || "single",
    title: lot.title || "Auction Lot",
    seller: lot.seller || "BMK Seller",
    itemsCount: Number(lot.itemsCount || 1),
    secretItems: Array.isArray(lot.secretItems) ? lot.secretItems : [],
    basePrice: Number(lot.basePrice || lot.startPrice || 0),
    startPrice: Number(lot.startPrice || 0),
    highestBid: Number(lot.highestBid || lot.startPrice || 0),
    highestBidder: lot.highestBidder || "",
    status: lot.status || "Open",
    endsAt: lot.endsAt || new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
    bids: Array.isArray(lot.bids) ? lot.bids : [],
    createdAt: lot.createdAt || new Date().toISOString(),
    handoverMode: lot.handoverMode || "pending",
    pickupAddress: lot.pickupAddress || null,
    pickupFeeMMK: Number(lot.pickupFeeMMK || 0)
  };
}

function loadState() {
  try {
    let raw = localStorage.getItem(STATE_KEY);
    if (!raw) {
      for (const k of PREV_STATE_KEYS) {
        const candidate = localStorage.getItem(k);
        if (candidate) { raw = candidate; break; }
      }
    }
    const saved = JSON.parse(raw || "{}");
    const merged = { ...cloneData(defaultState), ...saved };
    merged.userAddress = { ...emptyAddress(), ...(saved.userAddress || {}) };
    merged.sellerPickupAddress = { ...emptyAddress(), ...(saved.sellerPickupAddress || {}) };
    merged.warehouse = (merged.warehouse || []).map(normalizeWarehouseItem);
    merged.auctionLots = (merged.auctionLots || []).map(normalizeLot);
    merged.auction = normalizeLot({ id: "featured_lot", title: merged.auction?.item || "Demo Auction Item", ...(merged.auction || {}) }, 0);
    merged.auction.item = merged.auction.title;
    merged.chatThreads = Array.isArray(saved.chatThreads) && saved.chatThreads.length ? saved.chatThreads : cloneData(defaultState.chatThreads);
    merged.notifications = (merged.notifications || []).map((n, i) => ({
      id: n.id || `n_${i}`,
      text: n.text || "",
      time: n.time || "Earlier",
      unread: Boolean(n.unread),
      targetTab: n.targetTab || "home",
      targetId: n.targetId || ""
    }));
    if (merged.search && /^\+?\d{7,}$/.test(String(merged.search).trim())) merged.search = "";
    return merged;
  } catch {
    return cloneData(defaultState);
  }
}

let state = loadState();
let openReactionPostId = null;
let activeSellerAccount = null;
let activePostThreadId = null;
let activeReplyCommentId = null;
let lastScrollY = window.scrollY;
let searchBarVisible = true;
let accountSubTab = "posts";

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function formatMMK(num) {
  return `${Number(num || 0).toLocaleString()} MMK`;
}

function calcFee01Percent(amount) {
  return Math.max(1, Math.round(Number(amount || 0) * FEE_RATE));
}

function pushNotification(text, targetTab = "home", targetId = "") {
  state.notifications.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    time: "Just now",
    unread: true,
    targetTab,
    targetId
  });
}

function formatDateLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString(state.lang === "my" ? "my-MM" : "en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatCountdown(targetIso) {
  const rem = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(rem / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getNormalizedAddress(kind = "buyer") {
  const src = kind === "seller" ? state.sellerPickupAddress : state.userAddress;
  const addr = src || {};
  return {
    recipientName: addr.recipientName || session?.name || "",
    phone: addr.phone || "",
    city: addr.city || "Yangon",
    township: addr.township || "",
    streetAddress: addr.streetAddress || "",
    note: addr.note || ""
  };
}

function hasSavedDeliveryAddress(addr) {
  return Boolean(addr && addr.recipientName && addr.phone && addr.streetAddress);
}

function isDeliveryServiceable(addr) {
  const hay = `${addr?.city || ""} ${addr?.township || ""}`.trim().toLowerCase();
  if (!hay) return false;
  return DELIVERY_SERVICEABLE_CITIES.some((c) => hay.includes(c));
}

function formatAddressLine(addr) {
  if (!addr || !addr.streetAddress) return "လိပ်စာ မထည့်ရသေးပါ";
  return [addr.recipientName, addr.phone, addr.streetAddress, addr.township, addr.city, addr.note ? `(${addr.note})` : ""]
    .filter(Boolean).join(" · ");
}

function getSellerInfo(name) {
  return state.sellers[name] || { avatarUrl: DEFAULT_AVATAR, bio: "BMK Marketplace seller account.", city: "Myanmar", rating: "4.7 ★", joined: "2025" };
}

function countCommentsAndReplies(post) {
  return (post.comments || []).reduce((sum, c) => sum + 1 + ((c.replies && c.replies.length) || 0), 0);
}

function releaseEscrowToSeller(ord, noteText) {
  if (!ord || ord.status === "Released" || ord.status === "Refunded" || ord.status === "Returned (24h Timeout)") return false;
  const sellerFee = calcFee01Percent(ord.price);
  const pickupFee = Number(ord.pickupFeeMMK || 0);
  const netToSeller = Math.max(0, ord.price - sellerFee - pickupFee);

  state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
  state.sellerWalletMMK = (state.sellerWalletMMK || 0) + netToSeller;
  state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + sellerFee;

  ord.sellerFeeMMK = sellerFee;
  ord.netSellerPayoutMMK = netToSeller;
  ord.status = "Released";
  ord.officialNote = `${noteText} (BMK 0.1%: ${formatMMK(sellerFee)} · Pickup Fee: ${formatMMK(pickupFee)} · ရောင်းသူရငွေ: ${formatMMK(netToSeller)})`;

  pushNotification(`💰 Escrow Released: "${ord.title}" အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီးပါပြီ။`, "delivery", ord.id);
  return true;
}

function processSellerHandoverTimeouts(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt && now >= new Date(ord.sellerHandoverDeadlineAt).getTime()) {
      ord.status = "Returned (24h Timeout)";
      ord.officialNote = "ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် ပစ္စည်းကို ရောင်းသူ Warehouse ထဲ ပြန်ထည့်ပြီး ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";
      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;
      state.warehouse = state.warehouse.filter((w) => w.orderId !== ord.id);
      state.warehouse.unshift(normalizeWarehouseItem({
        orderId: ord.id, title: ord.title, price: ord.price, emoji: ord.emoji || "📦",
        seller: ord.seller, city: "Yangon", category: ord.category || "Returned",
        folder: "Returned (24h)", status: "Returned to Seller Warehouse", purchasedAt: new Date(now).toISOString()
      }, 0));
      pushNotification(`💸 ငွေပြန်အမ်းပြီး: ရောင်းသူက ၂၄ နာရီအတွင်း "${ord.title}" ကို Delivery မအပ်သဖြင့် ${formatMMK(ord.price)} ကို သင့် Wallet ထဲ ပြန်ထည့်ပေးလိုက်ပါပြီ။`, "delivery", ord.id);
      pushNotification(`📦 Warehouse သို့ ပြန်ထည့်ပြီး: ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် "${ord.title}" ကို သင့် Warehouse ထဲ ပြန်ထည့်လိုက်ပါပြီ။`, "warehouse", ord.id);
      changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function processAutoReleases(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (ord.status === "Delivered Pending Auto-Release" && ord.autoReleaseAt && now >= new Date(ord.autoReleaseAt).getTime()) {
      if (releaseEscrowToSeller(ord, "Delivery ရောက်ပြီး ၁ နာရီအတွင်း ဝယ်သူအတည်ပြုချက်/Complain မရှိသဖြင့် ရောင်းသူထံ အလိုလျောက် လွှဲပြီးပါပြီ။")) changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function applyExpiredStorageFees(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.warehouse.forEach((raw, idx) => {
    const item = normalizeWarehouseItem(raw, idx);
    if (item.status === "In Warehouse" && !item.lockedAction && !item.storageFeeApplied && now >= new Date(item.withdrawDeadline).getTime()) {
      const fee = calcFee01Percent(item.price);
      state.availableMMK = Math.max(0, state.availableMMK - fee);
      state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + fee;
      item.storageFeeApplied = true;
      item.storageFeeMMK = fee;
      item.status = "Stored at BMK Office";
      state.warehouse[idx] = item;
      changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function applyShellPrefs() {
  document.body.classList.toggle("dark", state.dark);
  const disputeCount = state.escrowOrders.filter((o) => o.status === "Dispute Review").length;
  const unread = (state.notifications || []).filter((n) => n.unread).length + disputeCount;
  const dot = document.getElementById("notifDot");
  if (dot) { dot.textContent = unread; dot.classList.toggle("hidden", unread === 0); }
  document.querySelectorAll(".nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === state.tab));
  const titles = {
    home: activeSellerAccount ? `${activeSellerAccount} · Account` : (state.lang === "my" ? "BMK · ပင်မစာမျက်နှာ" : "BMK · Feed"),
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    delivery: "Delivery Services",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: "Messenger",
    notifications: state.lang === "my" ? "အသိပေးချက်များ" : "Notifications",
    settings: "Settings & Privacy",
    account: state.lang === "my" ? "အကောင့်" : "Profile"
  };
  const headerTitle = document.getElementById("headerTitle");
  if (headerTitle) headerTitle.textContent = titles[state.tab] || "BMK";
}

function getTotalReactions(post) {
  const r = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  return (r.like || 0) + (r.love || 0) + (r.haha || 0) + (r.angry || 0);
}

function renderPostCard(p, options = {}) {
  const { withInlineComments = false, showAuthorLink = true } = options;
  const myReaction = state.userReactions[p.id];
  const activeMeta = myReaction ? REACTIONS[myReaction] : REACTIONS.like;
  const isSaved = state.savedIds.includes(p.id);
  const totalReact = getTotalReactions(p);
  const totalComments = countCommentsAndReplies(p);
  const sellerInfo = getSellerInfo(p.seller);
  const r = p.reactions || { like: 0, love: 0, haha: 0, angry: 0 };

  const mediaHtml = p.type === "video"
    ? `<video class="fb-media" src="${escapeHtml(p.mediaUrl)}" controls playsinline preload="metadata"></video>`
    : p.mediaUrl
      ? `<img class="fb-media clickable-photo" src="${escapeHtml(p.mediaUrl)}" data-photo-url="${escapeHtml(p.mediaUrl)}" data-photo-name="bmk-${escapeHtml(p.id)}.jpg" alt="${escapeHtml(p.category)}" loading="lazy" />`
      : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`;

  const authorInner = `<img class="avatar-img" src="${escapeHtml(sellerInfo.avatarUrl)}" alt="${escapeHtml(p.seller)}" /><div><strong>${escapeHtml(p.seller)}</strong><div class="muted">${escapeHtml(p.time)} · ${escapeHtml(p.city)}</div></div>`;
  const authorHeadHtml = showAuthorLink ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>` : `<div class="fb-author-wrap">${authorInner}</div>`;

  const commentSectionHtml = withInlineComments ? `
    <div class="comment-section">
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input id="commentInput" class="input" style="margin-bottom:0" placeholder="Comment ရေးရန်..." />
        <button type="button" id="addCommentBtn" class="btn btn-accent">Post</button>
      </div>
      ${(p.comments || []).map((c) => `<div class="comment-item"><strong>${escapeHtml(c.author)}</strong><div>${escapeHtml(c.text)}</div></div>`).join("") || `<p class="muted">Comment မရှိသေးပါ။</p>`}
    </div>` : "";

  return `
    <article class="card fb-post" data-post-id="${p.id}">
      <div class="fb-post-head">${authorHeadHtml}<span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span></div>
      <div class="fb-caption">${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>
      <div class="fb-price-bar"><span class="muted">${escapeHtml(p.category)}</span><span class="price">${formatMMK(p.price)}</span></div>
      <div class="fb-media-wrap">${mediaHtml}</div>
      <div class="fb-stats"><span>👍 ${r.like || 0} · ❤️ ${r.love || 0} (${totalReact})</span><span>${totalComments} comments · ${p.shares || 0} shares</span></div>
      <div class="fb-actions">
        <button type="button" class="fb-action-btn ${myReaction ? "active" : ""}" data-react-post="${p.id}" data-react-key="like">${activeMeta.icon} Like</button>
        <button type="button" class="fb-action-btn ${withInlineComments ? "active" : ""}" data-comment-post="${p.id}">💬 Comment</button>
        <button type="button" class="fb-action-btn" data-share-post="${p.id}">↗️ Share</button>
        <button type="button" class="fb-action-btn ${isSaved ? "active" : ""}" data-save-post="${p.id}">🔖 ${isSaved ? "Saved" : "Save"}</button>
        <button type="button" class="fb-action-btn buy-btn" data-buy-post="${p.id}">🛒 ဝယ်</button>
      </div>
      ${commentSectionHtml}
    </article>`;
}

function renderHome() {
  if (activeSellerAccount) {
    const posts = state.posts.filter((p) => p.seller === activeSellerAccount && !p.sold);
    return `<button type="button" id="backToFeedFromAccountBtn" class="btn btn-outline" style="margin-bottom:10px">← Newsfeed</button>${posts.map((p) => renderPostCard(p, { showAuthorLink: false })).join("")}`;
  }
  if (activePostThreadId) {
    const post = state.posts.find((p) => p.id === activePostThreadId && !p.sold);
    if (post) return `<button type="button" id="backToFeedBtn" class="btn btn-outline" style="margin-bottom:10px">← Newsfeed</button>${renderPostCard(post, { withInlineComments: true })}`;
    activePostThreadId = null;
  }
  const q = state.search.trim().toLowerCase();
  const filtered = state.posts.filter((p) => !p.sold && (state.filterType === "all" || p.type === state.filterType) && (!q || (p.captionMy || "").toLowerCase().includes(q) || (p.seller || "").toLowerCase().includes(q)));
  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}">
      <input id="searchInput" name="bmk_feed_search" type="search" class="search-box" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="စိတ်ကြိုက်ရှာရန်..." value="${escapeHtml(state.search)}" />
    </div>
    <div class="card create-post-trigger">
      <img class="avatar-img" src="${escapeHtml(getSellerInfo(session.name).avatarUrl)}" alt="Me" />
      <button type="button" id="openCreatePostBtn" class="create-post-btn">ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) တင်ရန်...</button>
    </div>
    <div class="chips">
      ${["all", "photo", "video"].map((k) => `<button type="button" class="chip ${state.filterType === k ? "active" : ""}" data-ftype="${k}">${k.toUpperCase()}</button>`).join("")}
    </div>
    ${filtered.map((p) => renderPostCard(p)).join("") || `<div class="card muted">Post မရှိသေးပါ။</div>`}
  `;
}

function renderWarehouse() {
  const items = state.warehouse.map(normalizeWarehouseItem).filter((i) => !["Listed Resell", "In Auction", "In Box Auction"].includes(i.status));
  return `
    <div class="card box-draft-banner" style="border-left:4px solid #d97706">
      <strong>📢 Warehouse အသိပေးစာ (0.1% ထိန်းသိမ်းခ)</strong>
      <div class="muted" style="margin-top:4px">နောက်မှ <strong>BMK ရုံးမှ ထုတ်ယူပါက</strong> ထိန်းသိမ်းခ <strong>0.1%</strong> ကို App သို့ ပေးဆောင်ရမည်။</div>
    </div>
    ${items.map((item) => `
      <article class="card card-row">
        <div class="thumb">${escapeHtml(item.emoji)}</div>
        <div style="flex:1">
          <strong>${escapeHtml(item.title)}</strong>
          <div class="price">${formatMMK(item.price)}</div>
          <div class="warehouse-item-meta"><span class="status-badge">${escapeHtml(item.status)}</span></div>
          <div class="warehouse-action-grid">
            <button type="button" class="wh-act-btn accent" data-wh-resell="${escapeHtml(item.id)}">ပြန်ရောင်းမည်</button>
            <button type="button" class="wh-act-btn primary" data-wh-auction="${escapeHtml(item.id)}">လေလံတင်မယ်</button>
          </div>
        </div>
      </article>
    `).join("") || `<div class="card muted">Warehouse ထဲမှာ ပစ္စည်းမရှိပါ။</div>`}
  `;
}

function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  return `
    <div class="card"><h3 style="margin:0">🚚 Delivery Services</h3><div class="muted">ရောင်းသူ ၂၄ နာရီအတွင်း Delivery အပ်ရမည် · ဝယ်သူလက်ခံမနှိပ်ပါက ၁ နာရီအတွင်း Auto-Release</div></div>
    ${state.escrowOrders.map((ord) => {
      const isSeller = ord.seller === me;
      const isBuyer = ord.buyer === me;
      const isPendingAuto = ord.status === "Delivered Pending Auto-Release";
      return `
        <article class="card">
          <div class="card-row">
            <div><strong>${escapeHtml(ord.title)}</strong><div class="muted">${escapeHtml(ord.seller)} → ${escapeHtml(ord.buyer)}</div><div class="price">${formatMMK(ord.price)}</div></div>
            <span class="status-badge ${ord.status === "Released" ? "done" : ord.status.includes("Returned") ? "dispute" : "courier"}">${escapeHtml(ord.status)}</span>
          </div>
          ${ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt ? `<div class="status-badge courier" style="margin-top:8px">⏱️ 24h Handover: <span data-handover-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerHandoverDeadlineAt)}</span></div>` : ""}
          ${isPendingAuto && ord.autoReleaseAt ? `<div class="status-badge courier" style="margin-top:8px">⏱️ 1h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></div>` : ""}
          <div class="muted" style="margin-top:6px">Pickup: ${escapeHtml(ord.pickupLabel || "-")} → Dropoff: ${escapeHtml(ord.dropoffLabel || "BMK Office")}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
            ${isSeller && ord.status === "Escrow Held" ? `<button type="button" class="btn btn-outline" data-seller-drop="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်မည်</button><button type="button" class="btn btn-accent" data-seller-pickup="${escapeHtml(ord.id)}">🚚 Delivery ကလာယူမည်</button>` : ""}
            ${ord.status === "Pending Courier Verification" ? `<button type="button" class="mini-react-btn active" data-mark-delivered="${escapeHtml(ord.id)}">📦 Delivery ရောက်ပြီ (1h)</button>` : ""}
            ${isBuyer && (isPendingAuto || ord.status === "Escrow Held") ? `<button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}">✓ လက်ခံရရှိပြီး</button><button type="button" class="mini-react-btn" data-escrow-complain="${escapeHtml(ord.id)}">⚠️ Complain</button>` : ""}
          </div>
        </article>`;
    }).join("") || `<div class="card muted">Order မရှိသေးပါ။</div>`}
  `;
}

function renderAuction() {
  return `
    <div class="card"><strong>🔨 Active Auctions (${state.auctionLots.length})</strong></div>
    ${state.auctionLots.map((lot) => `<div class="card"><strong>${escapeHtml(lot.title)}</strong><div class="price">${formatMMK(lot.highestBid)}</div><div class="muted">${escapeHtml(lot.status)}</div></div>`).join("") || `<div class="card muted">လေလံမရှိသေးပါ။</div>`}
  `;
}

function renderChat() {
  if (!state.activeChatThreadId) {
    return `<div class="card">${state.chatThreads.map((t) => {
      const last = t.messages[t.messages.length - 1];
      return `<button type="button" class="fb-author-wrap" data-open-thread="${escapeHtml(t.id)}" style="width:100%;padding:10px 4px;border-bottom:1px solid #e5e7eb"><img class="avatar-img" src="${escapeHtml(t.avatar)}" alt="" /><div style="flex:1"><strong>${escapeHtml(t.name)}</strong><div class="muted">${escapeHtml(last ? last.text : "")}</div></div></button>`;
    }).join("")}</div>`;
  }
  const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId) || state.chatThreads[0];
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="display:flex;align-items:center;gap:10px;padding:10px;border-bottom:1px solid #e5e7eb"><button type="button" id="backToChatListBtn" class="btn btn-outline">←</button><strong>${escapeHtml(thread.name)}</strong></div>
      <div style="padding:12px;min-height:220px;display:flex;flex-direction:column;gap:8px">${thread.messages.map((m) => `<div style="align-self:${m.me ? "flex-end" : "flex-start"};padding:8px 12px;border-radius:18px;background:${m.me ? "#0084ff" : "#e4e6eb"};color:${m.me ? "#fff" : "#050505"}">${escapeHtml(m.text)}</div>`).join("")}</div>
      <div style="display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb"><input id="chatInput" class="input" style="margin-bottom:0" placeholder="Message..." /><button type="button" id="sendChatBtn" class="btn btn-primary">Send</button></div>
    </div>`;
}

function renderNotificationsPage() {
  return `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center"><strong>🔔 Notifications</strong><button type="button" id="markAllReadBtn" class="mini-react-btn">ဖတ်ပြီးမှတ်မည်</button></div>
    ${state.notifications.map((n) => `<button type="button" class="card" data-open-notif="${escapeHtml(n.id)}" style="width:100%;text-align:left;cursor:pointer;border-left:${n.unread ? "4px solid #1877f2" : "1px solid #e5e7eb"}"><div>${escapeHtml(n.text)}</div><div class="muted">${escapeHtml(n.time)} →</div></button>`).join("") || `<div class="card muted">Notification မရှိပါ။</div>`}
  `;
}

function renderSettingsPage() {
  return `
    <div class="card"><button type="button" id="backToAccountFromSettings" class="btn btn-outline">← Account</button><h3 style="margin:8px 0 0">⚙️ Settings</h3></div>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <button type="button" id="toggleDarkBtn" class="btn btn-outline">Dark Mode: ${state.dark ? "On" : "Off"}</button>
      <button type="button" id="toggleLangBtn" class="btn btn-outline">Language: ${state.lang.toUpperCase()}</button>
      <input id="oldPassInput" type="password" class="input" placeholder="လက်ရှိ Password" style="margin-bottom:0" />
      <input id="newPassInput" type="password" class="input" placeholder="Password အသစ်" style="margin-bottom:0" />
      <button type="button" id="changePassBtn" class="btn btn-accent">Password ပြောင်းမည်</button>
      <button type="button" id="logoutBtn" class="btn btn-primary">Log out</button>
    </div>`;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="height:105px;background:linear-gradient(135deg,#1877f2,#42b72a)"></div>
      <div style="padding:0 16px 16px;margin-top:-36px">
        <img class="avatar-img lg" src="${escapeHtml(getSellerInfo(me).avatarUrl)}" alt="" style="border:3px solid #fff;width:74px;height:74px" />
        <h3 style="margin:6px 0 2px">${escapeHtml(me)}</h3>
        <div class="muted">Earnings: <strong class="price">${formatMMK(state.sellerWalletMMK)}</strong></div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" id="openSettingsPageBtn" class="btn btn-primary" style="flex:1">⚙️ Settings</button>
          <button type="button" id="editAccountAddressBtn" class="btn btn-outline" style="flex:1">📍 Address</button>
        </div>
      </div>
    </div>
    <div class="chips">
      <button type="button" class="chip ${accountSubTab === "posts" ? "active" : ""}" data-acc-sub="posts">Posts (${myPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "sold" ? "active" : ""}" data-acc-sub="sold">Sold (${mySold.length})</button>
    </div>
    ${accountSubTab === "sold" ? mySold.map((s) => `<div class="card"><strong>${escapeHtml(s.title)}</strong> · ${formatMMK(s.price)}</div>`).join("") : myPosts.map((p) => `<div class="card"><strong>${escapeHtml(p.captionMy)}</strong> · ${formatMMK(p.price)}</div>`).join("")}
  `;
}

function render() {
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  if (!container) return;
  const views = { home: renderHome, warehouse: renderWarehouse, delivery: renderDeliveryPage, auction: renderAuction, chat: renderChat, notifications: renderNotificationsPage, settings: renderSettingsPage, account: renderAccount };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function openAddressModal(kind = "buyer", onSaved = null) {
  const saved = getNormalizedAddress(kind);
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = kind === "seller" ? "Delivery လာယူမည့် လိပ်စာ" : "Delivery လိပ်စာ";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(saved.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(saved.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့" value="${escapeHtml(saved.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(saved.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လိပ်စာအပြည့်အစုံ">${escapeHtml(saved.streetAddress)}</textarea>
    <button type="button" id="saveAccountAddrBtn" class="btn btn-accent" style="width:100%">သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("saveAccountAddrBtn").onclick = () => {
    const next = {
      recipientName: document.getElementById("addrRecipient").value.trim(),
      phone: document.getElementById("addrPhone").value.trim(),
      city: document.getElementById("addrCity").value.trim() || "Yangon",
      township: document.getElementById("addrTownship").value.trim(),
      streetAddress: document.getElementById("addrStreet").value.trim(),
      note: ""
    };
    if (!next.recipientName || !next.phone || !next.streetAddress) return alert("လိပ်စာအပြည့်အစုံ ဖြည့်ပါ။");
    if (kind === "seller") state.sellerPickupAddress = next; else state.userAddress = next;
    saveState();
    modal.classList.add("hidden");
    if (typeof onSaved === "function") onSaved(next); else render();
  };
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((p) => p.id === postId && !p.sold);
  if (!post || state.availableMMK < post.price) return alert("Balance မလုံလောက်ပါ။");
  const nowMs = Date.now();
  const orderId = `esc_${nowMs}`;
  const titleText = state.lang === "my" ? post.captionMy : post.captionEn;

  state.availableMMK -= post.price;
  state.escrowMMK += post.price;
  post.sold = true; // ဝယ်လိုက်တဲ့ post တစ်ခုတည်းသာ ပျောက်မည် (search bar မထိပါ)

  state.soldArchive.unshift({ id: `sold_${nowMs}`, postId: post.id, seller: post.seller, buyer: session.name || "Demo Member", title: titleText, price: post.price, soldAt: new Date(nowMs).toISOString() });
  state.escrowOrders.unshift({
    id: orderId, postId: post.id, buyer: session.name || "Demo Member", seller: post.seller,
    title: titleText, price: post.price, emoji: post.mediaEmoji || "📦", category: post.category || "General",
    status: "Escrow Held", sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
    pickupLabel: "Pending", dropoffLabel: "BMK Office", serviceable: true
  });
  state.warehouse.unshift(normalizeWarehouseItem({ orderId, title: titleText, price: post.price, emoji: post.mediaEmoji || "📦", seller: post.seller, category: post.category || "General", status: "In Warehouse", purchasedAt: new Date(nowMs).toISOString() }, 0));

  pushNotification(`⏳ "${titleText}" ကို ဝယ်ပြီးပါပြီ။ ရောင်းသူ ၂၄ နာရီအတွင်း မပို့ရင် ငွေပြန်အမ်းပါမည်။`, "delivery", orderId);
  pushNotification(`📦 "${titleText}" ရောင်းထွက်သွားပါပြီ။ ၂၄ နာရီအတွင်း မအပ်ရင် Warehouse ထဲ ပြန်ထည့်ပါမည်။`, "delivery", orderId);
  saveState();
  render();
}

function bindScreenEvents() {
  const searchInput = document.getElementById("searchInput");
  if (searchInput) searchInput.oninput = (e) => { state.search = e.target.value; saveState(); render(); };
  document.querySelectorAll("[data-ftype]").forEach((b) => (b.onclick = () => { state.filterType = b.dataset.ftype; saveState(); render(); }));
  document.querySelectorAll("[data-open-seller]").forEach((b) => (b.onclick = () => { activeSellerAccount = b.dataset.openSeller; render(); }));
  const backAccFeed = document.getElementById("backToFeedFromAccountBtn");
  if (backAccFeed) backAccFeed.onclick = () => { activeSellerAccount = null; render(); };
  const backThread = document.getElementById("backToFeedBtn");
  if (backThread) backThread.onclick = () => { activePostThreadId = null; render(); };
  document.querySelectorAll("[data-comment-post]").forEach((b) => (b.onclick = () => { activePostThreadId = activePostThreadId === b.dataset.commentPost ? null : b.dataset.commentPost; render(); }));
  document.querySelectorAll("[data-buy-post]").forEach((b) => (b.onclick = () => openBuyConfirmModal(b.dataset.buyPost)));
  document.querySelectorAll("[data-seller-drop]").forEach((b) => (b.onclick = () => { const o = state.escrowOrders.find((x) => x.id === b.dataset.sellerDrop); if (o) { o.status = "Pending Courier Verification"; o.pickupLabel = "ကိုယ်တိုင်သွားအပ်ပြီး"; saveState(); render(); } }));
  document.querySelectorAll("[data-seller-pickup]").forEach((b) => (b.onclick = () => { const o = state.escrowOrders.find((x) => x.id === b.dataset.sellerPickup); if (o) openAddressModal("seller", (addr) => { o.serviceable = isDeliveryServiceable(addr); o.pickupLabel = formatAddressLine(addr); o.pickupFeeMMK = SELLER_PICKUP_FEE_MMK; o.status = o.serviceable ? "Pending Courier Verification" : "Delivery Unavailable"; saveState(); render(); }); }));
  document.querySelectorAll("[data-mark-delivered]").forEach((b) => (b.onclick = () => { const o = state.escrowOrders.find((x) => x.id === b.dataset.markDelivered); if (o) { o.status = "Delivered Pending Auto-Release"; o.autoReleaseAt = new Date(Date.now() + AUTO_RELEASE_MS).toISOString(); pushNotification(`📦 "${o.title}" ရောက်ပါပြီ။ ၁ နာရီအတွင်း လက်ခံမနှိပ်ရင် ရောင်းသူထံ အလိုလျောက်ငွေလွှဲပါမည်။`, "delivery", o.id); saveState(); render(); } }));
  document.querySelectorAll("[data-escrow-confirm]").forEach((b) => (b.onclick = () => { const o = state.escrowOrders.find((x) => x.id === b.dataset.escrowConfirm); if (o) { releaseEscrowToSeller(o, "ဝယ်သူအတည်ပြုပြီး"); saveState(); render(); } }));
  document.querySelectorAll("[data-open-thread]").forEach((b) => (b.onclick = () => { state.activeChatThreadId = b.dataset.openThread; saveState(); render(); }));
  const backChat = document.getElementById("backToChatListBtn");
  if (backChat) backChat.onclick = () => { state.activeChatThreadId = null; saveState(); render(); };
  const sendChat = document.getElementById("sendChatBtn");
  if (sendChat) sendChat.onclick = () => { const inp = document.getElementById("chatInput"); const t = state.chatThreads.find((x) => x.id === state.activeChatThreadId); if (inp?.value.trim() && t) { t.messages.push({ id: `m_${Date.now()}`, sender: session.name || "Me", text: inp.value.trim(), me: true, time: "Now" }); saveState(); render(); } };
  document.querySelectorAll("[data-open-notif]").forEach((b) => (b.onclick = () => { const n = state.notifications.find((x) => x.id === b.dataset.openNotif); if (n) { n.unread = false; state.tab = n.targetTab || "home"; saveState(); render(); } }));
  const markRead = document.getElementById("markAllReadBtn");
  if (markRead) markRead.onclick = () => { state.notifications.forEach((n) => (n.unread = false)); saveState(); render(); };
  document.querySelectorAll("[data-acc-sub]").forEach((b) => (b.onclick = () => { accountSubTab = b.dataset.accSub; render(); }));
  const openSet = document.getElementById("openSettingsPageBtn");
  if (openSet) openSet.onclick = () => { state.tab = "settings"; saveState(); render(); };
  const backSet = document.getElementById("backToAccountFromSettings");
  if (backSet) backSet.onclick = () => { state.tab = "account"; saveState(); render(); };
  const editAddr = document.getElementById("editAccountAddressBtn");
  if (editAddr) editAddr.onclick = () => openAddressModal("buyer");
  const darkBtn = document.getElementById("toggleDarkBtn");
  if (darkBtn) darkBtn.onclick = () => { state.dark = !state.dark; saveState(); render(); };
  const langBtn = document.getElementById("toggleLangBtn");
  if (langBtn) langBtn.onclick = () => { state.lang = state.lang === "my" ? "en" : "my"; saveState(); render(); };
  const passBtn = document.getElementById("changePassBtn");
  if (passBtn) passBtn.onclick = () => { const o = document.getElementById("oldPassInput").value; const n = document.getElementById("newPassInput").value; if (o !== state.userPassword || n.length < 6) return alert("Password မမှန်ပါ။"); state.userPassword = n; saveState(); alert("ပြောင်းပြီးပါပြီ။"); };
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.onclick = () => { localStorage.removeItem(SESSION_KEY); window.location.replace("index.html"); };
}

document.querySelectorAll(".nav-item").forEach((b) => (b.onclick = () => { state.tab = b.dataset.tab; activeSellerAccount = null; activePostThreadId = null; saveState(); render(); }));
const notifBtn = document.getElementById("notifBtn");
if (notifBtn) notifBtn.onclick = () => { state.tab = "notifications"; saveState(); render(); };
const closeModalBtn = document.getElementById("closeModalBtn");
if (closeModalBtn) closeModalBtn.onclick = () => document.getElementById("utilityModal").classList.add("hidden");

setInterval(() => {
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  document.querySelectorAll("[data-handover-timer]").forEach((el) => { const o = state.escrowOrders.find((x) => x.id === el.dataset.handoverTimer); if (o?.sellerHandoverDeadlineAt) el.textContent = formatCountdown(o.sellerHandoverDeadlineAt); });
  document.querySelectorAll("[data-countdown-id]").forEach((el) => { const o = state.escrowOrders.find((x) => x.id === el.dataset.countdownId); if (o?.autoReleaseAt) el.textContent = formatCountdown(o.autoReleaseAt); });
}, 1000);

render();
