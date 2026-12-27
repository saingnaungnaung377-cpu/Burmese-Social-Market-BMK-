const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v13";
const PREV_STATE_KEYS = ["bmk_state_v12", "bmk_state_v11", "bmk_state_v10"];
const MAX_VIDEO_SECONDS = 180;
const AUTO_RELEASE_MS = 60 * 60 * 1000; // ၁ နာရီအတွင်း Auto-Release
const SELLER_HANDOVER_DEADLINE_MS = 24 * 60 * 60 * 1000; // ၂၄ နာရီအတွင်း Delivery အပ်ရန်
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
    merged.chatThreads = Array.isArray(saved.chatThreads) && saved.chatThreads.length
      ? saved.chatThreads
      : cloneData(defaultState.chatThreads);
    merged.notifications = (merged.notifications || []).map((n, i) => ({
      id: n.id || `n_${i}`,
      text: n.text || "",
      time: n.time || "Earlier",
      unread: Boolean(n.unread),
      targetTab: n.targetTab || "home",
      targetId: n.targetId || ""
    }));
    // Search bar ထဲ ဖုန်းနံပါတ်ဟောင်း ကပ်ကျန်နေရင် ရှင်းပစ်ရန်
    if (merged.search && /^\+?\d{7,}$/.test(String(merged.search).trim())) {
      merged.search = "";
    }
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
  return state.sellers[name] || {
    avatarUrl: DEFAULT_AVATAR,
    bio: "BMK Marketplace Member",
    city: "Myanmar",
    rating: "4.8 ★",
    joined: "2025"
  };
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

  pushNotification(
    `💰 Escrow Released: "${ord.title}" အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီးပါပြီ။`,
    "delivery",
    ord.id
  );
  return true;
}

// ၂၄ နာရီအတွင်း ရောင်းသူ delivery မအပ်ရင် Auto-Return + Refund
function processSellerHandoverTimeouts(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  state.escrowOrders.forEach((ord) => {
    if (
      ord.status === "Escrow Held" &&
      ord.sellerHandoverDeadlineAt &&
      now >= new Date(ord.sellerHandoverDeadlineAt).getTime()
    ) {
      ord.status = "Returned (24h Timeout)";
      ord.officialNote = "ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် ပစ္စည်းကို ရောင်းသူ Warehouse ထဲ ပြန်ထည့်ပြီး ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";

      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;

      // ဝယ်သူ Warehouse ထဲက ပစ္စည်းကို ဖယ်ပြီး ရောင်းသူ Warehouse ထဲ ပြန်ထည့်
      state.warehouse = state.warehouse.filter((w) => w.orderId !== ord.id);
      state.warehouse.unshift(
        normalizeWarehouseItem({
          orderId: ord.id,
          title: ord.title,
          price: ord.price,
          emoji: ord.emoji || "📦",
          seller: ord.seller,
          city: "Yangon",
          category: ord.category || "Returned",
          folder: "Returned (24h)",
          status: "Returned to Seller Warehouse",
          purchasedAt: new Date(now).toISOString()
        }, 0)
      );

      pushNotification(
        `💸 ငွေပြန်အမ်းပြီး: ရောင်းသူက ၂၄ နာရီအတွင်း "${ord.title}" ကို Delivery မအပ်သဖြင့် ${formatMMK(ord.price)} ကို သင့် Wallet ထဲ ပြန်ထည့်ပေးလိုက်ပါပြီ။`,
        "delivery",
        ord.id
      );
      pushNotification(
        `📦 Warehouse သို့ ပြန်ထည့်ပြီး: ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် "${ord.title}" ကို သင့် Warehouse ထဲ ပြန်ထည့်လိုက်ပါပြီ။`,
        "warehouse",
        ord.id
      );
      changed = true;
    }
  });

  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

// Delivery ရောက်ပြီး ၁ နာရီအတွင်း လက်ခံမနှိပ်/complain မတက်ရင် Auto-Release
function processAutoReleases(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (
      ord.status === "Delivered Pending Auto-Release" &&
      ord.autoReleaseAt &&
      now >= new Date(ord.autoReleaseAt).getTime()
    ) {
      if (
        releaseEscrowToSeller(
          ord,
          "Delivery ရောက်ပြီး ၁ နာရီအတွင်း ဝယ်သူလက်ခံအတည်ပြုချက်/Complain မရှိသဖြင့် ရောင်းသူထံ အလိုလျောက် လွှဲပြီးပါပြီ။"
        )
      ) {
        changed = true;
      }
    }
  });
  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

function applyExpiredStorageFees(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.warehouse.forEach((raw, idx) => {
    const item = normalizeWarehouseItem(raw, idx);
    if (
      item.status === "In Warehouse" &&
      !item.lockedAction &&
      !item.storageFeeApplied &&
      now >= new Date(item.withdrawDeadline).getTime()
    ) {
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
  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

function applyShellPrefs() {
  document.body.classList.toggle("dark", state.dark);
  const disputeCount = state.escrowOrders.filter((o) => o.status === "Dispute Review").length;
  const unread = (state.notifications || []).filter((n) => n.unread).length + disputeCount;
  const dot = document.getElementById("notifDot");
  if (dot) {
    dot.textContent = unread;
    dot.classList.toggle("hidden", unread === 0);
  }
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.tab);
  });
  const titles = {
    home: state.lang === "my" ? "BMK · ပင်မစာမျက်နှာ" : "BMK · Feed",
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

function renderHome() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.posts.filter((p) => {
    if (p.sold) return false;
    const matchType = state.filterType === "all" || p.type === state.filterType;
    const matchSearch =
      !q ||
      (p.captionMy || "").toLowerCase().includes(q) ||
      (p.captionEn || "").toLowerCase().includes(q) ||
      (p.seller || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}">
      <input
        id="searchInput"
        name="bmk_feed_search"
        type="search"
        class="search-box"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        placeholder="${state.lang === "my" ? "စိတ်ကြိုက်ရှာရန်..." : "Search anything..."}"
        value="${escapeHtml(state.search)}"
      />
    </div>
    <div class="chips">
      <button type="button" class="chip ${state.filterType === "all" ? "active" : ""}" data-ftype="all">အားလုံး</button>
      <button type="button" class="chip ${state.filterType === "photo" ? "active" : ""}" data-ftype="photo">ပုံ (Photo)</button>
      <button type="button" class="chip ${state.filterType === "video" ? "active" : ""}" data-ftype="video">ဗီဒီယို (Video)</button>
    </div>
    ${
      filtered.map((p) => `
        <article class="card fb-post">
          <div class="fb-post-head">
            <div class="fb-author-wrap">
              <img class="avatar-img" src="${escapeHtml(getSellerInfo(p.seller).avatarUrl)}" alt="${escapeHtml(p.seller)}" />
              <div>
                <strong>${escapeHtml(p.seller)}</strong>
                <div class="muted">${escapeHtml(p.time || "Now")} · ${escapeHtml(p.city || "Myanmar")}</div>
              </div>
            </div>
            <span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span>
          </div>
          <div class="fb-caption">${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>
          <div class="fb-price-bar">
            <span class="muted">${escapeHtml(p.category || "General")}</span>
            <span class="price">${formatMMK(p.price)}</span>
          </div>
          <div class="fb-media-wrap">
            ${p.mediaUrl ? `<img class="fb-media" src="${escapeHtml(p.mediaUrl)}" alt="" />` : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`}
          </div>
          <div class="fb-actions">
            <button type="button" class="fb-action-btn buy-btn" data-buy-post="${escapeHtml(p.id)}" style="width:100%">🛒 ဝယ်မည်</button>
          </div>
        </article>
      `).join("") || `<div class="card muted">Post မရှိသေးပါ။</div>`
    }
  `;
}

function renderWarehouse() {
  const items = state.warehouse.map(normalizeWarehouseItem);
  return `
    <div class="card box-draft-banner" style="border-left:4px solid #d97706">
      <strong>📢 Warehouse အသိပေးစာ (0.1% ထိန်းသိမ်းခ)</strong>
      <div class="muted" style="margin-top:4px">
        နောက်မှ <strong>BMK ရုံးမှ ထုတ်ယူပါက</strong> ထိန်းသိမ်းခ <strong>0.1%</strong> ကို App သို့ ပေးဆောင်ရမည်။
      </div>
    </div>
    ${
      items.map((item) => `
        <article class="card card-row">
          <div class="thumb">${escapeHtml(item.emoji)}</div>
          <div style="flex:1">
            <strong>${escapeHtml(item.title)}</strong>
            <div class="price">${formatMMK(item.price)}</div>
            <div class="warehouse-item-meta">
              <span class="status-badge">${escapeHtml(item.status)}</span>
              ${item.storageFeeApplied ? `<span class="status-badge dispute">0.1% Fee: ${formatMMK(item.storageFeeMMK)}</span>` : ""}
            </div>
          </div>
        </article>
      `).join("") || `<div class="card muted">Warehouse ထဲမှာ ပစ္စည်းမရှိပါ။</div>`
    }
  `;
}

function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  const orders = state.escrowOrders || [];

  return `
    <div class="card">
      <h3 style="margin:0">🚚 Delivery Services</h3>
      <div class="muted" style="margin-top:4px">
        ရောင်းသူသည် <strong>၂၄ နာရီအတွင်း</strong> Delivery အပ်ရမည်။ Delivery ရောက်ပြီး <strong>၁ နာရီအတွင်း</strong> ဝယ်သူလက်ခံအတည်မပြု/complain မတက်ပါက ရောင်းသူထံ ငွေအလိုလျောက်လွှဲမည်။
      </div>
    </div>
    ${
      orders.map((ord) => {
        const isSeller = ord.seller === me;
        const isBuyer = ord.buyer === me;
        const isUnavailable = ord.serviceable === false || ord.status === "Delivery Unavailable";
        const isPendingAuto = ord.status === "Delivered Pending Auto-Release";

        return `
          <article class="card">
            <div class="card-row">
              <div>
                <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                <div class="muted">Seller: ${escapeHtml(ord.seller)} → Buyer: ${escapeHtml(ord.buyer)}</div>
                <div class="price">${formatMMK(ord.price)}</div>
              </div>
              <span class="status-badge ${isUnavailable ? "dispute" : ord.status === "Released" ? "done" : "courier"}">${escapeHtml(ord.status)}</span>
            </div>

            ${isUnavailable ? `<div class="error-text" style="margin-top:8px">⚠️ ဤလိပ်စာ/ဒေသသို့ Delivery ဝန်ဆောင်မှု မရနိုင်ပါ။</div>` : ""}

            ${ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt ? `
              <div class="status-badge courier" style="display:inline-block;margin-top:8px">
                ⏱️ ရောင်းသူအပ်ရန်ကျန်ချိန် (24h): <span data-handover-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerHandoverDeadlineAt)}</span>
              </div>
            ` : ""}

            ${isPendingAuto && ord.autoReleaseAt ? `
              <div class="status-badge courier" style="display:inline-block;margin-top:8px">
                ⏱️ 1h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span>
              </div>
            ` : ""}

            <div class="checkout-summary" style="margin-top:8px">
              <div class="checkout-row"><span class="muted">📥 Pickup</span><strong>${escapeHtml(ord.pickupLabel || "Pending")}</strong></div>
              <div class="checkout-row"><span class="muted">📤 Dropoff</span><strong>${escapeHtml(ord.dropoffLabel || "BMK Office")}</strong></div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
              ${isSeller && ord.status === "Escrow Held" ? `
                <button type="button" class="btn btn-outline" data-seller-drop="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်မည်</button>
                <button type="button" class="btn btn-accent" data-seller-pickup="${escapeHtml(ord.id)}">🚚 Delivery ကလာယူမည်</button>
              ` : ""}
              ${ord.status === "Pending Courier Verification" ? `
                <button type="button" class="mini-react-btn active" data-mark-delivered="${escapeHtml(ord.id)}">📦 Delivery ရောက်ပြီ (1h Timer စမည်)</button>
              ` : ""}
              ${isBuyer && (isPendingAuto || ord.status === "Escrow Held") ? `
                <button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}">✓ လက်ခံရရှိပြီး</button>
                <button type="button" class="mini-react-btn" data-escrow-complain="${escapeHtml(ord.id)}">⚠️ Complain တက်မည်</button>
              ` : ""}
            </div>
          </article>
        `;
      }).join("") || `<div class="card muted">Delivery Order မရှိသေးပါ။</div>`
    }
  `;
}

// Messenger-style Chat
function renderChat() {
  if (!state.activeChatThreadId) {
    return `
      <div class="card" style="padding:8px 12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong style="font-size:16px">Chats</strong>
          <span class="muted">Messenger</span>
        </div>
        ${state.chatThreads.map((t) => {
          const last = t.messages[t.messages.length - 1];
          return `
            <button type="button" class="fb-author-wrap" data-open-thread="${escapeHtml(t.id)}" style="width:100%;padding:10px 6px;border-bottom:1px solid var(--border, #e5e7eb);text-align:left">
              <div style="position:relative">
                <img class="avatar-img" src="${escapeHtml(t.avatar)}" alt="${escapeHtml(t.name)}" />
                ${t.online ? `<span style="position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#22c55e;border:2px solid #fff"></span>` : ""}
              </div>
              <div style="flex:1;min-width:0">
                <strong>${escapeHtml(t.name)}</strong>
                <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(last ? last.text : "No messages yet")}</div>
              </div>
              <span class="muted" style="font-size:11px">${escapeHtml(last ? last.time : "")}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId) || state.chatThreads[0];
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #e5e7eb">
        <button type="button" id="backToChatListBtn" class="btn btn-outline" style="padding:4px 10px">←</button>
        <img class="avatar-img" src="${escapeHtml(thread.avatar)}" alt="${escapeHtml(thread.name)}" style="width:34px;height:34px" />
        <div>
          <strong>${escapeHtml(thread.name)}</strong>
          <div class="muted" style="font-size:11px">${thread.online ? "Active now" : "Offline"}</div>
        </div>
      </div>
      <div style="padding:12px;min-height:240px;max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
        ${thread.messages.map((m) => `
          <div style="display:flex;justify-content:${m.me ? "flex-end" : "flex-start"}">
            <div style="max-width:78%;padding:8px 12px;border-radius:18px;background:${m.me ? "#0084ff" : "#e4e6eb"};color:${m.me ? "#fff" : "#050505"};font-size:14px">
              ${escapeHtml(m.text)}
            </div>
          </div>
        `).join("")}
      </div>
      <div style="display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb">
        <input id="chatInput" class="input" style="margin-bottom:0;border-radius:20px" placeholder="Message..." autocomplete="off" />
        <button type="button" id="sendChatBtn" class="btn btn-primary" style="border-radius:20px">Send</button>
      </div>
    </div>
  `;
}

// Dedicated Notifications Page
function renderNotificationsPage() {
  const list = state.notifications || [];
  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0">🔔 Notifications</h3>
        <button type="button" id="markAllReadBtn" class="mini-react-btn">အားလုံးဖတ်ပြီးမှတ်မည်</button>
      </div>
    </div>
    ${
      list.map((n) => `
        <button type="button" class="card" data-open-notif="${escapeHtml(n.id)}" style="width:100%;text-align:left;cursor:pointer;border-left:${n.unread ? "4px solid #1877f2" : "1px solid #e5e7eb"}">
          <div style="font-size:14px;font-weight:${n.unread ? "600" : "400"}">${escapeHtml(n.text)}</div>
          <div class="muted" style="margin-top:4px">${escapeHtml(n.time)} · နှိပ်၍ သက်ဆိုင်ရာ စာမျက်နှာသို့ သွားမည် →</div>
        </button>
      `).join("") || `<div class="card muted">Notification မရှိသေးပါ။</div>`
    }
  `;
}

// Facebook-style Settings & Privacy Page
function renderSettingsPage() {
  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <button type="button" id="backToAccountFromSettings" class="btn btn-outline">←</button>
        <h3 style="margin:0">⚙️ Settings & Privacy</h3>
      </div>
      <div class="muted">Facebook-style Account & App Preferences</div>
    </div>

    <div class="card">
      <strong>Preferences</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <button type="button" id="toggleDarkBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌓 Dark Mode</span><strong>${state.dark ? "On" : "Off"}</strong>
        </button>
        <button type="button" id="toggleLangBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌐 Language</span><strong>${state.lang === "my" ? "မြန်မာ (MY)" : "English (EN)"}</strong>
        </button>
      </div>
    </div>

    <div class="card">
      <strong>Password & Security</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <input id="oldPassInput" type="password" class="input" placeholder="လက်ရှိ Password" style="margin-bottom:0" />
        <input id="newPassInput" type="password" class="input" placeholder="Password အသစ်" style="margin-bottom:0" />
        <button type="button" id="changePassBtn" class="btn btn-accent">Password ပြောင်းမည်</button>
      </div>
    </div>

    <div class="card">
      <strong>Session</strong>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button type="button" id="logoutBtn" class="btn btn-primary" style="flex:1">Log out</button>
      </div>
    </div>
  `;
}

// Facebook-style Profile / Account Page
function renderAccount() {
  const me = session.name || "Demo Member";
  const myInfo = getSellerInfo(me);
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);

  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="height:110px;background:linear-gradient(135deg,#1877f2,#42b72a)"></div>
      <div style="padding:0 16px 16px;margin-top:-36px">
        <img class="avatar-img lg" src="${escapeHtml(myInfo.avatarUrl)}" alt="Profile" style="border:3px solid #fff;width:76px;height:76px" />
        <h3 style="margin:6px 0 2px">${escapeHtml(me)}</h3>
        <div class="muted">${escapeHtml(session.contact || "BMK Member")} · Seller Earnings: <strong class="price">${formatMMK(state.sellerWalletMMK)}</strong></div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button type="button" id="openSettingsPageBtn" class="btn btn-primary" style="flex:1">⚙️ Account Settings</button>
          <button type="button" id="editAccountAddressBtn" class="btn btn-outline" style="flex:1">📍 Edit Address</button>
        </div>
      </div>
    </div>

    <div class="chips">
      <button type="button" class="chip ${accountSubTab === "posts" ? "active" : ""}" data-acc-sub="posts">Posts (${myPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "sold" ? "active" : ""}" data-acc-sub="sold">Sold (${mySold.length})</button>
      <button type="button" class="chip ${accountSubTab === "wallet" ? "active" : ""}" data-acc-sub="wallet">Wallet</button>
    </div>

    ${
      accountSubTab === "wallet"
        ? `
          <div class="card">
            <div class="checkout-row"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Seller Earnings</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
          </div>
        `
        : accountSubTab === "sold"
          ? mySold.map((s) => `<div class="card"><strong>${escapeHtml(s.title)}</strong><div class="muted">${formatMMK(s.price)} · Buyer: ${escapeHtml(s.buyer)}</div></div>`).join("") || `<div class="card muted">Sold items မရှိသေးပါ။</div>`
          : myPosts.map((p) => `<div class="card"><strong>${escapeHtml(p.captionMy)}</strong><div class="price">${formatMMK(p.price)}</div></div>`).join("") || `<div class="card muted">Active posts မရှိသေးပါ။</div>`
    }
  `;
}

function render() {
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  if (!container) return;
  const views = {
    home: renderHome,
    warehouse: renderWarehouse,
    delivery: renderDeliveryPage,
    auction: () => `<div class="card muted">Auction Tab</div>`,
    chat: renderChat,
    notifications: renderNotificationsPage,
    settings: renderSettingsPage,
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function openAddressModal(kind = "buyer", onSaved = null) {
  const savedAddr = getNormalizedAddress(kind);
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = kind === "seller" ? "Delivery လာယူမည့် လိပ်စာထည့်ပါ" : "Delivery လိပ်စာ";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့ / ပြည်နယ်" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ် / ရပ်ကွက်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လမ်း၊ အိမ်အမှတ် အပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
    <div id="addrErr" class="error-text hidden"></div>
    <button type="button" id="saveAccountAddrBtn" class="btn btn-accent" style="width:100%">လိပ်စာသိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("saveAccountAddrBtn").onclick = () => {
    const nextAddr = {
      recipientName: document.getElementById("addrRecipient").value.trim(),
      phone: document.getElementById("addrPhone").value.trim(),
      city: document.getElementById("addrCity").value.trim() || "Yangon",
      township: document.getElementById("addrTownship").value.trim(),
      streetAddress: document.getElementById("addrStreet").value.trim(),
      note: ""
    };
    const errEl = document.getElementById("addrErr");
    if (!nextAddr.recipientName || !nextAddr.phone || !nextAddr.streetAddress) {
      errEl.textContent = "အမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    if (kind === "seller") state.sellerPickupAddress = nextAddr;
    else state.userAddress = nextAddr;
    saveState();
    modal.classList.add("hidden");
    if (typeof onSaved === "function") onSaved(nextAddr);
    else render();
  };
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((p) => p.id === postId && !p.sold);
  if (!post) return;
  if (state.availableMMK < post.price) {
    alert("Available balance မလုံလောက်ပါ။");
    return;
  }

  const nowMs = Date.now();
  const orderId = `esc_${nowMs}`;
  const titleText = state.lang === "my" ? post.captionMy : post.captionEn;

  state.availableMMK -= post.price;
  state.escrowMMK += post.price;
  post.sold = true; // ဝယ်လိုက်တဲ့ ပစ္စည်းကိုသာ Home က ဖယ်မည် (search bar မထိပါ)

  state.soldArchive.unshift({
    id: `sold_${nowMs}`,
    postId: post.id,
    seller: post.seller,
    buyer: session.name || "Demo Member",
    title: titleText,
    price: post.price,
    soldAt: new Date(nowMs).toISOString()
  });

  state.escrowOrders.unshift({
    id: orderId,
    postId: post.id,
    buyer: session.name || "Demo Member",
    seller: post.seller,
    title: titleText,
    price: post.price,
    emoji: post.mediaEmoji || "📦",
    category: post.category || "General",
    status: "Escrow Held",
    sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
    pickupLabel: "ရောင်းသူ ရွေးချယ်ရန် စောင့်နေသည်",
    dropoffLabel: "BMK Office",
    serviceable: true
  });

  state.warehouse.unshift(normalizeWarehouseItem({
    orderId,
    title: titleText,
    price: post.price,
    emoji: post.mediaEmoji || "📦",
    seller: post.seller,
    category: post.category || "General",
    status: "In Warehouse",
    purchasedAt: new Date(nowMs).toISOString()
  }, 0));

  pushNotification(
    `⏳ "${titleText}" ကို ဝယ်ပြီးပါပြီ။ ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်ရင် ငွေပြန်အမ်းပေးပါမည်။`,
    "delivery",
    orderId
  );
  pushNotification(
    `📦 "${titleText}" ရောင်းထွက်သွားပါပြီ။ ၂၄ နာရီအတွင်း Delivery မအပ်ရင် သင့် Warehouse ထဲ ပြန်ထည့်ပါမည်။`,
    "delivery",
    orderId
  );

  saveState();
  render();
}

function bindScreenEvents() {
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.oninput = (e) => {
      state.search = e.target.value;
      saveState();
      render();
    };
  }
  document.querySelectorAll("[data-ftype]").forEach((btn) => {
    btn.onclick = () => { state.filterType = btn.dataset.ftype; saveState(); render(); };
  });
  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.onclick = () => openBuyConfirmModal(btn.dataset.buyPost);
  });

  // Delivery: Seller self drop / Courier pickup
  document.querySelectorAll("[data-seller-drop]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((o) => o.id === btn.dataset.sellerDrop);
      if (!ord) return;
      ord.status = "Pending Courier Verification";
      ord.pickupLabel = "ရောင်းသူ ကိုယ်တိုင်သွားအပ်ပြီး";
      ord.serviceable = true;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-seller-pickup]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((o) => o.id === btn.dataset.sellerPickup);
      if (!ord) return;
      openAddressModal("seller", (addr) => {
        const serviceable = isDeliveryServiceable(addr);
        ord.serviceable = serviceable;
        ord.pickupLabel = formatAddressLine(addr);
        ord.pickupFeeMMK = SELLER_PICKUP_FEE_MMK;
        ord.status = serviceable ? "Pending Courier Verification" : "Delivery Unavailable";
        saveState();
        render();
      });
    };
  });
  document.querySelectorAll("[data-mark-delivered]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((o) => o.id === btn.dataset.markDelivered);
      if (!ord) return;
      ord.status = "Delivered Pending Auto-Release";
      ord.autoReleaseAt = new Date(Date.now() + AUTO_RELEASE_MS).toISOString();
      pushNotification(`📦 "${ord.title}" ပစ္စည်းရောက်ပါပြီ။ ၁ နာရီအတွင်း လက်ခံအတည်မပြုရင် ရောင်းသူထံ အလိုလျောက်ငွေလွှဲပါမည်။`, "delivery", ord.id);
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((o) => o.id === btn.dataset.escrowConfirm);
      if (!ord) return;
      releaseEscrowToSeller(ord, "ဝယ်သူက လက်ခံရရှိကြောင်း အတည်ပြုပြီးပါပြီ။");
      saveState();
      render();
    };
  });

  // Chat Messenger
  document.querySelectorAll("[data-open-thread]").forEach((btn) => {
    btn.onclick = () => { state.activeChatThreadId = btn.dataset.openThread; saveState(); render(); };
  });
  const backChatBtn = document.getElementById("backToChatListBtn");
  if (backChatBtn) backChatBtn.onclick = () => { state.activeChatThreadId = null; saveState(); render(); };
  const sendChatBtn = document.getElementById("sendChatBtn");
  if (sendChatBtn) {
    sendChatBtn.onclick = () => {
      const inp = document.getElementById("chatInput");
      const text = inp?.value.trim();
      const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
      if (!text || !thread) return;
      thread.messages.push({ id: `m_${Date.now()}`, sender: session.name || "Me", text, me: true, time: "Now" });
      saveState();
      render();
    };
  }

  // Notifications deep-link
  document.querySelectorAll("[data-open-notif]").forEach((btn) => {
    btn.onclick = () => {
      const n = state.notifications.find((x) => x.id === btn.dataset.openNotif);
      if (!n) return;
      n.unread = false;
      state.tab = n.targetTab || "home";
      saveState();
      render();
    };
  });
  const markAllBtn = document.getElementById("markAllReadBtn");
  if (markAllBtn) {
    markAllBtn.onclick = () => {
      state.notifications.forEach((n) => (n.unread = false));
      saveState();
      render();
    };
  }

  // Account & Settings
  document.querySelectorAll("[data-acc-sub]").forEach((btn) => {
    btn.onclick = () => { accountSubTab = btn.dataset.accSub; render(); };
  });
  const openSettingsBtn = document.getElementById("openSettingsPageBtn");
  if (openSettingsBtn) openSettingsBtn.onclick = () => { state.tab = "settings"; saveState(); render(); };
  const backAccBtn = document.getElementById("backToAccountFromSettings");
  if (backAccBtn) backAccBtn.onclick = () => { state.tab = "account"; saveState(); render(); };
  const editAddrBtn = document.getElementById("editAccountAddressBtn");
  if (editAddrBtn) editAddrBtn.onclick = () => openAddressModal("buyer");

  const toggleDarkBtn = document.getElementById("toggleDarkBtn");
  if (toggleDarkBtn) toggleDarkBtn.onclick = () => { state.dark = !state.dark; saveState(); render(); };
  const toggleLangBtn = document.getElementById("toggleLangBtn");
  if (toggleLangBtn) toggleLangBtn.onclick = () => { state.lang = state.lang === "my" ? "en" : "my"; saveState(); render(); };
  const changePassBtn = document.getElementById("changePassBtn");
  if (changePassBtn) {
    changePassBtn.onclick = () => {
      const oldP = document.getElementById("oldPassInput").value;
      const newP = document.getElementById("newPassInput").value;
      if (oldP !== state.userPassword || newP.length < 6) {
        alert("လက်ရှိ Password မှားနေသည် သို့မဟုတ် အသစ်သည် ၆ လုံးအောက် ဖြစ်နေသည်။");
        return;
      }
      state.userPassword = newP;
      saveState();
      alert("Password ပြောင်းပြီးပါပြီ။");
    };
  }
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.onclick = () => { localStorage.removeItem(SESSION_KEY); window.location.replace("index.html"); };
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.onclick = () => { state.tab = btn.dataset.tab; saveState(); render(); };
});

// ခေါင်းလောင်း icon နှိပ်ရင် Modal မဟုတ်ဘဲ Notifications စာမျက်နှာဆီ တန်းသွားမည်
const notifBtn = document.getElementById("notifBtn");
if (notifBtn) {
  notifBtn.onclick = () => {
    state.tab = "notifications";
    saveState();
    render();
  };
}

const closeModalBtn = document.getElementById("closeModalBtn");
if (closeModalBtn) {
  closeModalBtn.onclick = () => document.getElementById("utilityModal").classList.add("hidden");
}

setInterval(() => {
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  document.querySelectorAll("[data-handover-timer]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.handoverTimer);
    if (ord?.sellerHandoverDeadlineAt) el.textContent = formatCountdown(ord.sellerHandoverDeadlineAt);
  });
  document.querySelectorAll("[data-countdown-id]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.countdownId);
    if (ord?.autoReleaseAt) el.textContent = formatCountdown(ord.autoReleaseAt);
  });
}, 1000);

render();
