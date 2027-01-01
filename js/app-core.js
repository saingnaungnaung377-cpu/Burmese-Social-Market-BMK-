const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v18";
const PREV_STATE_KEYS = [
  "bmk_state_v17","bmk_state_v16","bmk_state_v15","bmk_state_v14",
  "bmk_state_v13","bmk_state_v12","bmk_state_v11","bmk_state_v10",
  "bmk_state_v9","bmk_state_v8","bmk_state_v7","bmk_state_v6","bmk_state_v5"
];
const MAX_VIDEO_SECONDS = 180;
const SELLER_AUTO_CONFIRM_MS = 30 * 60 * 1000;
const AUTO_RELEASE_MS = 60 * 60 * 1000;
const SELLER_HANDOVER_DEADLINE_MS = 24 * 60 * 60 * 1000;
const WITHDRAW_WINDOW_MS = 60 * 60 * 1000;
const AUCTION_DURATION_MS = 24 * 60 * 60 * 1000;
const NOTIF_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const DEMO_TOPUP_LIMIT_MMK = 50000;
const DEMO_TOPUP_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const REAL_CASH_ENABLED = false;
const FEE_RATE = 0.001;
const SELLER_PICKUP_FEE_MMK = 1500;

const BMK_OFFICE_ORIGIN = {
  hub: "BMK Official Office",
  address: "No. 48, Pyay Road, Hlaing Township, Yangon",
  phone: "09-400000000"
};

const DELIVERY_SERVICEABLE_CITIES = [
  "yangon","mandalay","nay pyi taw","bago","mawlamyine","taunggyi","pyay","pathein","monywa",
  "ရန်ကုန်","မန္တလေး","နေပြည်တော်","ပဲခူး","မော်လမြိုင်","တောင်ကြီး","ပြည်","ပုသိမ်","မုံရွာ"
];

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) window.location.replace("index.html");

const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80";
const PRIVACY_LABELS = { onlyme: "🔒 Only Me", public: "🌐 Public", friend: "👥 Friends", custom: "⚙️ Custom" };
const REACTIONS = {
  like: { icon: "👍", labelMy: "Like", labelEn: "Like" },
  love: { icon: "❤️", labelMy: "Love", labelEn: "Love" },
  haha: { icon: "😂", labelMy: "Haha", labelEn: "Haha" },
  angry: { icon: "😡", labelMy: "Angry", labelEn: "Angry" }
};
const runtimeMediaUrls = new Map();

function cloneData(obj) { return JSON.parse(JSON.stringify(obj)); }
function looksLikePhone(val) { return /^\+?\d{7,15}$/.test(String(val || "").replace(/[\s-]/g, "")); }

const baseData = typeof BMK_DATA !== "undefined" ? BMK_DATA : {
  sellers: {}, posts: [],
  auction: { id: "featured_lot", item: "Demo Auction Item", seller: "BMK Official", highestBid: 10000, highestBidder: "", status: "Open", endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(), bids: [] },
  chats: [], notifications: []
};

const emptyAddress = () => ({ recipientName: session?.name || "", phone: "", city: "Yangon", township: "", streetAddress: "", note: "" });
const emptyProfileMeta = () => ({ bio: "BMK Marketplace member.", work: "", education: "", livesIn: "Yangon", relationship: "", birthday: "", coverUrl: "" });
const emptyPrivacySettings = () => ({ earningsAndBalance: "onlyme", friendsList: "friend", customFriends: [] });

const defaultState = {
  lang: "my", dark: false, tab: "home", filterType: "all",
  warehouseFilter: "auto", warehouseFolder: "All", warehouseCategory: "All", search: "",
  availableMMK: 500000, reservedMMK: 0, escrowMMK: 0, sellerWalletMMK: 0,
  bmkPlatformFeeMMK: 0, deliveryFeeCollectedMMK: 0, lastDemoTopupAt: null,
  bankHistory: [],
  bankPin: "123456", userPassword: "password123", pendingOtpCode: "", pendingOtpExpiresAt: 0,
  userAddress: emptyAddress(), sellerPickupAddress: emptyAddress(),
  profileMeta: emptyProfileMeta(), privacySettings: emptyPrivacySettings(),
  sellers: cloneData(baseData.sellers || {}), posts: cloneData(baseData.posts || []),
  soldArchive: [], escrowOrders: [], userReactions: {}, commentReactions: {}, replyReactions: {},
  followedSellers: [], friendsList: ["Ko Kyaw Shop", "BMK Official"], savedIds: [],
  warehouse: [], boxDraftIds: [], auctionLots: [], auctionHistory: [],
  auction: { id: "featured_lot", item: "Demo Auction Item", seller: "BMK Official", highestBid: 10000, highestBidder: "", status: "Open", endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(), bids: [], ...(baseData.auction || {}) },
  chatThreads: [
    { id: "t_bmk_support", name: "BMK Support", avatar: DEFAULT_AVATAR, online: true, messages: (baseData.chats || []).map((m, i) => ({ id: `m_${i}`, sender: m.sender || "BMK Support", text: m.text || "", me: Boolean(m.me), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) })) },
    { id: "t_seller_demo", name: "Ko Kyaw Shop", avatar: DEFAULT_AVATAR, online: false, messages: [{ id: "m_s1", sender: "Ko Kyaw Shop", text: "မင်္ဂလာပါ ဘာများကူညီပေးရမလဲ?", me: false, time: "10:15 AM" }] }
  ],
  activeChatThreadId: null, chats: cloneData(baseData.chats || []),
  notifications: (baseData.notifications || []).map((n, i) => ({ id: n.id || `n_init_${i}`, text: n.text || "", time: n.time || new Date().toLocaleString(), createdAt: new Date().toISOString(), unread: Boolean(n.unread), isFinance: false, targetTab: n.targetTab || "home", targetId: n.targetId || "" }))
};

function normalizeWarehouseItem(item, index) {
  const purchasedAt = item.purchasedAt || new Date().toISOString();
  const deadline = item.withdrawDeadline || new Date(new Date(purchasedAt).getTime() + WITHDRAW_WINDOW_MS).toISOString();
  return {
    id: item.id || `wh_${Date.now()}_${index}`, postId: item.postId || "", orderId: item.orderId || "",
    title: item.title || "Item", price: Number(item.price || 0), emoji: item.emoji || "📦",
    mediaUrl: item.mediaUrl || "", seller: item.seller || "BMK Seller", city: item.city || "Myanmar",
    category: item.category || "General", folder: item.folder || "", lockedAction: item.lockedAction || null,
    status: item.status || "In Warehouse", purchasedAt, withdrawDeadline: deadline,
    storageFeeApplied: Boolean(item.storageFeeApplied), storageFeeMMK: Number(item.storageFeeMMK || 0),
    deliveryAddress: item.deliveryAddress || null, trackingCode: item.trackingCode || "", serviceable: item.serviceable !== false
  };
}

function normalizeLot(lot, index) {
  return {
    id: lot.id || `lot_${Date.now()}_${index}`, mode: lot.mode || "single",
    title: lot.title || "Auction Lot", caption: lot.caption || "", seller: lot.seller || "BMK Seller",
    itemsCount: Number(lot.itemsCount || 1), secretItems: Array.isArray(lot.secretItems) ? lot.secretItems : [],
    basePrice: Number(lot.basePrice || lot.startPrice || 0), startPrice: Number(lot.startPrice || 0),
    highestBid: Number(lot.highestBid || lot.startPrice || 0), highestBidder: lot.highestBidder || "",
    status: lot.status || "Open", endsAt: lot.endsAt || new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
    bids: Array.isArray(lot.bids) ? lot.bids : [], createdAt: lot.createdAt || new Date().toISOString(),
    handoverMode: lot.handoverMode || "pending", pickupAddress: lot.pickupAddress || null, pickupFeeMMK: Number(lot.pickupFeeMMK || 0)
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
    merged.profileMeta = { ...emptyProfileMeta(), ...(saved.profileMeta || {}) };
    merged.privacySettings = { ...emptyPrivacySettings(), ...(saved.privacySettings || {}), customFriends: Array.isArray(saved.privacySettings?.customFriends) ? saved.privacySettings.customFriends : [] };
    merged.warehouse = (merged.warehouse || []).map(normalizeWarehouseItem);
    merged.auctionLots = (merged.auctionLots || []).map(normalizeLot);
    merged.auctionHistory = Array.isArray(saved.auctionHistory) ? saved.auctionHistory : [];
    merged.bankHistory = Array.isArray(saved.bankHistory) ? saved.bankHistory : [];
    merged.friendsList = Array.isArray(saved.friendsList) ? saved.friendsList : [...defaultState.friendsList];
    merged.auction = normalizeLot({ id: "featured_lot", title: merged.auction?.item || "Demo Auction Item", ...(merged.auction || {}) }, 0);
    merged.auction.item = merged.auction.title;
    merged.boxDraftIds = Array.isArray(merged.boxDraftIds) ? merged.boxDraftIds : [];
    merged.soldArchive = Array.isArray(merged.soldArchive) ? merged.soldArchive : [];
    merged.escrowOrders = Array.isArray(merged.escrowOrders) ? merged.escrowOrders : [];
    merged.chatThreads = Array.isArray(saved.chatThreads) && saved.chatThreads.length ? saved.chatThreads : cloneData(defaultState.chatThreads);
    merged.notifications = (merged.notifications || []).map((n, i) => ({
      id: n.id || `n_${i}`, text: n.text || "", time: n.time || "Earlier",
      createdAt: n.createdAt || new Date().toISOString(), unread: Boolean(n.unread),
      isFinance: Boolean(n.isFinance), targetTab: n.targetTab || "home", targetId: n.targetId || ""
    }));
    if (looksLikePhone(merged.search)) merged.search = "";
    return merged;
  } catch { return cloneData(defaultState); }
}

let state = loadState();
let openReactionPostId = null, activeSellerAccount = null, activePostThreadId = null, activeReplyCommentId = null;
let lastScrollY = window.scrollY, searchBarVisible = true, accountSubTab = "posts", callTimerInterval = null;

function saveState() {
  try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); }
  catch {
    const slim = {
      ...state,
      posts: state.posts.map((p) => ({ ...p, mediaUrl: p.mediaUrl && p.mediaUrl.startsWith("data:") ? "" : p.mediaUrl })),
      profileMeta: { ...state.profileMeta, coverUrl: state.profileMeta?.coverUrl?.startsWith("data:") ? "" : state.profileMeta?.coverUrl }
    };
    try { localStorage.setItem(STATE_KEY, JSON.stringify(slim)); } catch {}
  }
}

function recordBankTx({ type, amount, note, refId = "", counterParty = "" }) {
  state.bankHistory = Array.isArray(state.bankHistory) ? state.bankHistory : [];
  state.bankHistory.unshift({
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type, amount: Number(amount || 0), note: note || "", refId, counterParty,
    createdAt: new Date().toISOString()
  });
}

function resolveMediaUrl(url) { return url ? runtimeMediaUrls.get(url) || url : ""; }
function isImageFile(file) { return file && ((file.type && file.type.startsWith("image/")) || /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test(file.name || "")); }
function isVideoFile(file) { return file && ((file.type && file.type.startsWith("video/")) || /\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name || "")); }
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
async function prepareLocalMedia(file, maxDataUrlChars = 1_400_000) {
  const objectUrl = URL.createObjectURL(file);
  const key = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  runtimeMediaUrls.set(key, objectUrl);
  if (file.size <= maxDataUrlChars * 0.7) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl.length <= maxDataUrlChars) {
        runtimeMediaUrls.set(key, dataUrl);
        URL.revokeObjectURL(objectUrl);
      }
    } catch {}
  }
  return key;
}

function formatMMK(num) { return `${Number(num || 0).toLocaleString()} MMK`; }
function calcFee01Percent(amount) { return Math.max(1, Math.round(Number(amount || 0) * FEE_RATE)); }
function formatDateTimeLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(state.lang === "my" ? "my-MM" : "en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function pushNotification(text, targetTab = "home", targetId = "", isFinance = false) {
  const nowIso = new Date().toISOString();
  state.notifications.unshift({ id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text, time: formatDateTimeLabel(nowIso), createdAt: nowIso, unread: true, isFinance: Boolean(isFinance), targetTab, targetId });
}
function pruneExpiredNotifications(shouldRender = false) {
  const now = Date.now();
  const before = (state.notifications || []).length;
  state.notifications = (state.notifications || []).filter((n) => n.isFinance || Number.isNaN(new Date(n.createdAt || now).getTime()) || now - new Date(n.createdAt || now).getTime() < NOTIF_RETENTION_MS);
  if (state.notifications.length !== before) { saveState(); if (shouldRender) render(); }
}
function formatCountdown(targetIso) {
  const rem = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(rem / 1000);
  return `${String(Math.floor(totalSec / 3600)).padStart(2, "0")}:${String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
}
function escapeHtml(text) { return String(text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function getNormalizedAddress(kind = "buyer") {
  const addr = (kind === "seller" ? state.sellerPickupAddress : state.userAddress) || {};
  return { recipientName: addr.recipientName || session?.name || "", phone: addr.phone || "", city: addr.city || "Yangon", township: addr.township || "", streetAddress: addr.streetAddress || "", note: addr.note || "" };
}
function hasSavedDeliveryAddress(addr) { return Boolean(addr && addr.recipientName && addr.phone && addr.streetAddress); }
function isDeliveryServiceable(addr) {
  const hay = `${addr?.city || ""} ${addr?.township || ""}`.trim().toLowerCase();
  return Boolean(hay) && DELIVERY_SERVICEABLE_CITIES.some((c) => hay.includes(c));
}
function formatAddressLine(addr) {
  if (!addr || !addr.streetAddress) return "လိပ်စာ မထည့်ရသေးပါ";
  return [addr.recipientName, addr.phone, addr.streetAddress, addr.township, addr.city, addr.note ? `(${addr.note})` : ""].filter(Boolean).join(" · ");
}
function getSellerInfo(name) {
  const base = state.sellers[name] || { avatarUrl: DEFAULT_AVATAR, bio: "BMK Marketplace seller account.", city: "Myanmar", rating: "4.7 ★", joined: "2025" };
  if (name === (session?.name || "Demo Member") && state.profileMeta) return { ...base, bio: state.profileMeta.bio || base.bio, city: state.profileMeta.livesIn || base.city };
  return base;
}
function formatPrivacyBadge(mode, customFriends = []) { return mode === "custom" ? (customFriends.length ? `⚙️ Custom (${customFriends.length})` : "⚙️ Custom") : (PRIVACY_LABELS[mode] || PRIVACY_LABELS.onlyme); }
function canViewerSeeSection(viewerName, mode, customFriends = []) {
  const me = session?.name || "Demo Member";
  if (viewerName === me || mode === "public") return true;
  if (mode === "friend") return (state.friendsList || []).includes(viewerName);
  if (mode === "custom") return (customFriends || []).includes(viewerName);
  return false;
}
function countCommentsAndReplies(post) { return (post.comments || []).reduce((sum, c) => sum + 1 + ((c.replies && c.replies.length) || 0), 0); }
