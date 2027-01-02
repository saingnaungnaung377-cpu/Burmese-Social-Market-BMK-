const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v1";

const AUCTION_DURATION_MS = 24 * 60 * 60 * 1000;
const WITHDRAW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const SELLER_HANDOVER_DEADLINE_MS = 24 * 60 * 60 * 1000;
const AUTO_RELEASE_MS = 60 * 60 * 1000;
const WAREHOUSE_STORAGE_RATE = 0.02;
const WAREHOUSE_STORAGE_CYCLE_MS = 7 * 24 * 60 * 60 * 1000;
const DEMO_TOPUP_LIMIT_MMK = 50000;
const DEMO_TOPUP_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const session = (() => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "{}") || { name: "Demo Member" };
  } catch {
    return { name: "Demo Member" };
  }
})();
if (!session.name) session.name = "Demo Member";

function emptyProfileMeta() {
  return {
    bio: "",
    coverUrl: "",
    avatarUrl: ""
  };
}

function defaultState() {
  const nowIso = new Date().toISOString();
  return {
    tab: "warehouse",
    dark: false,
    lang: "my",
    search: "",
    filterType: "all",
    userPassword: "password123",
    pendingOtpCode: "",
    pendingOtpExpiresAt: 0,
    availableMMK: 250000,
    reservedMMK: 0,
    escrowMMK: 0,
    lastDemoTopupAt: 0,
    warehouseFilter: "all",
    warehouseFolder: "all",
    warehouseCategory: "all",
    boxDraftIds: [],
    warehouse: [
      {
        id: "wh_demo_1",
        title: "Wireless Earbuds",
        price: 45000,
        emoji: "🎧",
        seller: "BMK Official",
        city: "Yangon",
        category: "Electronics",
        folder: "Personal",
        status: "In Warehouse",
        purchasedAt: nowIso
      },
      {
        id: "wh_demo_2",
        title: "Vintage Desk Lamp",
        price: 60000,
        emoji: "💡",
        seller: "BMK Official",
        city: "Yangon",
        category: "Home",
        folder: "Resell",
        status: "In Warehouse",
        purchasedAt: nowIso
      },
      {
        id: "wh_demo_3",
        title: "Mechanical Keyboard",
        price: 95000,
        emoji: "⌨️",
        seller: "BMK Official",
        city: "Mandalay",
        category: "Electronics",
        folder: "",
        status: "In Warehouse",
        purchasedAt: nowIso
      }
    ],
    posts: [
      {
        id: "p_1",
        author: "BMK Official",
        title: "Mystery Box Drop",
        text: "Warehouse ထဲထည့်ပြီး Resell / Auction ပြန်တင်လို့ရတဲ့ ပစ္စည်းများ။",
        price: 55000,
        type: "market",
        shares: 0,
        reactions: { like: 3, love: 1, haha: 0, angry: 0 },
        comments: []
      }
    ],
    savedIds: [],
    userReactions: {},
    commentReactions: {},
    replyReactions: {},
    followedSellers: [],
    sellers: {
      [session.name]: { name: session.name, bio: "" }
    },
    profileMeta: emptyProfileMeta(),
    addresses: {
      buyer: { line1: "", city: "Yangon", phone: "" },
      seller: { line1: "", city: "Yangon", phone: "" }
    },
    escrowOrders: [],
    soldArchive: [],
    auction: {
      id: "lot_featured_1",
      item: "BMK Featured Collector Box",
      title: "BMK Featured Collector Box",
      seller: "BMK Official",
      startPrice: 40000,
      highestBid: 40000,
      highestBidder: "",
      status: "Open",
      endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
      bids: []
    },
    auctionLots: [],
    auctionHistory: [],
    chatThreads: [
      {
        id: "t_1",
        name: "BMK Support",
        messages: [
          {
            id: "m_1",
            sender: "BMK Support",
            text: "မင်္ဂလာပါ။ BMK Preview Ready ဖြစ်ပါပြီ။",
            me: false,
            time: "Today"
          }
        ]
      }
    ],
    activeChatThreadId: null,
    notifications: []
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
    if (!raw) return base;
    return {
      ...base,
      ...raw,
      profileMeta: { ...emptyProfileMeta(), ...(raw.profileMeta || {}) },
      addresses: {
        buyer: { ...base.addresses.buyer, ...(raw.addresses?.buyer || {}) },
        seller: { ...base.addresses.seller, ...(raw.addresses?.seller || {}) }
      },
      sellers: { ...base.sellers, ...(raw.sellers || {}) }
    };
  } catch {
    return base;
  }
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {}
}

function formatMMK(num) {
  return `${Number(num || 0).toLocaleString("en-US")} MMK`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTimeLabel(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("en-GB", { hour12: false });
}

function formatCountdown(targetIso) {
  if (!targetIso) return "00:00:00";
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function pushNotification(text, targetTab = "home", refId = "", isFinance = false) {
  state.notifications = state.notifications || [];
  state.notifications.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    targetTab,
    refId,
    isFinance: Boolean(isFinance),
    unread: true,
    createdAt: new Date().toISOString()
  });
}

function pruneExpiredNotifications() {}

function inferCategory(title = "", folder = "") {
  const s = `${title} ${folder}`.toLowerCase();
  if (s.includes("box") || s.includes("auction")) return "Auction";
  if (s.includes("earbud") || s.includes("keyboard") || s.includes("phone")) return "Electronics";
  return "General";
}

function looksLikePhone(val = "") {
  const digits = String(val).replace(/\D/g, "");
  return digits.length >= 8 && /^[+\d\s()-]+$/.test(String(val).trim());
}

function getNormalizedAddress(role = "buyer") {
  const addr = state.addresses?.[role] || {};
  return {
    line1: addr.line1 || "",
    city: addr.city || "Yangon",
    phone: addr.phone || ""
  };
}

function hasSavedDeliveryAddress(addr) {
  return Boolean(addr && (addr.line1 || addr.city));
}

function isDeliveryServiceable(addr) {
  return Boolean(addr && addr.city);
}

function formatAddressLine(addr) {
  if (!addr) return "";
  return [addr.line1, addr.city, addr.phone].filter(Boolean).join(" · ");
}

function getSellerInfo(name) {
  return state.sellers?.[name] || { name, bio: "" };
}
