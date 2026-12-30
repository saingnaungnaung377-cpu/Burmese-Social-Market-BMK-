const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v18";
const PREV_STATE_KEYS = [
  "bmk_state_v17",
  "bmk_state_v16",
  "bmk_state_v15",
  "bmk_state_v14",
  "bmk_state_v13",
  "bmk_state_v12",
  "bmk_state_v11",
  "bmk_state_v10",
  "bmk_state_v9",
  "bmk_state_v8",
  "bmk_state_v7",
  "bmk_state_v6",
  "bmk_state_v5"
];
const MAX_VIDEO_SECONDS = 180;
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
  "yangon", "mandalay", "nay pyi taw", "bago", "mawlamyine",
  "taunggyi", "pyay", "pathein", "monywa",
  "ရန်ကုန်", "မန္တလေး", "နေပြည်တော်", "ပဲခူး", "မော်လမြိုင်", "တောင်ကြီး", "ပြည်", "ပုသိမ်", "မုံရွာ"
];

const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) {
  window.location.replace("index.html");
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80";

const PRIVACY_LABELS = {
  onlyme: "🔒 Only Me",
  public: "🌐 Public",
  friend: "👥 Friends",
  custom: "⚙️ Custom"
};

const REACTIONS = {
  like: { icon: "👍", labelMy: "Like", labelEn: "Like" },
  love: { icon: "❤️", labelMy: "Love", labelEn: "Love" },
  haha: { icon: "😂", labelMy: "Haha", labelEn: "Haha" },
  angry: { icon: "😡", labelMy: "Angry", labelEn: "Angry" }
};

const runtimeMediaUrls = new Map();

function cloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function looksLikePhone(val) {
  const s = String(val || "").replace(/[\s-]/g, "");
  return /^\+?\d{7,15}$/.test(s);
}

const baseData =
  typeof BMK_DATA !== "undefined"
    ? BMK_DATA
    : {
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

const emptyProfileMeta = () => ({
  bio: "BMK Marketplace member.",
  work: "",
  education: "",
  livesIn: "Yangon",
  relationship: "",
  birthday: "",
  coverUrl: ""
});

const emptyPrivacySettings = () => ({
  earningsAndBalance: "onlyme",
  friendsList: "friend",
  customFriends: []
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
  deliveryFeeCollectedMMK: 0,
  lastDemoTopupAt: null,
  bankPin: "123456",
  userPassword: "password123",
  pendingOtpCode: "",
  pendingOtpExpiresAt: 0,
  userAddress: emptyAddress(),
  sellerPickupAddress: emptyAddress(),
  profileMeta: emptyProfileMeta(),
  privacySettings: emptyPrivacySettings(),
  sellers: cloneData(baseData.sellers || {}),
  posts: cloneData(baseData.posts || []),
  soldArchive: [],
  escrowOrders: [],
  userReactions: {},
  commentReactions: {},
  replyReactions: {},
  followedSellers: [],
  friendsList: ["Ko Kyaw Shop", "BMK Official"],
  savedIds: [],
  warehouse: [],
  boxDraftIds: [],
  auctionLots: [],
  auctionHistory: [],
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
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }))
    },
    {
      id: "t_seller_demo",
      name: "Ko Kyaw Shop",
      avatar: DEFAULT_AVATAR,
      online: false,
      messages: [
        {
          id: "m_s1",
          sender: "Ko Kyaw Shop",
          text: "မင်္ဂလာပါ ဘာများကူညီပေးရမလဲ?",
          me: false,
          time: "10:15 AM"
        }
      ]
    }
  ],
  activeChatThreadId: null,
  chats: cloneData(baseData.chats || []),
  notifications: (baseData.notifications || []).map((n, i) => ({
    id: n.id || `n_init_${i}`,
    text: n.text || "",
    time: n.time || new Date().toLocaleString(),
    createdAt: new Date().toISOString(),
    unread: Boolean(n.unread),
    isFinance: false,
    targetTab: n.targetTab || "home",
    targetId: n.targetId || ""
  }))
};

function normalizeWarehouseItem(item, index) {
  const purchasedAt = item.purchasedAt || new Date().toISOString();
  const deadline =
    item.withdrawDeadline ||
    new Date(new Date(purchasedAt).getTime() + WITHDRAW_WINDOW_MS).toISOString();
  return {
    id: item.id || `wh_${Date.now()}_${index}`,
    postId: item.postId || "",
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
    caption: lot.caption || "",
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
        if (candidate) {
          raw = candidate;
          break;
        }
      }
    }
    const saved = JSON.parse(raw || "{}");
    const merged = { ...cloneData(defaultState), ...saved };
    merged.userAddress = { ...emptyAddress(), ...(saved.userAddress || {}) };
    merged.sellerPickupAddress = { ...emptyAddress(), ...(saved.sellerPickupAddress || {}) };
    merged.profileMeta = { ...emptyProfileMeta(), ...(saved.profileMeta || {}) };
    merged.privacySettings = {
      ...emptyPrivacySettings(),
      ...(saved.privacySettings || {}),
      customFriends: Array.isArray(saved.privacySettings?.customFriends)
        ? saved.privacySettings.customFriends
        : []
    };
    merged.warehouse = (merged.warehouse || []).map(normalizeWarehouseItem);
    merged.auctionLots = (merged.auctionLots || []).map(normalizeLot);
    merged.auctionHistory = Array.isArray(saved.auctionHistory) ? saved.auctionHistory : [];
    merged.friendsList = Array.isArray(saved.friendsList)
      ? saved.friendsList
      : [...defaultState.friendsList];
    merged.auction = normalizeLot(
      {
        id: "featured_lot",
        title: merged.auction?.item || "Demo Auction Item",
        ...(merged.auction || {})
      },
      0
    );
    merged.auction.item = merged.auction.title;
    merged.boxDraftIds = Array.isArray(merged.boxDraftIds) ? merged.boxDraftIds : [];
    merged.soldArchive = Array.isArray(merged.soldArchive) ? merged.soldArchive : [];
    merged.escrowOrders = Array.isArray(merged.escrowOrders) ? merged.escrowOrders : [];
    merged.chatThreads =
      Array.isArray(saved.chatThreads) && saved.chatThreads.length
        ? saved.chatThreads
        : cloneData(defaultState.chatThreads);
    merged.notifications = (merged.notifications || []).map((n, i) => ({
      id: n.id || `n_${i}`,
      text: n.text || "",
      time: n.time || "Earlier",
      createdAt: n.createdAt || new Date().toISOString(),
      unread: Boolean(n.unread),
      isFinance: Boolean(n.isFinance),
      targetTab: n.targetTab || "home",
      targetId: n.targetId || ""
    }));
    if (looksLikePhone(merged.search)) merged.search = "";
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
let callTimerInterval = null;

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    const slim = {
      ...state,
      posts: state.posts.map((p) => ({
        ...p,
        mediaUrl: p.mediaUrl && p.mediaUrl.startsWith("data:") ? "" : p.mediaUrl
      })),
      profileMeta: {
        ...state.profileMeta,
        coverUrl: state.profileMeta?.coverUrl?.startsWith("data:") ? "" : state.profileMeta?.coverUrl
      }
    };
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(slim));
    } catch {}
  }
}

function resolveMediaUrl(url) {
  if (!url) return "";
  return runtimeMediaUrls.get(url) || url;
}

function isImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i.test(file.name || "");
}

function isVideoFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("video/")) return true;
  return /\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name || "");
}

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

function formatMMK(num) {
  return `${Number(num || 0).toLocaleString()} MMK`;
}

function calcFee01Percent(amount) {
  return Math.max(1, Math.round(Number(amount || 0) * FEE_RATE));
}

function formatDateTimeLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(state.lang === "my" ? "my-MM" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function pushNotification(text, targetTab = "home", targetId = "", isFinance = false) {
  const nowIso = new Date().toISOString();
  state.notifications.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    time: formatDateTimeLabel(nowIso),
    createdAt: nowIso,
    unread: true,
    isFinance: Boolean(isFinance),
    targetTab,
    targetId
  });
}

function pruneExpiredNotifications(shouldRender = false) {
  const now = Date.now();
  const before = (state.notifications || []).length;
  state.notifications = (state.notifications || []).filter((n) => {
    if (n.isFinance) return true;
    const createdMs = new Date(n.createdAt || now).getTime();
    if (Number.isNaN(createdMs)) return true;
    return now - createdMs < NOTIF_RETENTION_MS;
  });
  if (state.notifications.length !== before) {
    saveState();
    if (shouldRender) render();
  }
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
  return [
    addr.recipientName,
    addr.phone,
    addr.streetAddress,
    addr.township,
    addr.city,
    addr.note ? `(${addr.note})` : ""
  ]
    .filter(Boolean)
    .join(" · ");
}

function getSellerInfo(name) {
  const base =
    state.sellers[name] || {
      avatarUrl: DEFAULT_AVATAR,
      bio: "BMK Marketplace seller account.",
      city: "Myanmar",
      rating: "4.7 ★",
      joined: "2025"
    };
  if (name === (session?.name || "Demo Member") && state.profileMeta) {
    return {
      ...base,
      bio: state.profileMeta.bio || base.bio,
      city: state.profileMeta.livesIn || base.city
    };
  }
  return base;
}

function formatPrivacyBadge(mode, customFriends = []) {
  if (mode === "custom") {
    return customFriends.length ? `⚙️ Custom (${customFriends.length})` : "⚙️ Custom";
  }
  return PRIVACY_LABELS[mode] || PRIVACY_LABELS.onlyme;
}

function canViewerSeeSection(viewerName, mode, customFriends = []) {
  const me = session?.name || "Demo Member";
  if (viewerName === me) return true;
  if (mode === "public") return true;
  if (mode === "friend") return (state.friendsList || []).includes(viewerName);
  if (mode === "custom") return (customFriends || []).includes(viewerName);
  return false;
}

function countCommentsAndReplies(post) {
  return (post.comments || []).reduce(
    (sum, c) => sum + 1 + ((c.replies && c.replies.length) || 0),
    0
  );
}

function releaseEscrowToSeller(ord, noteText) {
  if (
    !ord ||
    ord.status === "Released" ||
    ord.status === "Refunded" ||
    ord.status === "Returned (24h Timeout)"
  ) {
    return false;
  }
  const sellerFee = calcFee01Percent(ord.price);
  const pickupFee = Number(ord.pickupFeeMMK || 0);
  const netToSeller = Math.max(0, ord.price - sellerFee - pickupFee);

  state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
  state.sellerWalletMMK = (state.sellerWalletMMK || 0) + netToSeller;
  state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + sellerFee;
  state.deliveryFeeCollectedMMK = (state.deliveryFeeCollectedMMK || 0) + pickupFee;

  ord.sellerFeeMMK = sellerFee;
  ord.netSellerPayoutMMK = netToSeller;
  ord.releasedAt = new Date().toISOString();
  ord.status = "Released";
  ord.officialNote = `${noteText} (BMK 0.1%: ${formatMMK(sellerFee)} · Delivery Fee → BMK: ${formatMMK(pickupFee)} · ရောင်းသူရငွေ: ${formatMMK(netToSeller)})`;

  pushNotification(
    `💰 Escrow Released: ${ord.title} အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီး (BMK ဝန်ဆောင်ခ: ${formatMMK(sellerFee)} · Delivery: ${formatMMK(pickupFee)})။`,
    "bank",
    ord.id,
    true
  );
  return true;
}

function recordAuctionHistory(lot, outcome, winner = "", finalAmount = 0) {
  state.auctionHistory.unshift({
    id: `ah_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lotId: lot.id,
    title: lot.title || lot.item || "Auction Lot",
    mode: lot.mode || "single",
    seller: lot.seller || "BMK Seller",
    winner: winner || "—",
    finalAmount: Number(finalAmount || 0),
    outcome,
    settledAt: new Date().toISOString()
  });
}

function settleAuctionLot(lot, isFeatured = false) {
  if (!lot || lot.status === "Settled" || lot.status === "Ended (No Bids)") return false;
  const me = session.name || "Demo Member";
  const winner =
    lot.highestBidder || (lot.bids.length ? lot.bids[lot.bids.length - 1].user : "");
  const finalAmount = Number(lot.highestBid || 0);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const title = lot.title || lot.item || "Auction Item";

  if (!winner || !lot.bids.length) {
    lot.status = "Ended (No Bids)";
    lot.settledAt = nowIso;

    if (Array.isArray(lot.secretItems) && lot.secretItems.length) {
      lot.secretItems.forEach((src, idx) => {
        state.warehouse.unshift(
          normalizeWarehouseItem(
            {
              ...src,
              seller: lot.seller,
              lockedAction: null,
              status: "Returned (No Bids)",
              folder: src.folder === "Stock" ? "Stock" : "",
              purchasedAt: nowIso
            },
            idx
          )
        );
      });
    }

    recordAuctionHistory(lot, "No Bids (Returned to Seller)", "", 0);
    pushNotification(
      `🔨 လေလံ "${title}" မှာ ဈေးခေါ်သူမရှိဘဲ အချိန်ပြည့်သွားသဖြင့် ${lot.seller} ရဲ့ Warehouse ထဲ အလိုလျောက် ပြန်ရောက်သွားပါပြီ။`,
      "warehouse",
      lot.id,
      false
    );
    return true;
  }

  const withdrawDeadline = new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString();
  const orderId = `auc_esc_${nowMs}`;

  if (winner === me) {
    state.reservedMMK = Math.max(0, state.reservedMMK - finalAmount);
    state.escrowMMK = (state.escrowMMK || 0) + finalAmount;
  }

  const buyerAddr = getNormalizedAddress("buyer");
  const pickupText = `${lot.seller || "BMK Official"} → BMK Office`;

  state.escrowOrders.unshift({
    id: orderId,
    postId: lot.id,
    buyer: winner,
    seller: lot.seller || "BMK Official",
    title,
    price: finalAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨",
    category: "Auction",
    routeType: "BMK_OFFICE_TO_BUYER",
    serviceable: hasSavedDeliveryAddress(buyerAddr) ? isDeliveryServiceable(buyerAddr) : true,
    handoverMode: "pending",
    pickupConfirmed: false,
    pickupFeeMMK: 0,
    pickupLabel: pickupText,
    dropoffLabel: hasSavedDeliveryAddress(buyerAddr)
      ? formatAddressLine(buyerAddr)
      : "Warehouse / Pending Address",
    deliveryAddress: hasSavedDeliveryAddress(buyerAddr) ? { ...buyerAddr } : null,
    deliveryRoute: "BMK Office",
    courier: "",
    trackingCode: "",
    handoverProofUrl: "",
    status: "Escrow Held",
    courierDeliveredReported: false,
    sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
    handoverAt: null,
    deliveredAt: null,
    autoReleaseAt: null,
    complaintReason: "",
    officialNote: "လေလံအနိုင်ရ Escrow ငွေထိန်းသိမ်းထားသည်။ ရောင်းသူသည် ၂၄ နာရီအတွင်း Delivery အပ်ရမည်။",
    createdAt: nowIso
  });

  if (lot.seller === me) {
    state.warehouse.unshift(
      normalizeWarehouseItem(
        {
          id: `auc_soldout_${nowMs}`,
          orderId,
          title,
          price: finalAmount,
          emoji: lot.mode === "box" ? "📦" : "🔨",
          seller: lot.seller,
          city: "Yangon",
          category: "Auction",
          folder: "Soldout",
          status: "Soldout (Pending Delivery)",
          purchasedAt: nowIso
        },
        0
      )
    );
  }

  if (winner === me) {
    const itemsToAdd =
      lot.mode === "box" && Array.isArray(lot.secretItems) && lot.secretItems.length
        ? lot.secretItems
        : [
            {
              title,
              price: finalAmount,
              emoji: "🔨",
              seller: lot.seller || "BMK Official",
              category: "Auction"
            }
          ];

    itemsToAdd.forEach((src, idx) => {
      state.warehouse.unshift(
        normalizeWarehouseItem(
          {
            orderId,
            title: src.title || title,
            price: idx === 0 ? finalAmount : Number(src.price || 0),
            emoji: src.emoji || "📦",
            mediaUrl: src.mediaUrl || "",
            seller: lot.seller || "BMK Official",
            city: src.city || "Yangon",
            category: src.category || "Auction",
            folder: "Auction Wins",
            lockedAction: null,
            status: "In Warehouse",
            purchasedAt: nowIso,
            withdrawDeadline
          },
          idx
        )
      );
    });
  }

  state.soldArchive.unshift({
    id: `auc_sold_${nowMs}`,
    postId: lot.id,
    seller: lot.seller || "BMK Official",
    buyer: winner,
    title,
    price: finalAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨",
    category: "Auction",
    soldAt: nowIso
  });

  lot.status = "Settled";
  lot.winner = winner;
  lot.settledAt = nowIso;
  if (isFeatured) state.auction.status = "Settled";

  const isUserWinner = winner === me;
  const isUserSeller = lot.seller === me;
  const outcome = isUserWinner
    ? "Won (အနိုင်ရ)"
    : isUserSeller
      ? "Sold (ရောင်းထွက်)"
      : "Lost (ရှုံးနိမ့်)";
  recordAuctionHistory(lot, outcome, winner, finalAmount);

  pushNotification(
    `🏆 လေလံအနိုင်ရရှိခြင်း: "${title}" ကို ${winner} က ${formatMMK(finalAmount)} ဖြင့် အနိုင်ရရှိပါသည်။`,
    "auction",
    lot.id,
    true
  );
  pushNotification(
    `📤 ရောင်းသူအသိပေးချက် (${lot.seller}): "${title}" လေလံအောင်သွားပါပြီ။ Warehouse ထဲတွင် Delivery အပ်ပေးပါ။`,
    "warehouse",
    orderId,
    false
  );
  return true;
}

function placeBidOnLot(lot, amount, isFeatured = false) {
  const me = session.name || "Demo Member";
  if (!lot || lot.status === "Settled" || lot.status === "Ended (No Bids)") {
    alert("ဤလေလံ ပြီးဆုံးသွားပါပြီ။");
    return false;
  }
  if (!amount || amount <= Number(lot.highestBid || 0)) {
    alert(`လက်ရှိ လေလံဈေး (${formatMMK(lot.highestBid || 0)}) ထက် ပိုများတဲ့ ဈေးထည့်ပါ။`);
    return false;
  }

  const prevBidder = lot.highestBidder;
  const prevBid = Number(lot.highestBid || 0);

  if (prevBidder === me && prevBid > 0) {
    state.availableMMK += prevBid;
    state.reservedMMK = Math.max(0, state.reservedMMK - prevBid);
  }

  if (state.availableMMK < amount) {
    if (prevBidder === me && prevBid > 0) {
      state.availableMMK -= prevBid;
      state.reservedMMK += prevBid;
    }
    alert("Available balance မလုံလောက်ပါ။");
    return false;
  }

  state.availableMMK -= amount;
  state.reservedMMK += amount;
  lot.highestBid = amount;
  lot.highestBidder = me;
  lot.bids = lot.bids || [];
  lot.bids.push({ user: me, amount, time: new Date().toISOString() });

  if (isFeatured) {
    state.auction.highestBid = amount;
    state.auction.highestBidder = me;
    state.auction.bids = lot.bids.slice();
  }

  pushNotification(
    `🔨 Bid Placed: "${lot.title || lot.item}" အတွက် ${me} က ${formatMMK(amount)} တင်လိုက်ပါပြီ။`,
    "auction",
    lot.id,
    true
  );
  saveState();
  return true;
}

function applyExpiredStorageFees(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  state.warehouse.forEach((raw, idx) => {
    const item = normalizeWarehouseItem(raw, idx);
    if (
      item.folder !== "Stock" &&
      item.folder !== "Soldout" &&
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

      const ord = state.escrowOrders.find((o) => o.id === item.orderId);
      if (ord && ord.status === "Escrow Held") {
        ord.deliveryRoute = "BMK Office";
        ord.pickupLabel = `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`;
      }
      changed = true;
    }
  });

  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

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
      ord.officialNote =
        "ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် ပစ္စည်းကို ရောင်းသူ Warehouse ထဲ ပြန်ထည့်ပြီး ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";

      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;

      state.warehouse = state.warehouse.filter((w) => w.orderId !== ord.id);
      state.warehouse.unshift(
        normalizeWarehouseItem(
          {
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
          },
          0
        )
      );

      pushNotification(
        `💸 ငွေပြန်အမ်းပြီး: ရောင်းသူက ၂၄ နာရီအတွင်း "${ord.title}" ကို Delivery မအပ်သဖြင့် ${formatMMK(ord.price)} ကို သင့် Wallet ထဲ ပြန်ထည့်ပြီး ပစ္စည်းကို ဖျက်လိုက်ပါပြီ။`,
        "bank",
        ord.id,
        true
      );
      changed = true;
    }
  });

  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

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

function processExpiredAuctions(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  if (state.auction && state.auction.status === "Open" && state.auction.endsAt) {
    if (now >= new Date(state.auction.endsAt).getTime()) {
      if (settleAuctionLot(state.auction, true)) changed = true;
    }
  }

  state.auctionLots.forEach((lot) => {
    if (lot.status === "Open" && lot.endsAt && now >= new Date(lot.endsAt).getTime()) {
      if (settleAuctionLot(lot, false)) changed = true;
    }
  });

  if (changed) {
    saveState();
    if (shouldRender) render();
  }
}

function createAutoDeliveryOrder(item, addr, routeType) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const serviceable = isDeliveryServiceable(addr);
  const isPickupByCourier = routeType === "DELIVERY_PICKUP";
  const isFromOffice = routeType === "BMK_OFFICE_TO_BUYER";
  const existingOrd = state.escrowOrders.find((o) => o.id === item.orderId);
  const orderId = existingOrd ? existingOrd.id : `dlv_${nowMs}`;
  const waybill = serviceable
    ? `${isPickupByCourier ? "EXP-PK" : "EXP-AUTO"}-${String(nowMs).slice(-6)}`
    : "";

  const pickupLabel = isPickupByCourier
    ? formatAddressLine(addr)
    : isFromOffice
      ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
      : existingOrd?.pickupLabel || `${item.seller || "BMK Seller"} Pickup (${item.city || "Myanmar"})`;

  const dropoffLabel = isPickupByCourier
    ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
    : formatAddressLine(addr);

  const payload = {
    id: orderId,
    postId: item.id,
    buyer: session.name || "Demo Member",
    seller: item.seller || "BMK Seller",
    title: item.title,
    price: Number(item.price || 0),
    emoji: item.emoji || "📦",
    category: item.category || "Warehouse",
    routeType,
    serviceable,
    pickupLabel,
    dropoffLabel,
    deliveryAddress: { ...addr },
    deliveryRoute: !serviceable
      ? "Unavailable Area"
      : isPickupByCourier
        ? "Pickup -> BMK Office"
        : isFromOffice
          ? "BMK Office -> Buyer"
          : "Direct to Buyer",
    courier: !serviceable
      ? "Unavailable"
      : isPickupByCourier
        ? "Exp Delivery (Pickup Requested)"
        : "Exp Delivery (Auto)",
    trackingCode: waybill,
    handoverProofUrl: existingOrd?.handoverProofUrl || "",
    pickupFeeMMK: isPickupByCourier ? SELLER_PICKUP_FEE_MMK : Number(existingOrd?.pickupFeeMMK || 0),
    status: !serviceable
      ? "Delivery Unavailable"
      : isPickupByCourier
        ? "Pickup Requested (Pending Courier)"
        : "Auto-Dispatched (Pending Courier)",
    courierDeliveredReported: existingOrd?.courierDeliveredReported || false,
    sellerHandoverDeadlineAt: existingOrd?.sellerHandoverDeadlineAt || null,
    dispatchedAt: nowIso,
    handoverAt: nowIso,
    deliveredAt: null,
    autoReleaseAt: null,
    complaintReason: "",
    officialNote: !serviceable
      ? "ဤလိပ်စာ/ဒေသသို့ Delivery ဘက်က ဝန်ဆောင်မှု မရနိုင်ပါ။"
      : isPickupByCourier
        ? `Delivery ကို ${formatAddressLine(addr)} မှ လာယူရန် ညွှန်ကြားပြီးပါပြီ (${waybill})။`
        : isFromOffice
          ? `BMK ရုံးမှ အလိုလျောက် Delivery အပ်ပြီးပါပြီ (${waybill})။`
          : `၁ နာရီအတွင်း ထုတ်ယူသဖြင့် ဝယ်သူလိပ်စာသို့ တိုက်ရိုက်ပို့ရန် Delivery အပ်ပြီးပါပြီ (${waybill})။`,
    createdAt: existingOrd?.createdAt || nowIso
  };

  if (existingOrd) {
    Object.assign(existingOrd, payload);
  } else {
    state.escrowOrders.unshift(payload);
  }

  pushNotification(
    serviceable
      ? `🚚 Delivery Instruction: "${item.title}" (${waybill}) — ${pickupLabel} → ${dropoffLabel}`
      : `⚠️ Delivery Unavailable: "${item.title}" အတွက် လိပ်စာသို့ Delivery ဝန်ဆောင်မှု မရောက်နိုင်ပါ။`,
    "delivery",
    orderId,
    false
  );
  return payload;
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

  document.querySelectorAll("[data-open-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.openTab === state.tab);
  });

  const titles = {
    home: activeSellerAccount
      ? `${activeSellerAccount} · Account`
      : state.lang === "my"
        ? "BMK · ပင်မစာမျက်နှာ"
        : "BMK · Feed",
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    delivery: "Delivery Services",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: "Messenger",
    notifications: state.lang === "my" ? "အသိပေးချက်များ" : "Notifications",
    bank: state.lang === "my" ? "ဘဏ်စာမျက်နှာ" : "Bank",
    settings: "Settings & Privacy",
    account: state.lang === "my" ? "အကောင့်" : "Account"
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
  const audienceTag = p.audience === "friend" ? "👥 Friend Only" : "🌐 Public";
  const r = p.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  const postTime = p.createdAt ? formatDateTimeLabel(p.createdAt) : p.time;
  const mediaSrc = resolveMediaUrl(p.mediaUrl);

  const mediaHtml =
    p.type === "video"
      ? `
        <video
          class="fb-media"
          src="${escapeHtml(mediaSrc)}"
          poster="${escapeHtml(resolveMediaUrl(p.posterUrl || ""))}"
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          playsinline
          preload="metadata"
          oncontextmenu="return false;"
        ></video>
      `
      : mediaSrc
        ? `
          <img
            class="fb-media clickable-photo"
            src="${escapeHtml(mediaSrc)}"
            data-photo-url="${escapeHtml(mediaSrc)}"
            data-photo-name="bmk-${escapeHtml(p.id)}.jpg"
            alt="${escapeHtml(p.category)}"
            loading="lazy"
          />
        `
        : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`;

  const videoLinkBarHtml =
    p.type === "video"
      ? `
        <div class="video-link-bar">
          <span class="muted">🎥 Video Link Only (No direct download)</span>
          <button type="button" class="mini-react-btn" data-copy-video-link="${escapeHtml(mediaSrc)}">🔗 Copy Link</button>
        </div>
      `
      : "";

  const authorInner = `
    <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(sellerInfo.avatarUrl))}" alt="${escapeHtml(p.seller)}" />
    <div>
      <strong>${escapeHtml(p.seller)}</strong>
      <div class="muted">${escapeHtml(postTime)} · ${escapeHtml(p.city)} · ${escapeHtml(audienceTag)}</div>
    </div>
  `;

  const authorHeadHtml = showAuthorLink
    ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>`
    : `<div class="fb-author-wrap" style="cursor:default">${authorInner}</div>`;

  const commentSectionHtml = withInlineComments
    ? `
      <div class="comment-section" id="inlineCommentSection">
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="commentInput" class="input" style="margin-bottom:0" placeholder="Comment ရေးရန်..." autocomplete="off" />
          <button type="button" id="addCommentBtn" class="btn btn-accent">Post</button>
        </div>
        <div id="commentList">
          ${
            (p.comments || [])
              .map((c) => {
                const cr = c.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
                const myCr = state.commentReactions[c.id];
                const repliesHtml = (c.replies || [])
                  .map((rItem) => {
                    const rr = rItem.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
                    const myRr = state.replyReactions[rItem.id];
                    return `
                      <div class="reply-item">
                        <div class="comment-head">
                          <strong>${escapeHtml(rItem.author)}</strong>
                          <span class="muted">${escapeHtml(rItem.time || "now")}</span>
                        </div>
                        <div class="comment-body">${escapeHtml(rItem.text)}</div>
                        <div class="comment-actions">
                          ${Object.entries(REACTIONS)
                            .map(
                              ([k, m]) => `
                            <button type="button" class="mini-react-btn ${myRr === k ? "active" : ""}" data-reply-react="${c.id}:${rItem.id}:${k}">
                              ${m.icon} ${rr[k] || 0}
                            </button>
                          `
                            )
                            .join("")}
                        </div>
                      </div>
                    `;
                  })
                  .join("");

                const replyBoxHtml =
                  activeReplyCommentId === c.id
                    ? `
                      <div style="display:flex;gap:6px;margin-top:8px">
                        <input id="replyInput-${c.id}" class="input" style="margin-bottom:0" placeholder="Reply ရေးရန်..." autocomplete="off" />
                        <button type="button" class="btn btn-accent" data-send-reply="${c.id}">Reply</button>
                      </div>
                    `
                    : "";

                return `
                  <div class="comment-item">
                    <div class="comment-head">
                      <strong>${escapeHtml(c.author)}</strong>
                      <span class="muted">${escapeHtml(c.time || "now")}</span>
                    </div>
                    <div class="comment-body">${escapeHtml(c.text)}</div>
                    <div class="comment-actions">
                      ${Object.entries(REACTIONS)
                        .map(
                          ([k, m]) => `
                        <button type="button" class="mini-react-btn ${myCr === k ? "active" : ""}" data-comment-react="${c.id}:${k}">
                          ${m.icon} ${cr[k] || 0}
                        </button>
                      `
                        )
                        .join("")}
                      <button type="button" class="mini-react-btn" data-toggle-reply="${c.id}">↩ Reply</button>
                    </div>
                    <div class="reply-list">${repliesHtml}</div>
                    ${replyBoxHtml}
                  </div>
                `;
              })
              .join("") || `<p class="muted">Comment မရှိသေးပါ။</p>`
          }
        </div>
      </div>
    `
    : "";

  return `
    <article class="card fb-post" data-post-id="${p.id}">
      <div class="fb-post-head">
        ${authorHeadHtml}
        <span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span>
      </div>
      <div class="fb-caption">${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>
      <div class="fb-price-bar">
        <span class="muted">${escapeHtml(p.category)}</span>
        <span class="price">${formatMMK(p.price)}</span>
      </div>
      <div class="fb-media-wrap">${mediaHtml}</div>
      ${videoLinkBarHtml}
      <div class="fb-stats">
        <span>👍 ${r.like || 0} · ❤️ ${r.love || 0} · 😂 ${r.haha || 0} · 😡 ${r.angry || 0} (${totalReact})</span>
        <span>${totalComments} comments · ${p.shares || 0} shares</span>
      </div>
      <div class="fb-actions">
        <div class="reaction-picker-wrap">
          <div class="reaction-picker ${openReactionPostId === p.id ? "open" : ""}">
            ${Object.entries(REACTIONS)
              .map(
                ([key, meta]) => `
              <button type="button" class="reaction-opt" data-react-post="${p.id}" data-react-key="${key}" title="${meta.labelEn}">${meta.icon}</button>
            `
              )
              .join("")}
          </div>
          <button type="button" class="fb-action-btn ${myReaction ? "active" : ""}" data-toggle-picker="${p.id}" style="width:100%">
            ${activeMeta.icon} ${myReaction ? (state.lang === "my" ? activeMeta.labelMy : activeMeta.labelEn) : "Like"}
          </button>
        </div>
        <button type="button" class="fb-action-btn ${withInlineComments ? "active" : ""}" data-comment-post="${p.id}">💬 Comment</button>
        <button type="button" class="fb-action-btn" data-share-post="${p.id}">↗️ Share</button>
        <button type="button" class="fb-action-btn ${isSaved ? "active" : ""}" data-save-post="${p.id}">🔖 ${isSaved ? "Saved" : "Save"}</button>
        <button type="button" class="fb-action-btn buy-btn" data-buy-post="${p.id}">🛒 ဝယ်</button>
      </div>
      ${commentSectionHtml}
    </article>
  `;
}

function renderSellerAccountPage(sellerName) {
  const info = getSellerInfo(sellerName);
  const sellerPosts = state.posts.filter((p) => p.seller === sellerName && !p.sold);
  const sellerSold = state.soldArchive.filter((s) => s.seller === sellerName);
  const isFollowed = state.followedSellers.includes(sellerName);
  const ps = state.privacySettings || emptyPrivacySettings();
  const canSeeEarnings = canViewerSeeSection(sellerName, ps.earningsAndBalance, ps.customFriends);
  const canSeeFriends = canViewerSeeSection(sellerName, ps.friendsList, ps.customFriends);

  return `
    <div class="thread-topbar">
      <button type="button" id="backToFeedFromAccountBtn" class="btn btn-outline">← Newsfeed သို့ ပြန်ရန်</button>
      <span class="muted">Account Profile</span>
    </div>
    <div class="card">
      <div class="fb-author-wrap" style="cursor:default;margin-bottom:10px">
        <img class="avatar-img lg" src="${escapeHtml(resolveMediaUrl(info.avatarUrl))}" alt="${escapeHtml(sellerName)}" />
        <div>
          <h3 style="margin:0">${escapeHtml(sellerName)}</h3>
          <div class="muted">${escapeHtml(info.city)} · ${escapeHtml(info.rating)} · Joined ${escapeHtml(info.joined)}</div>
          <div class="muted">${sellerPosts.length} Active Posts · ${sellerSold.length} Sold${canSeeFriends ? ` · ${(state.friendsList || []).length} Friends` : ""}</div>
        </div>
      </div>
      <p style="font-size:13px;margin:0 0 12px">${escapeHtml(info.bio)}</p>
      ${canSeeEarnings ? `<div class="price" style="margin-bottom:10px">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div>` : `<div class="muted" style="margin-bottom:10px">🔒 Earnings & Balance hidden by privacy</div>`}
      <button type="button" id="followSellerBtn" class="btn ${isFollowed ? "btn-outline" : "btn-accent"}">
        ${isFollowed ? "Following ✓" : "+ Follow"}
      </button>
    </div>

    <div class="card">
      <strong>Sold Items (${sellerSold.length})</strong>
      ${
        sellerSold
          .map(
            (s) => `
          <div class="sold-archive-row">
            <div>
              <strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong>
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateTimeLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `
          )
          .join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
      }
    </div>

    ${sellerPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: false })).join("")}
  `;
}

function renderHome() {
  if (activeSellerAccount) return renderSellerAccountPage(activeSellerAccount);
  if (activePostThreadId) {
    const post = state.posts.find((p) => p.id === activePostThreadId && !p.sold);
    if (post) {
      return `
        <div class="thread-topbar">
          <button type="button" id="backToFeedBtn" class="btn btn-outline">← Newsfeed သို့ ပြန်ရန်</button>
          <span class="muted">Post & Comments</span>
        </div>
        ${renderPostCard(post, { withInlineComments: true, showAuthorLink: true })}
      `;
    }
    activePostThreadId = null;
  }

  if (looksLikePhone(state.search)) state.search = "";
  const q = state.search.trim().toLowerCase();
  const filtered = state.posts.filter((p) => {
    if (p.sold) return false;
    const matchType = state.filterType === "all" || p.type === state.filterType;
    const matchSearch =
      !q ||
      (p.captionMy || "").toLowerCase().includes(q) ||
      (p.captionEn || "").toLowerCase().includes(q) ||
      (p.seller || "").toLowerCase().includes(q) ||
      (p.city || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const filters = [
    { key: "all", label: state.lang === "my" ? "အားလုံး" : "All" },
    { key: "photo", label: state.lang === "my" ? "ပုံ (Photo)" : "Photo" },
    { key: "video", label: state.lang === "my" ? "ဗီဒီယို (Video)" : "Video" }
  ];
  const myInfo = getSellerInfo(session.name);

  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}">
      <input
        id="searchInput"
        name="bmk_search_query"
        type="text"
        class="search-box"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-lpignore="true"
        placeholder="${state.lang === "my" ? "စိတ်ကြိုက်ရှာရန်..." : "Search anything..."}"
        value="${escapeHtml(state.search)}"
      />
    </div>
    <div class="card create-post-trigger">
      <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(myInfo.avatarUrl))}" alt="Me" />
      <button type="button" id="openCreatePostBtn" class="create-post-btn">
        ${state.lang === "my" ? "ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) တင်ရန်..." : "Post photo or video (max 3 mins)..."}
      </button>
    </div>
    <div class="chips">
      ${filters.map((f) => `<button type="button" class="chip ${state.filterType === f.key ? "active" : ""}" data-ftype="${f.key}">${f.label}</button>`).join("")}
    </div>
    ${filtered.map((p) => renderPostCard(p, { withInlineComments: false, showAuthorLink: true })).join("") || `<div class="card muted">ရှာဖွေမှုနဲ့ ကိုက်ညီတဲ့ Post မတွေ့ပါ။</div>`}
  `;
}

function getWarehouseGroupLabel(item) {
  return item.folder && item.folder.trim()
    ? `📁 ${item.folder.trim()}`
    : `🏷️ ${item.category || "General"} (Auto)`;
}

function renderWarehouse() {
  const allItems = state.warehouse.map(normalizeWarehouseItem);
  const visibleItems = allItems.filter(
    (i) => !["Listed Resell", "In Auction", "In Box Auction"].includes(i.status)
  );

  const totalSpent = visibleItems.reduce((sum, i) => sum + Number(i.price || 0), 0);
  const boxDraftCount = state.boxDraftIds.filter((id) => visibleItems.some((i) => i.id === id)).length;
  const savedAddr = getNormalizedAddress("buyer");
  const addrReady = hasSavedDeliveryAddress(savedAddr);

  const filterTabs = [
    { key: "auto", label: "Auto / Folder" },
    { key: "folder", label: "My Folders" },
    { key: "category", label: "By Category" },
    { key: "date", label: "By Date" }
  ];

  const customFolders = [...new Set(visibleItems.map((i) => i.folder).filter(Boolean))];
  const categories = ["All", ...new Set(visibleItems.map((i) => i.category))];

  let subBar = "";
  let list = visibleItems.slice();

  if (state.warehouseFilter === "folder") {
    const folderOpts = ["All", ...customFolders];
    subBar = `<div class="chips">${folderOpts.map((f) => `<button type="button" class="chip ${state.warehouseFolder === f ? "active" : ""}" data-wh-folder="${escapeHtml(f)}">📁 ${escapeHtml(f)}</button>`).join("")}</div>`;
    if (state.warehouseFolder !== "All") list = list.filter((i) => i.folder === state.warehouseFolder);
  } else if (state.warehouseFilter === "category") {
    subBar = `<div class="chips">${categories.map((c) => `<button type="button" class="chip ${state.warehouseCategory === c ? "active" : ""}" data-wh-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}</div>`;
    if (state.warehouseCategory !== "All") list = list.filter((i) => i.category === state.warehouseCategory);
  } else if (state.warehouseFilter === "date") {
    list.sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));
  }

  const storageNoticeCardHtml = `
    <div class="card box-draft-banner" style="border-left:4px solid #d97706">
      <strong>📢 Warehouse အသိပေးစာ (0.1% ထိန်းသိမ်းခ & Delivery ဝန်ဆောင်ခ)</strong>
      <div class="muted" style="margin-top:4px;line-height:1.5">
        ဝယ်လို့ရလာတာ / လေလံအောင်လာတဲ့ ပစ္စည်းကို <strong>၁ နာရီအတွင်း မထုတ်ရင် BMK ရုံးက ပြန်ထုတ်ရပြီး ထိန်းသိမ်းခ 0.1%</strong> ပေးရပါမည်။ <strong>Delivery ဝန်ဆောင်ခတိုင်းကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်</strong>။
      </div>
    </div>
  `;

  const addressCardHtml = `
    <div class="card card-row">
      <div style="flex:1">
        <strong>📍 Delivery လိပ်စာ (Account Saved)</strong>
        <div class="muted" style="margin-top:4px">${escapeHtml(addrReady ? formatAddressLine(savedAddr) : "လိပ်စာ မထည့်ရသေးပါ — ထုတ်ယူမည် နှိပ်သည့်အခါ တစ်ခါတည်း ထည့်နိုင်ပါသည်။")}</div>
      </div>
      <button type="button" id="editAccountAddressBtn" class="btn btn-outline">${addrReady ? "Edit" : "Add"}</button>
    </div>
  `;

  const boxBannerHtml =
    boxDraftCount > 0
      ? `
        <div class="card box-draft-banner">
          <strong>📦 Box လေလံ Draft (${boxDraftCount} မျိုး)</strong>
          <div class="muted" style="margin-top:4px">
            ${boxDraftCount < 2 ? "၂ မျိုးနဲ့အထက် ရှိမှ Box လေလံတင်ခွင့်ရမယ်။" : "Box ဈေးကို စုစုပေါင်း 20% - 50% ကြား သတ်မှတ်ပြီး လေလံတင်နိုင်ပါပြီ။"}
          </div>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button type="button" id="openBoxAuctionBtn" class="btn btn-primary" style="flex:1">Box လေလံတင်မည်</button>
            <button type="button" id="clearBoxDraftBtn" class="btn btn-outline">Clear</button>
          </div>
        </div>
      `
      : "";

  const groups = new Map();
  list.forEach((item) => {
    const key = getWarehouseGroupLabel(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  const groupedHtml = groups.size
    ? [...groups.entries()]
        .map(
          ([groupName, groupItems]) => `
        <div class="warehouse-group-title">${escapeHtml(groupName)} (${groupItems.length})</div>
        ${groupItems
          .map((item) => {
            const isStock = item.folder === "Stock";
            const isSoldout = item.folder === "Soldout";
            const isBoughtOrWon = !isStock && !isSoldout;
            const inBox = state.boxDraftIds.includes(item.id);
            const lock = item.lockedAction || (inBox ? "box" : null);
            const isLockedByOther = (actionName) => lock !== null && lock !== actionName;
            const within1Hour =
              Date.now() < new Date(item.withdrawDeadline).getTime() && !lock;
            const withdrawLabel =
              item.status === "Stored at BMK Office"
                ? "1. BMK ရုံးမှ ပြန်ထုတ်မယ် (0.1% Fee)"
                : within1Hour
                  ? `1. ထုတ်ယူမယ် (${formatCountdown(item.withdrawDeadline)})`
                  : "1. BMK ရုံးမှ ပြန်ထုတ်မယ် (0.1% Fee)";

            let actionsHtml = "";
            if (isStock) {
              actionsHtml = `
                <div class="warehouse-action-grid" style="margin-top:8px">
                  <button type="button" class="wh-act-btn accent ${lock === "resell" ? "selected-lock" : ""}" data-wh-resell="${escapeHtml(item.id)}">ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${lock === "auction" ? "selected-lock" : ""}" data-wh-auction="${escapeHtml(item.id)}">လေလံတင်မယ်</button>
                </div>
                <div class="muted" style="margin-top:6px">🛒 အခြားသူ ဝယ်ယူခြင်း မရှိသေးပါ (Soldout ဖြစ်မှ Delivery ခလုတ် ပေါ်လာပါမည်)</div>
              `;
            } else if (isSoldout) {
              actionsHtml = `
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                  <button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(item.orderId)}">📤 Delivery အပ်မည်</button>
                  <button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(item.orderId)}">🚚 Delivery ကလာယူမည်</button>
                </div>
              `;
            } else {
              actionsHtml = `
                <div class="warehouse-action-grid">
                  <button type="button" class="wh-act-btn ${lock === "withdraw" ? "selected-lock" : ""} ${isLockedByOther("withdraw") ? "locked" : ""}" data-wh-withdraw="${escapeHtml(item.id)}" ${isLockedByOther("withdraw") ? "disabled" : ""}>${escapeHtml(withdrawLabel)}</button>
                  <button type="button" class="wh-act-btn accent ${lock === "resell" ? "selected-lock" : ""} ${isLockedByOther("resell") ? "locked" : ""}" data-wh-resell="${escapeHtml(item.id)}" ${isLockedByOther("resell") ? "disabled" : ""}>2. ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${lock === "auction" ? "selected-lock" : ""} ${isLockedByOther("auction") ? "locked" : ""}" data-wh-auction="${escapeHtml(item.id)}" ${isLockedByOther("auction") ? "disabled" : ""}>3. လေလံတင်မယ်</button>
                  <button type="button" class="wh-act-btn box ${lock === "box" ? "selected-lock" : ""} ${isLockedByOther("box") ? "locked" : ""}" data-wh-box-add="${escapeHtml(item.id)}" ${isLockedByOther("box") ? "disabled" : ""}>${inBox ? "4. Box ထဲမှာ ✓" : "4. Box ပုံစံနဲ့လေလံတင်မယ်"}</button>
                </div>
                <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="mini-react-btn" data-wh-folder-edit="${escapeHtml(item.id)}">📁 Folder သတ်မှတ်/ပြောင်း</button>
                </div>
              `;
            }

            return `
            <article class="card card-row">
              <div class="thumb">${escapeHtml(item.emoji)}</div>
              <div style="flex:1">
                <strong>${escapeHtml(item.title)}</strong>
                <div class="price">${isStock ? "ရောင်းဈေး" : "ဝယ်ရင်း"}: ${formatMMK(item.price)}</div>
                <div class="muted" style="font-size:11px;margin-top:2px">🕒 ${escapeHtml(formatDateTimeLabel(item.purchasedAt))}</div>
                ${isBoughtOrWon ? `<div class="muted" style="font-size:11px;margin-top:2px">⏳ 1h Withdraw Deadline: ${escapeHtml(formatDateTimeLabel(item.withdrawDeadline))}</div>` : ""}
                <div class="muted" style="font-size:12px;margin-top:4px;color:#d97706">📢 Delivery ဝန်ဆောင်ခတိုင်းကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်။</div>
                <div class="warehouse-item-meta">
                  <span class="status-badge ${isSoldout ? "courier" : isStock ? "" : item.status === "Delivery Unavailable" ? "dispute" : ""}">${escapeHtml(item.status)}</span>
                  <span class="type-pill">${escapeHtml(item.category)}</span>
                  <span class="type-pill">${item.folder ? `📁 ${escapeHtml(item.folder)}` : "Auto Category"}</span>
                  ${item.trackingCode ? `<span class="type-pill">🔖 ${escapeHtml(item.trackingCode)}</span>` : ""}
                  ${item.storageFeeApplied ? `<span class="status-badge dispute">0.1% Fee: ${formatMMK(item.storageFeeMMK)}</span>` : ""}
                </div>
                ${actionsHtml}
              </div>
            </article>
          `;
          })
          .join("")}
      `
        )
        .join("")
    : `<div class="card"><p class="muted" style="margin:0">Warehouse ထဲမှာ ပစ္စည်းမရှိပါ။</p></div>`;

  return `
    <div class="card">
      <h3 style="margin:0">${state.lang === "my" ? "သိုလှောင်ရုံ (Warehouse)" : "Warehouse"}</h3>
      <div class="warehouse-stats">
        <div class="stat-box"><span class="muted">Items</span><strong>${visibleItems.length}</strong></div>
        <div class="stat-box"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
        <div class="stat-box"><span class="muted">BMK Fee & Delivery</span><strong>${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</strong></div>
      </div>
      <div class="muted" style="margin-top:6px">Total Warehouse Value: ${formatMMK(totalSpent)}</div>
    </div>
    ${storageNoticeCardHtml}
    ${addressCardHtml}
    <div class="chips">
      ${filterTabs.map((t) => `<button type="button" class="chip ${state.warehouseFilter === t.key ? "active" : ""}" data-wh-tab="${t.key}">${t.label}</button>`).join("")}
    </div>
    ${subBar}
    ${boxBannerHtml}
    ${groupedHtml}
  `;
}

function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  const orders = state.escrowOrders || [];

  return `
    <div class="card">
      <h3 style="margin:0">🚚 Delivery Services (BMK Partner Hub)</h3>
      <div class="muted" style="margin-top:4px">
        Delivery ဝန်ဆောင်ခတိုင်းကို <strong>BMK App သို့ တိုက်ရိုက်</strong> ပေးသွင်းရမည်။ BMK ရုံးကပို့တဲ့ Delivery တိုင်းအတွက် ဝယ်သူအကောင့်မှာ <strong>ပစ္စည်းလက်ခံရရှိပြီ</strong> နှင့် <strong>Complain တက်မည်</strong> ခလုတ် ၂ ခုသာ ရှိပါမည် (Delivery က ပို့ပြီးကြောင်း မတင်ပြရသေးရင် နှိပ်မရပါ)။
      </div>
    </div>

    ${
      orders.length
        ? orders
            .map((ord) => {
              const isSeller = ord.seller === me;
              const isBuyer = ord.buyer === me;
              const isPendingAuto = ord.status === "Delivered Pending Auto-Release";
              const isDeliveredReported = Boolean(ord.courierDeliveredReported || isPendingAuto);
              const isAutoDispatched =
                ord.status === "Auto-Dispatched (Pending Courier)" ||
                ord.status === "Pickup Requested (Pending Courier)";
              const isUnavailable = ord.serviceable === false || ord.status === "Delivery Unavailable";
              const badgeClass =
                ord.status === "Released" || ord.status === "Refunded"
                  ? "done"
                  : ord.status === "Dispute Review" ||
                      isUnavailable ||
                      ord.status === "Returned (24h Timeout)"
                    ? "dispute"
                    : ord.status === "Pending Courier Verification" || isPendingAuto || isAutoDispatched
                      ? "courier"
                      : "";

              const feePreview = calcFee01Percent(ord.price);
              const pickupFee = Number(ord.pickupFeeMMK || 0);
              const pickupText =
                ord.pickupLabel ||
                (ord.deliveryRoute === "BMK Office -> Buyer" || ord.deliveryRoute === "BMK Office"
                  ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
                  : `${ord.seller} Pickup`);
              const dropoffText =
                ord.dropoffLabel ||
                (ord.deliveryAddress ? formatAddressLine(ord.deliveryAddress) : "လိပ်စာ မထည့်ရသေးပါ");

              const isBuyerViewOnly = isBuyer && !isSeller;

              return `
                <article class="card">
                  <div class="card-row">
                    <div>
                      <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                      <div class="muted">Seller: ${escapeHtml(ord.seller)} → Buyer: ${escapeHtml(ord.buyer)}</div>
                      <div class="price">${formatMMK(ord.price)} <span class="muted">(0.1% Fee: ${formatMMK(feePreview)}${pickupFee ? ` · Delivery Fee → BMK: ${formatMMK(pickupFee)}` : ""})</span></div>
                      <div class="muted" style="font-size:11px;margin-top:2px">🕒 အချိန်: ${escapeHtml(formatDateTimeLabel(ord.createdAt))}${ord.deliveredAt ? ` · ပို့ပြီးချိန်: ${escapeHtml(formatDateTimeLabel(ord.deliveredAt))}` : ""}</div>
                    </div>
                    <span class="status-badge ${badgeClass}">${escapeHtml(ord.status)}</span>
                  </div>

                  ${
                    isUnavailable
                      ? `<div class="error-text" style="margin-top:8px">⚠️ ဤလိပ်စာ/ဒေသသို့ Delivery ဘက်က ဝန်ဆောင်မှု မရနိုင်ပါ။</div>`
                      : ""
                  }

                  ${
                    ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt
                      ? `<div class="status-badge courier" style="display:inline-block;margin-top:8px">⏱️ 24h Handover Timer: <span data-handover-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerHandoverDeadlineAt)}</span></div>`
                      : ""
                  }

                  <div class="checkout-summary" style="margin-top:8px">
                    <div class="checkout-row"><span class="muted">📥 ယူမည့်နေရာ (Pickup)</span><strong>${escapeHtml(pickupText)}</strong></div>
                    <div class="checkout-row"><span class="muted">📤 ပို့မည့်နေရာ (Dropoff)</span><strong>${escapeHtml(dropoffText)}</strong></div>
                  </div>

                  <div class="warehouse-item-meta" style="margin-top:8px">
                    <span class="type-pill">📍 Route: ${escapeHtml(ord.deliveryRoute || "BMK Office")}</span>
                    <span class="type-pill">🚚 ${escapeHtml(ord.courier || "Not handed over")}</span>
                    <span class="type-pill">🔖 ${escapeHtml(ord.trackingCode || "Pending Courier Code")}</span>
                    ${ord.handoverProofUrl ? `<a class="mini-react-btn" href="${escapeHtml(ord.handoverProofUrl)}" target="_blank" rel="noopener">🧾 ပြေစာကြည့်ရန်</a>` : ""}
                  </div>

                  ${
                    isPendingAuto && ord.autoReleaseAt
                      ? `<div class="status-badge courier" style="display:inline-block;margin-top:8px">⏱️ 1h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></div>`
                      : ""
                  }
                  ${ord.complaintReason ? `<div class="error-text">Complain: ${escapeHtml(ord.complaintReason)}</div>` : ""}
                  ${ord.officialNote ? `<div class="muted" style="margin-top:8px">${escapeHtml(ord.officialNote)}</div>` : ""}

                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
                    ${
                      isBuyerViewOnly
                        ? ord.status !== "Released" &&
                          ord.status !== "Refunded" &&
                          ord.status !== "Returned (24h Timeout)"
                          ? `
                            <button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}" ${isDeliveredReported ? "" : "disabled"} style="${isDeliveredReported ? "" : "opacity:0.5;cursor:not-allowed"}">✓ ပစ္စည်းလက်ခံရရှိပြီ</button>
                            <button type="button" class="mini-react-btn" data-escrow-complain="${escapeHtml(ord.id)}" ${isDeliveredReported ? "" : "disabled"} style="${isDeliveredReported ? "" : "opacity:0.5;cursor:not-allowed"}">⚠️ Complain တက်မည်</button>
                          `
                          : ""
                        : `
                          ${
                            isSeller && ord.status === "Escrow Held"
                              ? `
                                <button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်မည်</button>
                                <button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">🚚 Delivery ကလာယူမည်</button>
                              `
                              : ""
                          }
                          ${
                            isSeller && ord.status === "Pickup Requested (Pending Courier)"
                              ? `<button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">🧾 Code / ပြေစာ ဖြည့်ပြီး အပ်ပြီးကြောင်း တင်မည်</button>`
                              : ""
                          }
                          ${
                            (ord.status === "Pending Courier Verification" || isAutoDispatched) && !isUnavailable
                              ? `
                                <button type="button" class="mini-react-btn" data-mark-delivered="${escapeHtml(ord.id)}">📦 Delivery ပို့ပြီးကြောင်း တင်ပြမည်</button>
                                <button type="button" class="mini-react-btn active" data-bmk-confirm="${escapeHtml(ord.id)}">🏛️ BMK Confirm & Release (0.1% Fee)</button>
                              `
                              : ""
                          }
                          ${
                            ord.status === "Dispute Review"
                              ? `
                                <button type="button" class="mini-react-btn active" data-official-refund="${escapeHtml(ord.id)}">🏢 Refund</button>
                                <button type="button" class="mini-react-btn" data-official-release="${escapeHtml(ord.id)}">🏢 Release</button>
                              `
                              : ""
                          }
                        `
                    }
                  </div>
                </article>
              `;
            })
            .join("")
        : `<div class="card muted">လက်ရှိ ပို့ဆောင်ရန် Order မရှိသေးပါ။</div>`
    }
  `;
}

function renderAuction() {
  const a = state.auction || {
    item: "Demo Lot",
    seller: "BMK Official",
    highestBid: 0,
    highestBidder: "",
    status: "Open",
    endsAt: "",
    bids: []
  };
  const me = session.name || "Demo Member";
  const featuredOpen = a.status === "Open";

  const lotsHtml = state.auctionLots
    .map((lot) => {
      const isOwner = lot.seller === me;
      const isOpen = lot.status === "Open";
      const isHighestMe = lot.highestBidder === me;
      const secretListHtml =
        lot.mode === "box"
          ? isOwner
            ? `<div class="muted" style="margin-top:6px">🔒 Owner Secret Contents: ${(lot.secretItems || []).map((x) => escapeHtml(x.title)).join(", ")}</div>`
            : `<div class="muted" style="margin-top:6px">📦 Mystery Box · ပစ္စည်း ${lot.itemsCount} မျိုး ပါဝင်သည်</div>`
          : "";

      const statusBadge =
        lot.status === "Settled"
          ? `<span class="status-badge done">ပြီးဆုံး · Winner: ${escapeHtml(lot.winner || lot.highestBidder)}</span>`
          : lot.status === "Ended (No Bids)"
            ? `<span class="status-badge dispute">Bid မရှိ (ပြန်ရောက်ပြီး)</span>`
            : `<span class="status-badge courier">⏱️ <span data-auction-timer-lot="${escapeHtml(lot.id)}">${formatCountdown(lot.endsAt)}</span></span>`;

      return `
      <div class="card">
        <div class="card-row">
          <div>
            <strong>${lot.mode === "box" ? "📦 Box Auction" : "🔨 Single Auction"} · ${escapeHtml(lot.title)}</strong>
            ${lot.caption ? `<div style="font-size:13px;margin:4px 0">${escapeHtml(lot.caption)}</div>` : ""}
            <div class="muted">Seller: ${escapeHtml(lot.seller)} · Start: ${formatMMK(lot.startPrice)} · Highest: <strong class="price">${formatMMK(lot.highestBid)}</strong></div>
            <div class="muted">Leader: ${escapeHtml(lot.highestBidder || "None")} ${isHighestMe ? "(You)" : ""}</div>
            <div class="muted" style="font-size:11px;margin-top:2px">🕒 တင်ချိန်: ${escapeHtml(formatDateTimeLabel(lot.createdAt))}</div>
          </div>
          ${statusBadge}
        </div>
        ${secretListHtml}
        ${
          isOpen
            ? `
              <div style="margin-top:10px;display:flex;gap:8px">
                <input type="number" class="input bid-lot-input" data-lot-id="${escapeHtml(lot.id)}" style="margin-bottom:0" placeholder="Bid (MMK)" min="${lot.highestBid + 1000}" step="1000" />
                <button type="button" class="btn btn-primary" data-bid-lot="${escapeHtml(lot.id)}">Bid</button>
              </div>
              <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
                <span class="muted">${(lot.bids || []).length} bids</span>
                <button type="button" class="mini-react-btn active" data-settle-lot="${escapeHtml(lot.id)}">🏆 Settle Winner</button>
              </div>
            `
            : `<div class="muted" style="margin-top:8px">ပြီးဆုံးချိန်: ${escapeHtml(formatDateTimeLabel(lot.settledAt))}</div>`
        }
      </div>
    `;
    })
    .join("");

  const historyHtml = `
    <div class="card">
      <strong>📜 Auction History (အောင်/ရှုံး မှတ်တမ်း - ${state.auctionHistory.length})</strong>
      ${
        state.auctionHistory
          .map(
            (h) => `
          <div class="sold-archive-row" style="margin-top:8px">
            <div>
              <strong>${h.mode === "box" ? "📦" : "🔨"} ${escapeHtml(h.title)}</strong>
              <div class="muted">Seller: ${escapeHtml(h.seller)} · Winner: ${escapeHtml(h.winner)}</div>
              <div class="muted" style="font-size:11px">🕒 ${escapeHtml(formatDateTimeLabel(h.settledAt))}</div>
            </div>
            <div style="text-align:right">
              <span class="status-badge ${h.outcome.includes("Won") || h.outcome.includes("Sold") ? "done" : "dispute"}">${escapeHtml(h.outcome)}</span>
              ${h.finalAmount ? `<div class="price" style="font-size:12px;margin-top:4px">${formatMMK(h.finalAmount)}</div>` : ""}
            </div>
          </div>
        `
          )
          .join("") || `<div class="muted" style="margin-top:6px">လေလံမှတ်တမ်း မရှိသေးပါ။</div>`
      }
    </div>
  `;

  return `
    <div class="card wallet-banner">
      <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Escrow</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
    </div>
    ${lotsHtml}
    <div class="card">
      <div class="card-row">
        <div>
          <strong>${escapeHtml(a.item || a.title)}</strong>
          <div class="muted">Seller: ${escapeHtml(a.seller)} · Highest: <strong class="price">${formatMMK(a.highestBid)}</strong></div>
          <div class="muted">Leader: ${escapeHtml(a.highestBidder || "None")}</div>
        </div>
        <span class="status-badge ${featuredOpen ? "courier" : "done"}">
          ${featuredOpen ? `⏱️ <span data-auction-timer-featured="1">${formatCountdown(a.endsAt)}</span>` : a.status}
        </span>
      </div>
      ${
        featuredOpen
          ? `
            <div style="margin-top:10px;display:flex;gap:8px">
              <input id="bidInput" type="number" class="input" style="margin-bottom:0" placeholder="Your bid (MMK)" min="${(a.highestBid || 0) + 1000}" step="1000" />
              <button type="button" id="bidBtn" class="btn btn-primary">Confirm Bid</button>
            </div>
            <div style="margin-top:8px;text-align:right">
              <button type="button" id="settleFeaturedBtn" class="mini-react-btn active">🏆 Settle Winner</button>
            </div>
          `
          : ""
      }
    </div>
    <div class="card">
      <strong>Bid history (Featured)</strong>
      ${(a.bids || []).slice().reverse().map((b) => `<div class="muted" style="margin-top:6px">${escapeHtml(b.user)} · ${formatMMK(b.amount)} · ${escapeHtml(formatDateTimeLabel(b.time))}</div>`).join("") || `<div class="muted" style="margin-top:6px">Bid မရှိသေးပါ။</div>`}
    </div>
    ${historyHtml}
  `;
}

function openCallModal(thread, mode) {
  if (callTimerInterval) {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
  }
  const isVideo = mode === "video";
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isVideo ? "📹 Video Call" : "📞 Audio Call";
  document.getElementById("modalBody").innerHTML = `
    <div style="text-align:center;padding:18px 8px">
      <div style="position:relative;display:inline-block;margin-bottom:12px">
        <img src="${escapeHtml(resolveMediaUrl(thread.avatar || DEFAULT_AVATAR))}" alt="${escapeHtml(thread.name)}" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid #1877f2" />
        ${isVideo ? `<span style="position:absolute;right:0;bottom:0;background:#1877f2;color:#fff;font-size:11px;padding:3px 7px;border-radius:999px">CAM</span>` : ""}
      </div>
      <h3 style="margin:0">${escapeHtml(thread.name)}</h3>
      <div id="callStatusLabel" class="muted" style="margin-top:4px">${isVideo ? "Video ခေါ်ဆိုနေသည်..." : "Audio ခေါ်ဆိုနေသည်..."}</div>
      <div id="callDurationLabel" style="font-size:18px;font-weight:700;margin-top:8px">00:00</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px">
        <button type="button" id="toggleMuteCallBtn" class="btn btn-outline">🎤 Mute</button>
        ${isVideo ? `<button type="button" id="toggleCamCallBtn" class="btn btn-outline">📷 Camera Off</button>` : ""}
        <button type="button" id="endCallBtn" class="btn btn-primary" style="background:#dc2626;border-color:#dc2626">📵 ဖုန်းချမည်</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  let sec = 0;
  let muted = false;
  let camOff = false;
  const statusEl = document.getElementById("callStatusLabel");
  const durEl = document.getElementById("callDurationLabel");

  const ringTimeout = setTimeout(() => {
    if (statusEl) statusEl.textContent = isVideo ? "Video Call ချိတ်ဆက်ပြီး" : "Audio Call ချိတ်ဆက်ပြီး";
  }, 1200);

  callTimerInterval = setInterval(() => {
    sec += 1;
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    if (durEl) durEl.textContent = `${mm}:${ss}`;
  }, 1000);

  const muteBtn = document.getElementById("toggleMuteCallBtn");
  if (muteBtn) {
    muteBtn.onclick = () => {
      muted = !muted;
      muteBtn.textContent = muted ? "🔇 Unmute" : "🎤 Mute";
    };
  }
  const camBtn = document.getElementById("toggleCamCallBtn");
  if (camBtn) {
    camBtn.onclick = () => {
      camOff = !camOff;
      camBtn.textContent = camOff ? "📷 Camera On" : "📷 Camera Off";
    };
  }

  const endCall = () => {
    clearTimeout(ringTimeout);
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
    thread.messages.push({
      id: `m_call_${Date.now()}`,
      sender: session.name || "Me",
      text: `${isVideo ? "📹 Video call" : "📞 Audio call"} (${durEl ? durEl.textContent : "00:00"})`,
      me: true,
      time: formatDateTimeLabel(new Date().toISOString())
    });
    saveState();
    modal.classList.add("hidden");
    render();
  };

  document.getElementById("endCallBtn").onclick = endCall;
}

function renderChat() {
  if (!state.activeChatThreadId) {
    return `
      <div class="card" style="padding:8px 12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong style="font-size:16px">Chats</strong>
          <span class="muted">Messenger · Audio & Video Call</span>
        </div>
        ${state.chatThreads
          .map((t) => {
            const last = t.messages[t.messages.length - 1];
            return `
              <button type="button" class="fb-author-wrap" data-open-thread="${escapeHtml(t.id)}" style="width:100%;padding:10px 6px;border-bottom:1px solid var(--border, #e5e7eb);text-align:left">
                <div style="position:relative">
                  <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(t.avatar))}" alt="${escapeHtml(t.name)}" />
                  ${t.online ? `<span style="position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#22c55e;border:2px solid #fff"></span>` : ""}
                </div>
                <div style="flex:1;min-width:0">
                  <strong>${escapeHtml(t.name)}</strong>
                  <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(last ? last.text : "No messages yet")}</div>
                </div>
                <span class="muted" style="font-size:11px">${escapeHtml(last ? last.time : "")}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId) || state.chatThreads[0];
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid #e5e7eb">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <button type="button" id="backToChatListBtn" class="btn btn-outline" style="padding:4px 10px">←</button>
          <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(thread.avatar))}" alt="${escapeHtml(thread.name)}" style="width:34px;height:34px" />
          <div style="min-width:0">
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${escapeHtml(thread.name)}</strong>
            <div class="muted" style="font-size:11px">${thread.online ? "Active now" : "Offline"}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button type="button" id="audioCallBtn" class="btn btn-outline" style="padding:6px 10px" title="Audio Call">📞</button>
          <button type="button" id="videoCallBtn" class="btn btn-accent" style="padding:6px 10px" title="Video Call">📹</button>
        </div>
      </div>
      <div style="padding:12px;min-height:240px;max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
        ${thread.messages
          .map(
            (m) => `
          <div style="display:flex;justify-content:${m.me ? "flex-end" : "flex-start"}">
            <div style="max-width:78%;padding:8px 12px;border-radius:18px;background:${m.me ? "#0084ff" : "#e4e6eb"};color:${m.me ? "#fff" : "#050505"};font-size:14px">
              ${escapeHtml(m.text)}
              <div style="font-size:10px;opacity:0.75;margin-top:3px;text-align:right">${escapeHtml(m.time || "")}</div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
      <div style="display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb">
        <input id="chatInput" class="input" style="margin-bottom:0;border-radius:20px" placeholder="Message..." autocomplete="off" />
        <button type="button" id="sendChatBtn" class="btn btn-primary" style="border-radius:20px">Send</button>
      </div>
    </div>
  `;
}

function renderNotificationsPage() {
  pruneExpiredNotifications(false);
  const disputeOrders = state.escrowOrders.filter((o) => o.status === "Dispute Review");
  const list = state.notifications || [];

  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">🔔 Notifications</h3>
        <div style="display:flex;gap:6px">
          <button type="button" id="markAllReadBtn" class="mini-react-btn">အားလုံးဖတ်ပြီးမှတ်မည်</button>
          <button type="button" id="clearNonFinanceNotifBtn" class="mini-react-btn">ပုံမှန် Noti ရှင်းမည်</button>
        </div>
      </div>
      <div class="muted" style="margin-top:6px;font-size:12px">
        ပုံမှန် Notification များကို မဖျက်ဘဲထားလျှင် <strong>၁ လ (၃၀ ရက်) ကြာလျှင် အလိုလိုပျက်မည်</strong>။ <strong>ငွေစာရင်း Notification များ</strong>မှာမူ အမြဲရှိနေပြီး ကိုယ်တိုင်ဖျက်မှသာ ပျက်မည်။
      </div>
    </div>
    ${
      disputeOrders.length
        ? `<div class="card" style="border-color:#dc2626"><strong>⚠️ Dispute Review (${disputeOrders.length})</strong>${disputeOrders.map((o) => `<div class="muted" style="margin-top:6px">${escapeHtml(o.title)} · ${escapeHtml(o.complaintReason)}</div>`).join("")}</div>`
        : ""
    }
    ${
      list
        .map(
          (n) => `
        <div class="card" style="border-left:${n.isFinance ? "4px solid #16a34a" : n.unread ? "4px solid #1877f2" : "1px solid #e5e7eb"}">
          <div class="card-row" style="align-items:flex-start;gap:8px">
            <button type="button" data-open-notif="${escapeHtml(n.id)}" style="flex:1;background:none;border:none;padding:0;text-align:left;cursor:pointer;color:inherit">
              <div style="font-size:14px;font-weight:${n.unread ? "600" : "400"}">
                ${n.isFinance ? `<span class="status-badge done" style="margin-right:6px">💰 ငွေစာရင်း</span>` : ""}
                ${escapeHtml(n.text)}
              </div>
              <div class="muted" style="margin-top:4px">🕒 ${escapeHtml(n.time)} · နှိပ်၍ သက်ဆိုင်ရာ စာမျက်နှာသို့ သွားမည် →</div>
            </button>
            <button type="button" class="mini-react-btn" data-delete-notif="${escapeHtml(n.id)}" title="ဖျက်မည်">🗑️</button>
          </div>
        </div>
      `
        )
        .join("") || `<div class="card muted">Notification မရှိသေးပါ။</div>`
    }
  `;
}

function renderBankPage() {
  const now = Date.now();
  const lastTopup = Number(state.lastDemoTopupAt || 0);
  const remCooldownMs = Math.max(0, lastTopup + DEMO_TOPUP_COOLDOWN_MS - now);
  const canDemoTopup = remCooldownMs === 0;
  const appFee = Number(state.bmkPlatformFeeMMK || 0);
  const deliveryFee = Number(state.deliveryFeeCollectedMMK || 0);

  return `
    <div class="card" style="border-left:4px solid #d97706">
      <div style="font-size:13px;line-height:1.6;font-weight:600;color:#b45309">
        ⚠️ ငွေသားအစစ်ဖြင့် တရားဝင်သုံးစွဲနိုင်ရန် လျှောက်ထားဆဲဖြစ်သည်။ ယခုငွေများမှာ App အတွင်းသာ သုံးနိုင်သည်၊ ငွေသားအစစ်မဟုတ်ပါ။
      </div>
    </div>

    <div class="card">
      <h3 style="margin:0 0 10px">🏦 ဘဏ်စာမျက်နှာ (BMK Bank)</h3>
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">လက်ကျန်ငွေ (Available)</span><strong>${formatMMK(state.availableMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">ရောင်းရငွေ (Seller Earnings)</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">App ဝန်ဆောင်ခ (0.1% Fee)</span><strong>${formatMMK(appFee)}</strong></div>
        <div class="checkout-row"><span class="muted">Delivery ဝန်ဆောင်ခ</span><strong>${formatMMK(deliveryFee)}</strong></div>
      </div>
      <div class="muted" style="margin-top:8px;font-size:12px">
        Reserved Bid: ${formatMMK(state.reservedMMK)} · Escrow Held: ${formatMMK(state.escrowMMK)}
      </div>
    </div>

    <div class="card">
      <strong>📥 ငွေသွင်းရန် (Deposit)</strong>
      <div class="muted" style="margin-top:4px;font-size:12px">
        ယခု ငွေသားအစစ် အသုံးမပြုနိုင်သေးမီ <strong>၁ ရက်ကို ၅၀,၀၀၀ MMK (၁ ကြိမ်)</strong> သာ သွင်းနိုင်ပြီး ပြီးပါက <strong>၂၄ နာရီ</strong> ပြန်စောင့်ရမည်။
      </div>
      <div style="margin-top:10px">
        <button type="button" id="demoTopup50kBtn" class="btn btn-primary" style="width:100%" ${canDemoTopup ? "" : "disabled"}>
          ${canDemoTopup ? "➕ Demo ငွေသွင်းရန် (၅၀,၀၀၀ MMK · ၁ ရက် ၁ ကြိမ်)" : `⏳ ၂၄ နာရီ စောင့်ရန် (${formatCountdown(lastTopup + DEMO_TOPUP_COOLDOWN_MS)})`}
        </button>
      </div>

      <div style="margin-top:14px;padding-top:12px;border-top:1px dashed #d1d5db;opacity:0.65">
        <div class="muted" style="margin-bottom:8px;font-size:12px">🔒 KPay ဖြင့် ငွေသွင်းရန် (လက်ရှိတွင် သုံးမရနိုင်သေးပါ)</div>
        <input id="depositKpayPhone" class="input" placeholder="KPay ဘဏ်နံပါတ် / ဖုန်းနံပါတ်" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositKpayPass" type="password" class="input" placeholder="KPay Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositAmount" type="number" class="input" placeholder="ငွေသွင်းပမာဏ (MMK)" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositBmkPass" type="password" class="input" placeholder="BMK App အကောင့် Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <button type="button" id="realDepositBtn" class="btn btn-outline" style="width:100%" disabled>KPay ဖြင့် ငွေသွင်းမည် (မရနိုင်သေးပါ)</button>
      </div>
    </div>

    <div class="card" style="opacity:0.65">
      <strong>📤 ငွေထုတ်ရန် (Withdraw)</strong>
      <div class="muted" style="margin-top:4px;margin-bottom:10px;font-size:12px">
        🔒 လက်ရှိတွင် ငွေထုတ်ယူမှုကို သုံးမရနိုင်သေးပါ။
      </div>
      <input id="withdrawKpayPhone" class="input" placeholder="KPay အကောင့်နံပါတ်" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawKpayPass" type="password" class="input" placeholder="KPay Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawAmount" type="number" class="input" placeholder="ထုတ်မည့် ပမာဏ (MMK)" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawBmkPass" type="password" class="input" placeholder="BMK App အကောင့် Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <button type="button" id="realWithdrawBtn" class="btn btn-outline" style="width:100%" disabled>ငွေထုတ်မည် (လက်ရှိ သုံးမရနိုင်သေးပါ)</button>
    </div>
  `;
}

function renderSettingsPage() {
  const otpActive = state.pendingOtpCode && Date.now() < Number(state.pendingOtpExpiresAt || 0);
  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <button type="button" id="backToAccountFromSettings" class="btn btn-outline">←</button>
        <h3 style="margin:0">⚙️ Settings & Privacy</h3>
      </div>
      <div class="muted">Account & App Preferences</div>
    </div>

    <div class="card">
      <strong>Preferences</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <button type="button" id="toggleDarkBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌓 Dark Mode / Light Mode</span><strong>${state.dark ? "Dark (အမဲ)" : "Light (အဖြူ)"}</strong>
        </button>
        <button type="button" id="toggleLangBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌐 Language</span><strong>${state.lang === "my" ? "မြန်မာ (MY)" : "English (EN)"}</strong>
        </button>
      </div>
    </div>

    <div class="card">
      <strong>Password & Security (OTP)</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <input id="oldPassInput" type="password" class="input" placeholder="လက်ရှိ Password" style="margin-bottom:0" />
        <input id="newPassInput" type="password" class="input" placeholder="Password အသစ် (၆ လုံးနှင့်အထက်)" style="margin-bottom:0" />
        <div style="display:flex;gap:8px">
          <button type="button" id="sendOtpBtn" class="btn btn-outline" style="flex:1">📩 OTP တောင်းမည်</button>
          <span class="muted" style="align-self:center;font-size:12px">${otpActive ? `Demo OTP: <strong>${escapeHtml(state.pendingOtpCode)}</strong>` : "OTP မတောင်းရသေး"}</span>
        </div>
        <input id="otpInput" class="input" placeholder="OTP ၆ လုံး ထည့်ပါ" style="margin-bottom:0" />
        <button type="button" id="changePassBtn" class="btn btn-accent">OTP ဖြင့် Password ပြောင်းမည်</button>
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

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);
  const savedPosts = state.posts.filter((p) => state.savedIds.includes(p.id));
  const myFriends = state.friendsList || [];
  const myInfo = getSellerInfo(me);
  const pm = state.profileMeta || emptyProfileMeta();
  const ps = state.privacySettings || emptyPrivacySettings();
  const savedAddr = getNormalizedAddress("buyer");
  const sellerAddr = getNormalizedAddress("seller");

  const coverUrl = resolveMediaUrl(pm.coverUrl);
  const avatarUrl = resolveMediaUrl(myInfo.avatarUrl);

  const coverHtml = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="Cover" style="width:100%;height:100%;object-fit:cover;display:block" />`
    : `<div style="width:100%;height:100%;background:linear-gradient(135deg,#1877f2,#42b72a)"></div>`;

  return `
    <div class="card" style="padding:0;overflow:visible;position:relative">
      <div
        id="coverPhotoTrigger"
        role="button"
        tabindex="0"
        title="Cover ပုံကို နှိပ်၍ စီမံရန်"
        style="position:relative;z-index:1;height:132px;overflow:hidden;border-radius:12px 12px 0 0;cursor:pointer"
      >
        ${coverHtml}
        <span style="position:absolute;right:10px;bottom:10px;z-index:2;background:rgba(0,0,0,0.62);color:#fff;font-size:11px;padding:4px 8px;border-radius:999px">
          🖼️ Cover
        </span>
      </div>

      <div style="padding:0 16px 16px;position:relative;z-index:2">
        <div style="display:flex;align-items:center;gap:12px;margin-top:-42px;position:relative;z-index:4">
          <div
            id="avatarPhotoTrigger"
            role="button"
            tabindex="0"
            title="Profile ပုံကို နှိပ်၍ စီမံရန်"
            style="position:relative;z-index:5;width:84px;height:84px;border-radius:50%;border:3px solid #fff;overflow:hidden;background:#e5e7eb;cursor:pointer;flex-shrink:0"
          >
            <img src="${escapeHtml(avatarUrl)}" alt="Profile" style="width:100%;height:100%;object-fit:cover;display:block" />
            <span style="position:absolute;right:2px;bottom:2px;background:rgba(0,0,0,0.72);color:#fff;font-size:10px;padding:2px 5px;border-radius:999px">📷</span>
          </div>
          <div style="padding-top:42px;position:relative;z-index:4">
            <h3 style="margin:0">${escapeHtml(me)}</h3>
          </div>
        </div>

        <div style="margin-top:12px">
          <textarea id="inlineBioInput" class="input" rows="2" style="margin-bottom:6px" placeholder="Bio ကို ကိုယ်တိုင်စိတ်ကြိုက် ရေးသားပါ...">${escapeHtml(pm.bio || "")}</textarea>
          <div style="display:flex;justify-content:flex-end">
            <button type="button" id="saveInlineBioBtn" class="btn btn-outline" style="padding:6px 12px">💾 Bio သိမ်းမည်</button>
          </div>
        </div>

        <div class="muted" style="font-size:12px;line-height:1.6;margin-top:6px">
          ${pm.work ? `💼 ${escapeHtml(pm.work)}<br>` : ""}
          ${pm.education ? `🎓 ${escapeHtml(pm.education)}<br>` : ""}
          ${pm.livesIn ? `🏠 Lives in ${escapeHtml(pm.livesIn)}<br>` : ""}
          ${pm.relationship ? `❤️ ${escapeHtml(pm.relationship)}<br>` : ""}
          ${pm.birthday ? `🎂 ${escapeHtml(pm.birthday)}` : ""}
        </div>

        <div class="checkout-summary" style="margin-top:10px">
          <div class="checkout-row">
            <span class="muted">ဝင်ငွေ / လက်ကျန်ငွေ Privacy</span>
            <button type="button" class="mini-react-btn" data-open-privacy="earningsAndBalance">${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
          </div>
          <div class="checkout-row">
            <span class="muted">Friend List Privacy</span>
            <button type="button" class="mini-react-btn" data-open-privacy="friendsList">${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
          </div>
        </div>

        <div class="price" style="margin-top:8px">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div>
        <div class="muted">Available Balance: ${formatMMK(state.availableMMK)} · BMK Fees & Delivery: ${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</div>
        <div class="muted" style="margin-top:8px">📍 Buyer Delivery Address: ${escapeHtml(hasSavedDeliveryAddress(savedAddr) ? formatAddressLine(savedAddr) : "မထည့်ရသေးပါ")}</div>
        <div class="muted" style="margin-top:4px">📦 Seller Pickup Address: ${escapeHtml(hasSavedDeliveryAddress(sellerAddr) ? formatAddressLine(sellerAddr) : "မထည့်ရသေးပါ")}</div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="accountCreatePostBtn" class="btn btn-primary">+ Post တင်ရန်</button>
          <button type="button" id="editFbProfileBtn" class="btn btn-outline">✏️ Edit Profile</button>
          <button type="button" id="openSettingsPageBtn" class="btn btn-outline">⚙️ Settings</button>
          <button type="button" id="editAccountAddressBtn" class="btn btn-outline">Edit Buyer Address</button>
          <button type="button" id="editSellerPickupAddressBtn" class="btn btn-outline">Edit Seller Pickup</button>
        </div>
      </div>
    </div>

    <div class="chips">
      <button type="button" class="chip ${accountSubTab === "posts" ? "active" : ""}" data-acc-sub="posts">Posts (${myPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "friends" ? "active" : ""}" data-acc-sub="friends">Friends (${myFriends.length}) · ${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
      <button type="button" class="chip ${accountSubTab === "sold" ? "active" : ""}" data-acc-sub="sold">Sold (${mySold.length})</button>
      <button type="button" class="chip ${accountSubTab === "saved" ? "active" : ""}" data-acc-sub="saved">Saved (${savedPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "wallet" ? "active" : ""}" data-acc-sub="wallet">Wallet · ${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
    </div>

    ${
      accountSubTab === "wallet"
        ? `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong>ဝင်ငွေ & လက်ကျန်ငွေ</strong>
              <button type="button" class="mini-react-btn" data-open-privacy="earningsAndBalance">${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
            </div>
            <div class="checkout-row"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Seller Earnings</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
            <div class="checkout-total"><span>BMK Fees & Delivery</span><span>${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</span></div>
          </div>
        `
        : accountSubTab === "friends"
          ? `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>👥 Friend List (${myFriends.length})</strong>
                <button type="button" class="mini-react-btn" data-open-privacy="friendsList">${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
              </div>
              ${
                myFriends
                  .map((fname) => {
                    const finfo = getSellerInfo(fname);
                    return `
                      <div class="card-row" style="margin-top:10px;padding-bottom:8px;border-bottom:1px solid #e5e7eb">
                        <button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(fname)}" style="padding:0">
                          <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(finfo.avatarUrl))}" alt="${escapeHtml(fname)}" />
                          <div>
                            <strong>${escapeHtml(fname)}</strong>
                            <div class="muted">${escapeHtml(finfo.city)}</div>
                          </div>
                        </button>
                        <span class="status-badge done">Friend</span>
                      </div>
                    `;
                  })
                  .join("") || `<div class="muted" style="margin-top:6px">Friend မရှိသေးပါ။</div>`
              }
            </div>
          `
          : accountSubTab === "sold"
            ? `<div class="card"><strong>Sold Items (${mySold.length})</strong>${mySold.map((s) => `<div class="sold-archive-row"><div><strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong><div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateTimeLabel(s.soldAt))}</div></div><span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span></div>`).join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`}</div>`
            : accountSubTab === "saved"
              ? `<div>${savedPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: true })).join("") || `<div class="card muted">Save နှိပ်ထားတဲ့ Post မရှိသေးပါ။</div>`}</div>`
              : `<div>${myPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: false })).join("") || `<div class="card muted">တင်ထားတဲ့ Post မရှိသေးပါ။</div>`}</div>`
    }
  `;
}

function render() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  if (!container) return;
  const views = {
    home: renderHome,
    warehouse: renderWarehouse,
    delivery: renderDeliveryPage,
    auction: renderAuction,
    chat: renderChat,
    notifications: renderNotificationsPage,
    bank: renderBankPage,
    settings: renderSettingsPage,
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function openPrivacyModal(fieldKey) {
  const ps = state.privacySettings || emptyPrivacySettings();
  const currentMode = ps[fieldKey] || "onlyme";
  const currentCustom = new Set(ps.customFriends || []);
  const candidates = [...new Set([...(state.friendsList || []), ...(state.followedSellers || []), "BMK Official", "Ko Kyaw Shop"])];

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent =
    fieldKey === "earningsAndBalance" ? "ဝင်ငွေ / လက်ကျန်ငွေ Privacy ရွေးရန်" : "Friend List Privacy ရွေးရန်";

  document.getElementById("modalBody").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
      ${["onlyme", "public", "friend", "custom"]
        .map(
          (mode) => `
          <label class="card-row" style="padding:10px;border:1px solid #d1d5db;border-radius:10px;cursor:pointer">
            <span><strong>${escapeHtml(PRIVACY_LABELS[mode])}</strong></span>
            <input type="radio" name="privacyModeRadio" value="${mode}" ${currentMode === mode ? "checked" : ""} />
          </label>
        `
        )
        .join("")}
    </div>
    <div id="customFriendsBox" class="${currentMode === "custom" ? "" : "hidden"}" style="margin-bottom:12px">
      <div class="muted" style="margin-bottom:6px">Custom ကြည့်ခွင့်ရှိသူများ ရွေးပါ:</div>
      ${candidates
        .map(
          (name) => `
          <label class="card-row" style="padding:6px 4px;cursor:pointer">
            <span>${escapeHtml(name)}</span>
            <input type="checkbox" class="custom-friend-chk" value="${escapeHtml(name)}" ${currentCustom.has(name) ? "checked" : ""} />
          </label>
        `
        )
        .join("")}
    </div>
    <button type="button" id="savePrivacyBtn" class="btn btn-primary" style="width:100%">သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");

  const customBox = document.getElementById("customFriendsBox");
  document.querySelectorAll('input[name="privacyModeRadio"]').forEach((radio) => {
    radio.onchange = () => customBox.classList.toggle("hidden", radio.value !== "custom");
  });

  document.getElementById("savePrivacyBtn").onclick = () => {
    const selectedMode =
      document.querySelector('input[name="privacyModeRadio"]:checked')?.value || "onlyme";
    const selectedCustom = [...document.querySelectorAll(".custom-friend-chk:checked")].map((el) => el.value);
    state.privacySettings = {
      ...emptyPrivacySettings(),
      ...(state.privacySettings || {}),
      [fieldKey]: selectedMode,
      customFriends: selectedCustom
    };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openMediaActionModal(kind) {
  const me = session.name || "Demo Member";
  const info = getSellerInfo(me);
  const pm = state.profileMeta || emptyProfileMeta();
  const isAvatar = kind === "avatar";
  const currentUrl = resolveMediaUrl(isAvatar ? info.avatarUrl : pm.coverUrl);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isAvatar ? "Profile ပုံ စီမံရန်" : "Cover ပုံ စီမံရန်";
  document.getElementById("modalBody").innerHTML = `
    <div style="margin-bottom:12px;text-align:center">
      ${
        currentUrl
          ? `<img src="${escapeHtml(currentUrl)}" alt="Preview" style="max-height:190px;width:${isAvatar ? "130px" : "100%"};${isAvatar ? "border-radius:50%" : "border-radius:10px"};object-fit:cover;display:inline-block" />`
          : `<div class="muted" style="padding:24px">ပုံ မရှိသေးပါ။</div>`
      }
    </div>
    <input id="mediaPickerInput" type="file" accept="image/*" class="hidden" />
    <div id="mediaActionErr" class="error-text hidden" style="margin-bottom:8px"></div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" id="uploadNewMediaBtn" class="btn btn-primary">📤 အသစ်တင်မည် (ဖုန်းထဲမှ ပုံသာ)</button>
      <button type="button" id="saveMediaToDeviceBtn" class="btn btn-accent" ${currentUrl ? "" : "disabled"}>📥 ဖုန်းထဲကို သိမ်းမည်</button>
      <button type="button" id="deleteMediaBtn" class="btn btn-outline" ${currentUrl ? "" : "disabled"}>🗑️ ဖျက်မည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  const fileInput = document.getElementById("mediaPickerInput");
  const errEl = document.getElementById("mediaActionErr");

  document.getElementById("uploadNewMediaBtn").onclick = () => {
    errEl.classList.add("hidden");
    fileInput.value = "";
    fileInput.click();
  };

  fileInput.onchange = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (isVideoFile(file) || !isImageFile(file)) {
      errEl.textContent = "Profile နဲ့ Cover အတွက် Video တင်လို့မရပါ။ ဓာတ်ပုံ (Image) သာ ရွေးချယ်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    const mediaKey = await prepareLocalMedia(file);
    if (isAvatar) {
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), avatarUrl: mediaKey };
    } else {
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), coverUrl: mediaKey };
    }
    saveState();
    modal.classList.add("hidden");
    render();
  };

  document.getElementById("saveMediaToDeviceBtn").onclick = async () => {
    if (!currentUrl) return;
    const filename = `${isAvatar ? "bmk-profile" : "bmk-cover"}.jpg`;
    try {
      const res = await fetch(currentUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(currentUrl, "_blank", "noopener");
    }
  };

  document.getElementById("deleteMediaBtn").onclick = () => {
    if (isAvatar) {
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), avatarUrl: DEFAULT_AVATAR };
    } else {
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), coverUrl: "" };
    }
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openFbProfileModal() {
  const pm = state.profileMeta || emptyProfileMeta();
  const ps = state.privacySettings || emptyPrivacySettings();
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Edit Profile";
  document.getElementById("modalBody").innerHTML = `
    <textarea id="pfBio" class="input" rows="2" placeholder="Bio / အကြောင်းအရာ">${escapeHtml(pm.bio || "")}</textarea>
    <input id="pfWork" class="input" placeholder="အလုပ်အကိုင် (Work)" value="${escapeHtml(pm.work || "")}" />
    <input id="pfEdu" class="input" placeholder="ပညာရေး (Education)" value="${escapeHtml(pm.education || "")}" />
    <input id="pfCity" class="input" placeholder="နေထိုင်ရာမြို့ (Lives in)" value="${escapeHtml(pm.livesIn || "")}" />
    <input id="pfRel" class="input" placeholder="Relationship Status" value="${escapeHtml(pm.relationship || "")}" />
    <input id="pfBday" class="input" placeholder="Birthday" value="${escapeHtml(pm.birthday || "")}" />
    <label class="muted">ဝင်ငွေ / လက်ကျန်ငွေ Privacy</label>
    <select id="pfEarningsPrivacy" class="input">
      ${["onlyme", "public", "friend", "custom"].map((m) => `<option value="${m}" ${ps.earningsAndBalance === m ? "selected" : ""}>${PRIVACY_LABELS[m]}</option>`).join("")}
    </select>
    <label class="muted">Friend List Privacy</label>
    <select id="pfFriendsPrivacy" class="input">
      ${["onlyme", "public", "friend", "custom"].map((m) => `<option value="${m}" ${ps.friendsList === m ? "selected" : ""}>${PRIVACY_LABELS[m]}</option>`).join("")}
    </select>
    <button type="button" id="saveFbProfileBtn" class="btn btn-primary" style="width:100%">Profile သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("saveFbProfileBtn").onclick = () => {
    const me = session.name || "Demo Member";
    state.profileMeta = {
      ...(state.profileMeta || emptyProfileMeta()),
      bio: document.getElementById("pfBio").value.trim(),
      work: document.getElementById("pfWork").value.trim(),
      education: document.getElementById("pfEdu").value.trim(),
      livesIn: document.getElementById("pfCity").value.trim() || "Yangon",
      relationship: document.getElementById("pfRel").value.trim(),
      birthday: document.getElementById("pfBday").value.trim()
    };
    state.privacySettings = {
      ...(state.privacySettings || emptyPrivacySettings()),
      earningsAndBalance: document.getElementById("pfEarningsPrivacy").value,
      friendsList: document.getElementById("pfFriendsPrivacy").value
    };
    state.sellers[me] = {
      ...(state.sellers[me] || getSellerInfo(me)),
      bio: state.profileMeta.bio,
      city: state.profileMeta.livesIn
    };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openAddressModal(kind = "buyer", onSaved = null) {
  const isSeller = kind === "seller";
  const savedAddr = getNormalizedAddress(kind);
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isSeller
    ? "Delivery လာယူမည့် လိပ်စာ (တစ်ခါထည့် အမြဲသုံး · Edit)"
    : "Delivery လိပ်စာ (Account Saved)";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့ / ပြည်နယ်" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ် / ရပ်ကွက်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လမ်း၊ အိမ်အမှတ် အပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
    <input id="addrNote" class="input" placeholder="မှတ်ချက် (optional)" value="${escapeHtml(savedAddr.note)}" />
    <div id="addrErr" class="error-text hidden"></div>
    <button type="button" id="saveAccountAddrBtn" class="btn btn-accent" style="width:100%">Confirm Address</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("saveAccountAddrBtn").onclick = () => {
    const nextAddr = {
      recipientName: document.getElementById("addrRecipient").value.trim(),
      phone: document.getElementById("addrPhone").value.trim(),
      city: document.getElementById("addrCity").value.trim() || "Yangon",
      township: document.getElementById("addrTownship").value.trim(),
      streetAddress: document.getElementById("addrStreet").value.trim(),
      note: document.getElementById("addrNote").value.trim()
    };
    const errEl = document.getElementById("addrErr");
    if (!nextAddr.recipientName || !nextAddr.phone || !nextAddr.streetAddress) {
      errEl.textContent = "အမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    if (isSeller) state.sellerPickupAddress = nextAddr;
    else state.userAddress = nextAddr;
    saveState();
    modal.classList.add("hidden");
    if (typeof onSaved === "function") onSaved(nextAddr);
    else render();
  };
}

function openWithdrawWithAddressModal(itemId, forceEdit = false, pickupMode = false) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  if (item.lockedAction && item.lockedAction !== "withdraw") return;

  const savedAddr = getNormalizedAddress("buyer");
  const addrReady = hasSavedDeliveryAddress(savedAddr);
  const within1Hour =
    Date.now() < new Date(item.withdrawDeadline).getTime() && item.status === "In Warehouse";
  const routeType = pickupMode
    ? "DELIVERY_PICKUP"
    : within1Hour
      ? "DIRECT_TO_BUYER"
      : "BMK_OFFICE_TO_BUYER";

  const commitWithdraw = (addrToUse) => {
    const serviceable = isDeliveryServiceable(addrToUse);
    createAutoDeliveryOrder(item, addrToUse, routeType);

    if (serviceable) {
      state.warehouse = state.warehouse.filter((w) => w.id !== itemId);
      state.boxDraftIds = state.boxDraftIds.filter((id) => id !== itemId);
    } else {
      item.serviceable = false;
      item.status = "Delivery Unavailable";
      item.deliveryAddress = { ...addrToUse };
      state.warehouse[idx] = item;
    }

    saveState();
    document.getElementById("utilityModal").classList.add("hidden");
    state.tab = "delivery";
    render();
  };

  if (addrReady && !forceEdit) {
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    document.getElementById("modalTitle").textContent = "ပစ္စည်းထုတ်ယူမည် · လိပ်စာအတည်ပြု";
    const ok = isDeliveryServiceable(savedAddr);
    document.getElementById("modalBody").innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(item.title)}</strong></div>
        <div class="checkout-row"><span class="muted">လိပ်စာ</span><strong>${escapeHtml(formatAddressLine(savedAddr))}</strong></div>
        <div class="checkout-row"><span class="muted">Delivery Coverage</span><span>${ok ? "✅ Delivery ရောက်ပါသည်" : "❌ Delivery မရောက်ပါ"}</span></div>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" id="editWithdrawAddrBtn" class="btn btn-outline" style="flex:1">✏️ Edit Address</button>
        <button type="button" id="confirmAutoDispatchBtn" class="btn btn-accent" style="flex:1" ${ok ? "" : "disabled"}>${ok ? "Confirm" : "မရောက်ပါ"}</button>
      </div>
    `;
    modal.classList.remove("hidden");
    document.getElementById("editWithdrawAddrBtn").onclick = () =>
      openWithdrawWithAddressModal(itemId, true, pickupMode);
    document.getElementById("confirmAutoDispatchBtn").onclick = () => commitWithdraw(savedAddr);
    return;
  }

  openAddressModal("buyer", (nextAddr) => commitWithdraw(nextAddr));
}

function checkVideoDuration(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    const timer = setTimeout(() => resolve({ ok: true, duration: 0 }), 6000);
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      const d = Number(v.duration || 0);
      resolve({ ok: d <= MAX_VIDEO_SECONDS, duration: d });
    };
    v.onerror = () => {
      clearTimeout(timer);
      resolve({ ok: false, duration: 0, error: true });
    };
  });
}

function openCreatePostModal() {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Post အသစ်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <label class="muted" style="display:block;margin-bottom:6px">ဖုန်းထဲမှ ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) ရွေးချယ်ပါ</label>
    <input id="newPostFile" type="file" accept="image/*,video/*" class="input" />
    <div id="newPostPreviewBox" class="hidden" style="margin-bottom:10px"></div>
    <input id="newPostCaption" class="input" placeholder="Caption / ပစ္စည်းအကြောင်းအရာ..." />
    <input id="newPostPrice" type="number" class="input" placeholder="ဈေးနှုန်း (MMK)" value="15000" />
    <input id="newPostCity" class="input" placeholder="မြို့ (ဥပမာ Yangon, Mandalay)" value="Yangon" />
    <div id="createPostError" class="error-text hidden"></div>
    <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  const fileInput = document.getElementById("newPostFile");
  const previewBox = document.getElementById("newPostPreviewBox");
  const errEl = document.getElementById("createPostError");
  let tempPreviewUrl = "";

  fileInput.onchange = () => {
    errEl.classList.add("hidden");
    const file = fileInput.files && fileInput.files[0];
    if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
    tempPreviewUrl = "";
    previewBox.innerHTML = "";
    previewBox.classList.add("hidden");
    if (!file) return;

    tempPreviewUrl = URL.createObjectURL(file);
    previewBox.classList.remove("hidden");
    if (isVideoFile(file)) {
      previewBox.innerHTML = `<video src="${escapeHtml(tempPreviewUrl)}" controls playsinline style="width:100%;max-height:220px;border-radius:10px"></video>`;
    } else if (isImageFile(file)) {
      previewBox.innerHTML = `<img src="${escapeHtml(tempPreviewUrl)}" alt="Preview" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px" />`;
    }
  };

  document.getElementById("submitPostBtn").onclick = async () => {
    const file = fileInput.files && fileInput.files[0];
    const caption = document.getElementById("newPostCaption").value.trim();
    const price = Number(document.getElementById("newPostPrice").value || 0);
    const city = document.getElementById("newPostCity").value.trim() || "Myanmar";

    if (!caption || !file) {
      errEl.textContent = "Caption နဲ့ ဖုန်းထဲမှ ပုံ/ဗီဒီယို နှစ်ခုလုံး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const isVid = isVideoFile(file);
    const isImg = isImageFile(file);
    if (!isVid && !isImg) {
      errEl.textContent = "ပံ့ပိုးသော ပုံ သို့မဟုတ် ဗီဒီယို ဖိုင်ကိုသာ ရွေးချယ်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    let durationSec = 0;
    const blobCheckUrl = URL.createObjectURL(file);
    if (isVid) {
      const check = await checkVideoDuration(blobCheckUrl);
      URL.revokeObjectURL(blobCheckUrl);
      if (check.error) {
        errEl.textContent = "ဗီဒီယိုဖိုင်ကို စစ်ဆေးမရပါ။ အခြားဖိုင် ရွေးချယ်ပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      if (!check.ok) {
        errEl.textContent = "၃ မိနစ် (၁၈၀ စက္ကန့်) ထက် ပိုရှည်သော Video ကို လုံးဝတင်ခွင့်မပြုပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      durationSec = Math.round(check.duration);
    } else {
      URL.revokeObjectURL(blobCheckUrl);
    }

    const mediaKey = await prepareLocalMedia(file);
    const type = isVid ? "video" : "photo";
    const author = session.name || "Demo Member";
    const nowIso = new Date().toISOString();
    const postId = `p_${Date.now()}`;

    state.posts.unshift({
      id: postId,
      type,
      seller: author,
      time: formatDateTimeLabel(nowIso),
      createdAt: nowIso,
      privacy: "Public",
      audience: "public",
      city,
      category: "Stock",
      captionMy: caption,
      captionEn: caption,
      price,
      durationSec,
      mediaUrl: mediaKey,
      mediaEmoji: type === "video" ? "🎥" : "🖼️",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });

    state.warehouse.unshift(
      normalizeWarehouseItem(
        {
          id: `stk_${postId}`,
          postId,
          orderId: "",
          title: caption,
          price,
          emoji: type === "video" ? "🎥" : "📦",
          mediaUrl: mediaKey,
          seller: author,
          city,
          category: "Stock",
          folder: "Stock",
          lockedAction: null,
          status: "Stock (On Sale)",
          purchasedAt: nowIso
        },
        0
      )
    );

    if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openPhotoLightbox(url, filename) {
  const modal = document.getElementById("utilityModal");
  const card = modal.querySelector(".modal-card");
  card.classList.add("lightbox-card");
  document.getElementById("modalTitle").textContent = "ပုံကြည့်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <img class="lightbox-img" src="${escapeHtml(url)}" alt="Photo preview" />
    <div style="display:flex;gap:8px">
      <button type="button" id="savePhotoBtn" class="btn btn-accent" style="flex:1">📥 ဖုန်းထဲ Save မည်</button>
      <a class="btn btn-outline" href="${escapeHtml(url)}" download="${escapeHtml(filename)}" target="_blank" rel="noopener">Open</a>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("savePhotoBtn").onclick = async () => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename || "bmk-photo.jpg";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(url, "_blank", "noopener");
    }
  };
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((p) => p.id === postId && !p.sold);
  if (!post) return;

  const titleText = state.lang === "my" ? post.captionMy : post.captionEn;
  const sellerFeePreview = calcFee01Percent(post.price);
  const storageFeePreview = calcFee01Percent(post.price);
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Escrow ဖြင့် ဝယ်ယူမှု အတည်ပြုရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(titleText)}</strong></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ</span><span>${escapeHtml(post.seller)} (${escapeHtml(post.city)})</span></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ ဝန်ဆောင်ခ (0.1%)</span><span>${formatMMK(sellerFeePreview)}</span></div>
      <div class="checkout-row"><span class="muted">BMK ရုံး ထိန်းသိမ်းခ (0.1%)</span><span>${formatMMK(storageFeePreview)}</span></div>
      <div class="checkout-total"><span>ပေးချေရမည့် ဈေးနှုန်း</span><span>${formatMMK(post.price)}</span></div>
    </div>
    <label class="muted" for="bankPassInput" style="display:block;margin-bottom:6px">ဘဏ်အကောင့် Password (Demo default: 123456)</label>
    <input id="bankPassInput" type="password" class="input" placeholder="Enter bank account password" autocomplete="off" />
    <div id="buyErrorText" class="error-text hidden"></div>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button type="button" id="cancelBuyBtn" class="btn btn-outline" style="flex:1">Cancel</button>
      <button type="button" id="confirmBuyBtn" class="btn btn-primary" style="flex:1">Escrow ဖြင့် ရှင်းမည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("cancelBuyBtn").onclick = () => modal.classList.add("hidden");
  document.getElementById("confirmBuyBtn").onclick = () => {
    const pass = document.getElementById("bankPassInput").value;
    const errEl = document.getElementById("buyErrorText");
    if (pass !== state.bankPin) {
      errEl.textContent = "ဘဏ်အကောင့် password မှားနေပါတယ်။";
      errEl.classList.remove("hidden");
      return;
    }
    if (state.availableMMK < post.price) {
      errEl.textContent = "Demo balance မလုံလောက်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const nowMs = Date.now();
    const purchasedAt = new Date(nowMs).toISOString();
    const withdrawDeadline = new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString();
    const orderId = `esc_${nowMs}`;
    const buyer = session.name || "Demo Member";
    const addr = getNormalizedAddress("buyer");

    state.availableMMK -= post.price;
    state.escrowMMK += post.price;
    post.sold = true;

    const stkIdx = state.warehouse.findIndex(
      (w) => (w.postId === post.id || w.id === `stk_${post.id}`) && w.folder === "Stock"
    );
    if (stkIdx >= 0) {
      state.warehouse[stkIdx] = {
        ...normalizeWarehouseItem(state.warehouse[stkIdx], stkIdx),
        orderId,
        folder: "Soldout",
        status: "Soldout (Pending Delivery)"
      };
    }

    state.soldArchive.unshift({
      id: `sold_${nowMs}`,
      postId: post.id,
      seller: post.seller,
      buyer,
      title: titleText,
      price: post.price,
      emoji: post.mediaEmoji || "📦",
      category: post.category || "General",
      soldAt: purchasedAt
    });

    state.escrowOrders.unshift({
      id: orderId,
      postId: post.id,
      buyer,
      seller: post.seller,
      title: titleText,
      price: post.price,
      emoji: post.mediaEmoji || "📦",
      category: post.category || "General",
      serviceable: hasSavedDeliveryAddress(addr) ? isDeliveryServiceable(addr) : true,
      pickupConfirmed: false,
      pickupLabel: `${post.seller} Pickup (${post.city || "Myanmar"})`,
      dropoffLabel: hasSavedDeliveryAddress(addr) ? formatAddressLine(addr) : "Warehouse / Pending Address",
      deliveryAddress: hasSavedDeliveryAddress(addr) ? { ...addr } : null,
      deliveryRoute: "BMK Office",
      courier: "",
      trackingCode: "",
      handoverProofUrl: "",
      pickupFeeMMK: 0,
      status: "Escrow Held",
      courierDeliveredReported: false,
      sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
      handoverAt: null,
      deliveredAt: null,
      autoReleaseAt: null,
      complaintReason: "",
      officialNote: "ရောင်းသူသည် ၂၄ နာရီအတွင်း Delivery အပ်ရမည်။ Delivery ဝန်ဆောင်ခကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်။",
      createdAt: purchasedAt
    });

    if (post.seller === buyer) {
      state.warehouse.unshift(
        normalizeWarehouseItem(
          {
            orderId,
            title: titleText,
            price: post.price,
            emoji: post.mediaEmoji || "📦",
            mediaUrl: post.mediaUrl || "",
            seller: post.seller,
            city: post.city,
            category: post.category || "General",
            folder: "",
            lockedAction: null,
            status: "In Warehouse",
            purchasedAt,
            withdrawDeadline
          },
          0
        )
      );
    }

    pushNotification(
      `⏳ "${titleText}" ကို ဝယ်ပြီးပါပြီ (${formatMMK(post.price)} Escrow)။ ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်ရင် ငွေပြန်အမ်းပေးပါမည်။`,
      "bank",
      orderId,
      true
    );
    pushNotification(
      `📦 "${titleText}" ရောင်းထွက်သွားပါပြီ။ Warehouse ရှိ Soldout folder ထဲတွင် Delivery အပ်နိုင်ပါပြီ။`,
      "warehouse",
      orderId,
      false
    );

    if (activePostThreadId === post.id) activePostThreadId = null;
    if (looksLikePhone(state.search)) state.search = "";
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openSellerHandoverModal(orderId, defaultPickup = false) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const savedSellerAddr = getNormalizedAddress("seller");
  const pickupConfirmed = Boolean(ord.handoverMode === "pickup" && ord.pickupConfirmed);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Delivery သို့ ပစ္စည်းအပ်နှံရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(ord.title)}</strong></div>
      <div class="checkout-row"><span class="muted">ပို့ဆောင်မည့်နေရာ</span><strong>${escapeHtml(ord.dropoffLabel || ord.deliveryRoute || "BMK Office")}</strong></div>
      <div class="checkout-row"><span class="muted">Delivery ဝန်ဆောင်ခ</span><strong>BMK App သို့ တိုက်ရိုက်</strong></div>
    </div>
    <select id="handoverModeSelect" class="input">
      <option value="self" ${!defaultPickup && !pickupConfirmed ? "selected" : ""}>ကိုယ်တိုင်သွားအပ်မည်</option>
      <option value="pickup" ${defaultPickup || pickupConfirmed ? "selected" : ""}>Delivery ကလာယူမည် (Pickup Fee ${formatMMK(SELLER_PICKUP_FEE_MMK)})</option>
    </select>

    <div id="sellerPickupAddressSection" class="${defaultPickup || pickupConfirmed ? "" : "hidden"}" style="margin-bottom:10px">
      <div class="muted" style="margin-bottom:6px">📍 Delivery လာယူမည့် လိပ်စာ (တစ်ခါထည့် အမြဲသုံး · Edit)</div>
      <input id="spName" class="input" placeholder="အမည်" value="${escapeHtml(savedSellerAddr.recipientName)}" />
      <input id="spPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedSellerAddr.phone)}" />
      <input id="spCity" class="input" placeholder="မြို့" value="${escapeHtml(savedSellerAddr.city)}" />
      <input id="spTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(savedSellerAddr.township)}" />
      <textarea id="spStreet" class="input" rows="2" placeholder="လိပ်စာအပြည့်အစုံ">${escapeHtml(savedSellerAddr.streetAddress)}</textarea>
      <div id="pickupCoverageStatus" class="muted" style="margin-bottom:8px"></div>
      <button type="button" id="confirmPickupAddrBtn" class="btn btn-accent" style="width:100%">Confirm Address</button>
    </div>

    <div id="selfHandoverSection" class="${defaultPickup && !pickupConfirmed ? "hidden" : ""}">
      <div class="muted" style="margin-bottom:6px">
        ${pickupConfirmed ? "✅ လိပ်စာအတည်ပြုပြီးပါပြီ။ Delivery က လာယူပြီး Code နှင့် ပြေစာပုံ ပေးပြီးမှ အောက်တွင်ဖြည့်၍ အပ်ပြီးကြောင်း နှိပ်ပါ။" : "Delivery ကိုယ်တိုင်အပ်ပြီး ရရှိသော အချက်အလက်များကို ဖြည့်ပါ။"}
      </div>
      <select id="handoverCourier" class="input">
        <option value="Exp Delivery">Exp Delivery</option>
        <option value="KEX Express">KEX Express</option>
        <option value="Flash Express">Flash Express</option>
        <option value="Royal Express">Royal Express</option>
      </select>
      <input id="handoverTracking" class="input" placeholder="Tracking / Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး)" value="${escapeHtml(ord.trackingCode || "")}" />
      <input id="handoverProof" class="input" placeholder="ပြေစာဓာတ်ပုံ Link / Proof URL" value="${escapeHtml(ord.handoverProofUrl || "")}" />
      <button type="button" id="submitSelfHandoverBtn" class="btn btn-primary" style="width:100%">အပ်နှံပြီးကြောင်း တင်မည်</button>
    </div>

    <div id="handoverErr" class="error-text hidden"></div>
  `;
  modal.classList.remove("hidden");

  const modeSelect = document.getElementById("handoverModeSelect");
  const pickupSec = document.getElementById("sellerPickupAddressSection");
  const selfSec = document.getElementById("selfHandoverSection");
  const errEl = document.getElementById("handoverErr");

  const refreshCoverage = () => {
    const testAddr = {
      city: document.getElementById("spCity")?.value.trim() || "",
      township: document.getElementById("spTownship")?.value.trim() || ""
    };
    const ok = isDeliveryServiceable(testAddr);
    const el = document.getElementById("pickupCoverageStatus");
    const btn = document.getElementById("confirmPickupAddrBtn");
    if (el) {
      el.textContent = ok
        ? "✅ Delivery ရောက်သောနေရာ — Confirm နှိပ်ပြီး လာယူရန် ညွှန်ကြားနိုင်သည်။"
        : "❌ Delivery မရောက်သောနေရာ — Confirm နှိပ်မရပါ။";
      el.style.color = ok ? "#16a34a" : "#dc2626";
    }
    if (btn) btn.disabled = !ok;
  };

  modeSelect.onchange = () => {
    const isPick = modeSelect.value === "pickup";
    pickupSec.classList.toggle("hidden", !isPick);
    selfSec.classList.toggle("hidden", isPick && !ord.pickupConfirmed);
    errEl.classList.add("hidden");
    if (isPick) refreshCoverage();
  };

  ["spCity", "spTownship"].forEach((id) => {
    const inp = document.getElementById(id);
    if (inp) inp.oninput = refreshCoverage;
  });
  if (defaultPickup || pickupConfirmed) refreshCoverage();

  const confirmPickupBtn = document.getElementById("confirmPickupAddrBtn");
  if (confirmPickupBtn) {
    confirmPickupBtn.onclick = () => {
      const pickupAddr = {
        recipientName: document.getElementById("spName").value.trim(),
        phone: document.getElementById("spPhone").value.trim(),
        city: document.getElementById("spCity").value.trim() || "Yangon",
        township: document.getElementById("spTownship").value.trim(),
        streetAddress: document.getElementById("spStreet").value.trim(),
        note: savedSellerAddr.note || ""
      };
      if (!pickupAddr.recipientName || !pickupAddr.phone || !pickupAddr.streetAddress) {
        errEl.textContent = "အမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      if (!isDeliveryServiceable(pickupAddr)) {
        errEl.textContent = "ဤလိပ်စာသို့ Delivery မရောက်သဖြင့် Confirm နှိပ်မရပါ။";
        errEl.classList.remove("hidden");
        return;
      }

      state.sellerPickupAddress = pickupAddr;
      ord.handoverMode = "pickup";
      ord.pickupConfirmed = true;
      ord.pickupFeeMMK = SELLER_PICKUP_FEE_MMK;
      ord.serviceable = true;
      ord.courier = "Exp Delivery (Pickup Requested)";
      ord.handoverAt = new Date().toISOString();
      ord.status = "Pickup Requested (Pending Courier)";
      ord.pickupLabel = `Seller Pickup (${formatAddressLine(pickupAddr)})`;
      ord.officialNote = `Delivery ကို ${formatAddressLine(pickupAddr)} မှ လာယူရန် ညွှန်ကြားပြီးပါပြီ။ လာယူပြီး Code နှင့် ပြေစာပုံ ရရှိမှ ဖြည့်၍ အပ်ပြီးကြောင်း တင်ပါ။`;
      pushNotification(
        `🚚 Delivery Pickup Instruction: "${ord.title}" ကို ${formatAddressLine(pickupAddr)} မှ လာယူရန် ညွှန်ကြားပြီးပါပြီ။`,
        "delivery",
        ord.id,
        false
      );
      saveState();

      selfSec.classList.remove("hidden");
      errEl.classList.add("hidden");
    };
  }

  const selfBtn = document.getElementById("submitSelfHandoverBtn");
  if (selfBtn) {
    selfBtn.onclick = () => {
      const courier = document.getElementById("handoverCourier").value;
      const tracking = document.getElementById("handoverTracking").value.trim();
      const proof = document.getElementById("handoverProof").value.trim();
      if (!tracking || tracking.length < 6 || !proof) {
        errEl.textContent = "Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး) နှင့် ပြေစာဓာတ်ပုံ Proof နှစ်ခုလုံး ထည့်ပေးပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      ord.serviceable = true;
      ord.courier = courier;
      ord.trackingCode = tracking;
      ord.handoverProofUrl = proof;
      ord.handoverAt = new Date().toISOString();
      ord.status = "Pending Courier Verification";
      ord.officialNote = `ရောင်းသူက ${courier} (${tracking}) သို့ အပ်နှံပြီးကြောင်း တင်ပြပြီးပါပြီ။`;
      saveState();
      modal.classList.add("hidden");
      render();
    };
  }
}

function openResellModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "အရောင်း Post အဖြစ် ပြန်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ဝယ်ရင်းဈေး</span><span>${formatMMK(item.price)}</span></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ ဝန်ဆောင်ခ</span><span>0.1% + Delivery</span></div>
    </div>
    <label class="muted">Caption (စိတ်ကြိုက်ပြင်နိုင်သည်)</label>
    <textarea id="resellCaptionInput" class="input" rows="3" placeholder="Caption ရေးပါ...">${escapeHtml(item.title)}</textarea>
    <label class="muted">ရောင်းမည့် ဈေးနှုန်း (MMK)</label>
    <input id="resellPriceInput" type="number" class="input" value="${item.price}" min="1000" step="500" />
    <label class="muted">ရောင်းချမည့် အုပ်စု</label>
    <select id="resellAudienceSelect" class="input">
      <option value="public">Public (အများပြည်သူသို့ ရောင်းမည်)</option>
      <option value="friend">Friend (မိတ်ဆွေများကိုသာ ရောင်းမည်)</option>
    </select>
    <div id="resellErr" class="error-text hidden"></div>
    <button type="button" id="confirmResellBtn" class="btn btn-accent" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmResellBtn").onclick = () => {
    const customCaption = document.getElementById("resellCaptionInput").value.trim();
    const price = Number(document.getElementById("resellPriceInput").value || 0);
    const audience = document.getElementById("resellAudienceSelect").value;
    const errEl = document.getElementById("resellErr");
    if (!customCaption || !price || price <= 0) {
      errEl.textContent = "Caption နှင့် မှန်ကန်သော ရောင်းဈေး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    const nowIso = new Date().toISOString();
    state.warehouse[idx] = { ...item, lockedAction: "resell", status: "Listed Resell" };
    state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);

    state.posts.unshift({
      id: `p_sale_${Date.now()}`,
      type: "photo",
      seller: me,
      time: formatDateTimeLabel(nowIso),
      createdAt: nowIso,
      privacy: audience === "friend" ? "Friends" : "Public",
      audience,
      city: item.city || "Yangon",
      category: item.category || "General",
      captionMy: customCaption,
      captionEn: customCaption,
      price,
      mediaUrl: item.mediaUrl || "",
      mediaEmoji: item.emoji || "📦",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });

    saveState();
    modal.classList.add("hidden");
    accountSubTab = "posts";
    state.tab = "account";
    render();
  };
}

function openSingleAuctionModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);

  const minPrice = Math.round(item.price * 0.2);
  const maxPrice = Math.round(item.price * 0.5);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "လေလံတင်ရန် (20% - 50%)";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(item.title)}</strong></div>
      <div class="checkout-row"><span class="muted">ဝယ်ရင်းဈေး</span><span>${formatMMK(item.price)}</span></div>
      <div class="checkout-total"><span>ခွင့်ပြု လေလံဈေး</span><span>${formatMMK(minPrice)} – ${formatMMK(maxPrice)}</span></div>
    </div>
    <label class="muted">လေလံ စတင်ဈေး (MMK)</label>
    <input id="auctionStartInput" type="number" class="input" value="${minPrice}" />
    <label class="muted">Caption (လေလံအကြောင်းအရာ)</label>
    <textarea id="auctionCaptionInput" class="input" rows="3" placeholder="Caption ရေးပါ...">${escapeHtml(item.title)}</textarea>
    <div id="auctionErr" class="error-text hidden"></div>
    <button type="button" id="confirmAuctionBtn" class="btn btn-primary" style="width:100%">လေလံစာမျက်နှာသို့ တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmAuctionBtn").onclick = () => {
    const startPrice = Number(document.getElementById("auctionStartInput").value || 0);
    const caption = document.getElementById("auctionCaptionInput").value.trim();
    const errEl = document.getElementById("auctionErr");
    if (startPrice < minPrice || startPrice > maxPrice) {
      errEl.textContent = `လေလံဈေးသည် ${formatMMK(minPrice)} နှင့် ${formatMMK(maxPrice)} ကြားသာ ဖြစ်ရမည်။`;
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    state.warehouse = state.warehouse.filter((w) => w.id !== item.id);
    state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);

    state.auctionLots.unshift(
      normalizeLot(
        {
          id: `lot_${Date.now()}`,
          mode: "single",
          title: item.title,
          caption,
          seller: me,
          itemsCount: 1,
          secretItems: [item],
          basePrice: item.price,
          startPrice,
          highestBid: startPrice,
          highestBidder: "",
          status: "Open",
          endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
          bids: [],
          createdAt: new Date().toISOString()
        },
        0
      )
    );

    saveState();
    modal.classList.add("hidden");
    state.tab = "auction";
    render();
  };
}

function openBoxAuctionModal() {
  const visibleItems = state.warehouse
    .map(normalizeWarehouseItem)
    .filter((i) => !["Listed Resell", "In Auction", "In Box Auction"].includes(i.status));

  const selectedItems = visibleItems.filter((i) => state.boxDraftIds.includes(i.id));
  if (selectedItems.length < 2) {
    alert("Box ပုံစံနဲ့ လေလံတင်ရန် ပစ္စည်း ၂ မျိုးနဲ့အထက် ရွေးချယ်ထားရပါမည်။");
    return;
  }

  const totalBase = selectedItems.reduce((sum, x) => sum + Number(x.price || 0), 0);
  const minPrice = Math.round(totalBase * 0.2);
  const maxPrice = Math.round(totalBase * 0.5);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = `📦 Box လေလံ (${selectedItems.length} မျိုး)`;
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်းအရေအတွက်</span><strong>${selectedItems.length} မျိုး</strong></div>
      <div class="checkout-row"><span class="muted">စုစုပေါင်း ဝယ်ရင်းဈေး</span><span>${formatMMK(totalBase)}</span></div>
      <div class="checkout-total"><span>ခွင့်ပြု Box လေလံဈေး</span><span>${formatMMK(minPrice)} – ${formatMMK(maxPrice)}</span></div>
    </div>
    ${selectedItems.map((x) => `<div class="box-check-row"><span>${escapeHtml(x.emoji)}</span><strong>${escapeHtml(x.title)}</strong></div>`).join("")}
    <label class="muted" style="display:block;margin-top:8px">လေလံ စတင်ဈေး (MMK)</label>
    <input id="boxAuctionPriceInput" type="number" class="input" value="${minPrice}" />
    <label class="muted">Caption (Box လေလံအကြောင်းအရာ)</label>
    <textarea id="boxAuctionCaptionInput" class="input" rows="3" placeholder="Box လေလံ Caption ရေးပါ..."></textarea>
    <div id="boxAuctionErr" class="error-text hidden"></div>
    <button type="button" id="confirmBoxAuctionBtn" class="btn btn-primary" style="width:100%">Box လေလံတင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmBoxAuctionBtn").onclick = () => {
    const startPrice = Number(document.getElementById("boxAuctionPriceInput").value || 0);
    const caption = document.getElementById("boxAuctionCaptionInput").value.trim();
    const errEl = document.getElementById("boxAuctionErr");
    if (startPrice < minPrice || startPrice > maxPrice) {
      errEl.textContent = `Box လေလံဈေးသည် ${formatMMK(minPrice)} နှင့် ${formatMMK(maxPrice)} ကြားသာ ဖြစ်ရမည်။`;
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    const idSet = new Set(selectedItems.map((x) => x.id));
    state.warehouse = state.warehouse.filter((w) => !idSet.has(w.id));
    state.boxDraftIds = [];

    state.auctionLots.unshift(
      normalizeLot(
        {
          id: `box_${Date.now()}`,
          mode: "box",
          title: `Mystery Box (${selectedItems.length} Items)`,
          caption,
          seller: me,
          itemsCount: selectedItems.length,
          secretItems: selectedItems,
          basePrice: totalBase,
          startPrice,
          highestBid: startPrice,
          highestBidder: "",
          status: "Open",
          endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString(),
          bids: [],
          createdAt: new Date().toISOString()
        },
        0
      )
    );

    saveState();
    modal.classList.add("hidden");
    state.tab = "auction";
    render();
  };
}

function openComplaintModal(orderId) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "BMK Official Office · Complain တက်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(ord.title)}</strong></div>
      <div class="checkout-row"><span class="muted">Escrow ပမာဏ</span><span>${formatMMK(ord.price)}</span></div>
    </div>
    <textarea id="complaintReasonInput" class="input" rows="3" placeholder="Complain အကြောင်းရင်းကို ရေးပါ..."></textarea>
    <div id="complaintErr" class="error-text hidden"></div>
    <button type="button" id="submitComplaintBtn" class="btn btn-primary" style="width:100%">Official ရုံးသို့ တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("submitComplaintBtn").onclick = () => {
    const reason = document.getElementById("complaintReasonInput").value.trim();
    const errEl = document.getElementById("complaintErr");
    if (!reason) {
      errEl.textContent = "Complain အကြောင်းရင်း ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    ord.status = "Dispute Review";
    ord.autoReleaseAt = null;
    ord.complaintReason = reason;
    ord.officialNote = "BMK Official Office က စစ်ဆေးနေပါသည်။";
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openMoveFolderModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const current = normalizeWarehouseItem(state.warehouse[idx], idx);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Folder သတ်မှတ် / ပြောင်းရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="chips" style="margin-bottom:10px">
      ${["", "Personal", "Resell", "Gift"].map((f) => `<button type="button" class="chip" data-pick-folder="${escapeHtml(f)}">${f || "Auto Category"}</button>`).join("")}
    </div>
    <input id="customFolderInput" class="input" value="${escapeHtml(current.folder)}" placeholder="Folder name..." />
    <button type="button" id="saveFolderBtn" class="btn btn-accent" style="width:100%">Save Folder</button>
  `;
  modal.classList.remove("hidden");

  document.querySelectorAll("[data-pick-folder]").forEach((btn) => {
    btn.onclick = () => {
      document.getElementById("customFolderInput").value = btn.dataset.pickFolder;
    };
  });

  document.getElementById("saveFolderBtn").onclick = () => {
    const nextFolder = document.getElementById("customFolderInput").value.trim();
    state.warehouse[idx] = { ...current, folder: nextFolder };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function bindScreenEvents() {
  const coverTrigger = document.getElementById("coverPhotoTrigger");
  if (coverTrigger) coverTrigger.onclick = () => openMediaActionModal("cover");

  const avatarTrigger = document.getElementById("avatarPhotoTrigger");
  if (avatarTrigger) avatarTrigger.onclick = () => openMediaActionModal("avatar");

  const saveBioBtn = document.getElementById("saveInlineBioBtn");
  if (saveBioBtn) {
    saveBioBtn.onclick = () => {
      const me = session.name || "Demo Member";
      const bioVal = (document.getElementById("inlineBioInput")?.value || "").trim();
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), bio: bioVal };
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), bio: bioVal };
      saveState();
      alert("Bio သိမ်းပြီးပါပြီ။");
      render();
    };
  }

  document.querySelectorAll("[data-open-privacy]").forEach((btn) => {
    btn.onclick = () => openPrivacyModal(btn.dataset.openPrivacy);
  });

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.oninput = (e) => {
      const val = e.target.value;
      state.search = looksLikePhone(val) ? "" : val;
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-ftype]").forEach((btn) => {
    btn.onclick = () => {
      state.filterType = btn.dataset.ftype;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-open-seller]").forEach((btn) => {
    btn.onclick = () => {
      activeSellerAccount = btn.dataset.openSeller;
      activePostThreadId = null;
      state.tab = "home";
      render();
    };
  });

  const backFromAcc = document.getElementById("backToFeedFromAccountBtn");
  if (backFromAcc) {
    backFromAcc.onclick = () => {
      activeSellerAccount = null;
      render();
    };
  }

  const backFromThread = document.getElementById("backToFeedBtn");
  if (backFromThread) {
    backFromThread.onclick = () => {
      activePostThreadId = null;
      render();
    };
  }

  const followBtn = document.getElementById("followSellerBtn");
  if (followBtn && activeSellerAccount) {
    followBtn.onclick = () => {
      const idx = state.followedSellers.indexOf(activeSellerAccount);
      if (idx >= 0) state.followedSellers.splice(idx, 1);
      else state.followedSellers.push(activeSellerAccount);
      saveState();
      render();
    };
  }

  const openCreateBtn = document.getElementById("openCreatePostBtn");
  if (openCreateBtn) openCreateBtn.onclick = openCreatePostModal;

  const accCreatePostBtn = document.getElementById("accountCreatePostBtn");
  if (accCreatePostBtn) accCreatePostBtn.onclick = openCreatePostModal;

  document.querySelectorAll(".clickable-photo").forEach((img) => {
    img.onclick = () => openPhotoLightbox(img.dataset.photoUrl, img.dataset.photoName);
  });

  document.querySelectorAll("[data-copy-video-link]").forEach((btn) => {
    btn.onclick = async () => {
      const url = btn.dataset.copyVideoLink;
      try {
        await navigator.clipboard.writeText(url);
        alert("Video link copy ပြီးပါပြီ။");
      } catch {
        prompt("Copy video link:", url);
      }
    };
  });

  document.querySelectorAll("[data-toggle-picker]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const pid = btn.dataset.togglePicker;
      openReactionPostId = openReactionPostId === pid ? null : pid;
      render();
    };
  });

  document.querySelectorAll("[data-react-post]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const pid = btn.dataset.reactPost;
      const key = btn.dataset.reactKey;
      const post = state.posts.find((x) => x.id === pid);
      if (!post) return;
      post.reactions = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.userReactions[pid];
      if (prev && post.reactions[prev] > 0) post.reactions[prev] -= 1;
      if (prev === key) {
        delete state.userReactions[pid];
      } else {
        post.reactions[key] = (post.reactions[key] || 0) + 1;
        state.userReactions[pid] = key;
      }
      openReactionPostId = null;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-comment-post]").forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.dataset.commentPost;
      activePostThreadId = activePostThreadId === pid ? null : pid;
      activeReplyCommentId = null;
      render();
    };
  });

  const addCommentBtn = document.getElementById("addCommentBtn");
  if (addCommentBtn && activePostThreadId) {
    addCommentBtn.onclick = () => {
      const inp = document.getElementById("commentInput");
      const text = inp?.value.trim();
      if (!text) return;
      const post = state.posts.find((x) => x.id === activePostThreadId);
      if (!post) return;
      post.comments = post.comments || [];
      post.comments.push({
        id: `c_${Date.now()}`,
        author: session.name || "Demo Member",
        text,
        time: formatDateTimeLabel(new Date().toISOString()),
        reactions: { like: 0, love: 0, haha: 0, angry: 0 },
        replies: []
      });
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-comment-react]").forEach((btn) => {
    btn.onclick = () => {
      const [cid, key] = btn.dataset.commentReact.split(":");
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      if (!c) return;
      c.reactions = c.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.commentReactions[cid];
      if (prev && c.reactions[prev] > 0) c.reactions[prev] -= 1;
      if (prev === key) delete state.commentReactions[cid];
      else {
        c.reactions[key] = (c.reactions[key] || 0) + 1;
        state.commentReactions[cid] = key;
      }
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-toggle-reply]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.toggleReply;
      activeReplyCommentId = activeReplyCommentId === cid ? null : cid;
      render();
    };
  });

  document.querySelectorAll("[data-send-reply]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.sendReply;
      const inp = document.getElementById(`replyInput-${cid}`);
      const text = inp?.value.trim();
      if (!text) return;
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      if (!c) return;
      c.replies = c.replies || [];
      c.replies.push({
        id: `r_${Date.now()}`,
        author: session.name || "Demo Member",
        text,
        time: formatDateTimeLabel(new Date().toISOString()),
        reactions: { like: 0, love: 0, haha: 0, angry: 0 }
      });
      activeReplyCommentId = null;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-reply-react]").forEach((btn) => {
    btn.onclick = () => {
      const [cid, rid, key] = btn.dataset.replyReact.split(":");
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      const rItem = c?.replies?.find((x) => x.id === rid);
      if (!rItem) return;
      rItem.reactions = rItem.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.replyReactions[rid];
      if (prev && rItem.reactions[prev] > 0) rItem.reactions[prev] -= 1;
      if (prev === key) delete state.replyReactions[rid];
      else {
        rItem.reactions[key] = (rItem.reactions[key] || 0) + 1;
        state.replyReactions[rid] = key;
      }
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.onclick = () => {
      const p = state.posts.find((x) => x.id === btn.dataset.sharePost);
      if (!p) return;
      p.shares = (p.shares || 0) + 1;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-save-post]").forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.dataset.savePost;
      const idx = state.savedIds.indexOf(pid);
      if (idx >= 0) state.savedIds.splice(idx, 1);
      else state.savedIds.push(pid);
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.onclick = () => openBuyConfirmModal(btn.dataset.buyPost);
  });

  document.querySelectorAll("[data-wh-tab]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseFilter = btn.dataset.whTab;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-wh-folder]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseFolder = btn.dataset.whFolder;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-wh-cat]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseCategory = btn.dataset.whCat;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-wh-withdraw]").forEach((btn) => {
    btn.onclick = () => openWithdrawWithAddressModal(btn.dataset.whWithdraw, false, false);
  });
  document.querySelectorAll("[data-wh-resell]").forEach((btn) => {
    btn.onclick = () => openResellModal(btn.dataset.whResell);
  });
  document.querySelectorAll("[data-wh-auction]").forEach((btn) => {
    btn.onclick = () => openSingleAuctionModal(btn.dataset.whAuction);
  });
  document.querySelectorAll("[data-wh-folder-edit]").forEach((btn) => {
    btn.onclick = () => openMoveFolderModal(btn.dataset.whFolderEdit);
  });
  document.querySelectorAll("[data-wh-box-add]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.whBoxAdd;
      const idx = state.warehouse.findIndex((x) => x.id === id);
      if (idx < 0) return;
      const item = normalizeWarehouseItem(state.warehouse[idx], idx);
      if (item.lockedAction && item.lockedAction !== "box") return;
      const pos = state.boxDraftIds.indexOf(id);
      if (pos >= 0) {
        state.boxDraftIds.splice(pos, 1);
        item.lockedAction = null;
      } else {
        state.boxDraftIds.push(id);
        item.lockedAction = "box";
      }
      state.warehouse[idx] = item;
      saveState();
      render();
    };
  });

  const openBoxBtn = document.getElementById("openBoxAuctionBtn");
  if (openBoxBtn) openBoxBtn.onclick = openBoxAuctionModal;
  const clearBoxBtn = document.getElementById("clearBoxDraftBtn");
  if (clearBoxBtn) {
    clearBoxBtn.onclick = () => {
      const set = new Set(state.boxDraftIds);
      state.warehouse = state.warehouse.map((raw, i) => {
        const norm = normalizeWarehouseItem(raw, i);
        return set.has(norm.id) && norm.lockedAction === "box" ? { ...norm, lockedAction: null } : norm;
      });
      state.boxDraftIds = [];
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-seller-handover]").forEach((btn) => {
    btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerHandover, false);
  });
  document.querySelectorAll("[data-seller-pickup-direct]").forEach((btn) => {
    btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerPickupDirect, true);
  });

  document.querySelectorAll("[data-mark-delivered]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.markDelivered);
      if (!ord) return;
      ord.courierDeliveredReported = true;
      ord.status = "Delivered Pending Auto-Release";
      ord.deliveredAt = new Date().toISOString();
      ord.autoReleaseAt = new Date(Date.now() + AUTO_RELEASE_MS).toISOString();
      pushNotification(
        `📦 "${ord.title}" ကို Delivery က ပို့ပြီးကြောင်း တင်ပြပါပြီ။ ၁ နာရီအတွင်း လက်ခံအတည်မပြုရင် ရောင်းသူထံ အလိုလျောက်ငွေလွှဲပါမည်။`,
        "delivery",
        ord.id,
        false
      );
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-bmk-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.bmkConfirm);
      if (!ord) return;
      releaseEscrowToSeller(ord, "BMK Official Office က Delivery အပ်နှံမှုကို အတည်ပြုပြီး Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowConfirm);
      if (!ord || !ord.courierDeliveredReported) return;
      releaseEscrowToSeller(ord, "ဝယ်သူက လက်ခံရရှိကြောင်း အတည်ပြုပြီး Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-escrow-complain]").forEach((btn) => {
    btn.onclick = () => openComplaintModal(btn.dataset.escrowComplain);
  });

  document.querySelectorAll("[data-official-refund]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRefund);
      if (!ord || ord.status === "Released" || ord.status === "Refunded") return;
      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;
      ord.status = "Refunded";
      ord.officialNote = "BMK Official Office က စစ်ဆေးပြီး ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";
      pushNotification(
        `💸 Escrow Refunded: "${ord.title}" အတွက် ${formatMMK(ord.price)} ကို ပြန်အမ်းပြီးပါပြီ။`,
        "bank",
        ord.id,
        true
      );
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-official-release]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRelease);
      if (!ord) return;
      releaseEscrowToSeller(ord, "BMK Official Office က စစ်ဆေးပြီး ရောင်းသူထံ Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  const bidBtn = document.getElementById("bidBtn");
  if (bidBtn) {
    bidBtn.onclick = () => {
      const amt = Number(document.getElementById("bidInput").value || 0);
      if (placeBidOnLot(state.auction, amt, true)) render();
    };
  }

  const settleFeaturedBtn = document.getElementById("settleFeaturedBtn");
  if (settleFeaturedBtn) {
    settleFeaturedBtn.onclick = () => {
      if (settleAuctionLot(state.auction, true)) {
        saveState();
        render();
      }
    };
  }

  document.querySelectorAll("[data-bid-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lotId = btn.dataset.bidLot;
      const lot = state.auctionLots.find((x) => x.id === lotId);
      const inp = document.querySelector(`.bid-lot-input[data-lot-id="${lotId}"]`);
      const amt = Number(inp?.value || 0);
      if (placeBidOnLot(lot, amt, false)) render();
    };
  });

  document.querySelectorAll("[data-settle-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lot = state.auctionLots.find((x) => x.id === btn.dataset.settleLot);
      if (settleAuctionLot(lot, false)) {
        saveState();
        render();
      }
    };
  });

  document.querySelectorAll("[data-open-thread]").forEach((btn) => {
    btn.onclick = () => {
      state.activeChatThreadId = btn.dataset.openThread;
      saveState();
      render();
    };
  });
  const backChatBtn = document.getElementById("backToChatListBtn");
  if (backChatBtn) {
    backChatBtn.onclick = () => {
      state.activeChatThreadId = null;
      saveState();
      render();
    };
  }
  const activeThread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
  const audioCallBtn = document.getElementById("audioCallBtn");
  if (audioCallBtn && activeThread) {
    audioCallBtn.onclick = () => openCallModal(activeThread, "audio");
  }
  const videoCallBtn = document.getElementById("videoCallBtn");
  if (videoCallBtn && activeThread) {
    videoCallBtn.onclick = () => openCallModal(activeThread, "video");
  }

  const sendChatBtn = document.getElementById("sendChatBtn");
  if (sendChatBtn) {
    sendChatBtn.onclick = () => {
      const inp = document.getElementById("chatInput");
      const text = inp?.value.trim();
      const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
      if (!text || !thread) return;
      thread.messages.push({
        id: `m_${Date.now()}`,
        sender: session.name || "Me",
        text,
        me: true,
        time: formatDateTimeLabel(new Date().toISOString())
      });
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-open-notif]").forEach((btn) => {
    btn.onclick = () => {
      const n = state.notifications.find((x) => x.id === btn.dataset.openNotif);
      if (!n) return;
      n.unread = false;
      state.tab = n.targetTab || "home";
      activeSellerAccount = null;
      activePostThreadId = null;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-delete-notif]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.deleteNotif;
      state.notifications = (state.notifications || []).filter((x) => x.id !== id);
      saveState();
      render();
    };
  });
  const clearNonFinanceBtn = document.getElementById("clearNonFinanceNotifBtn");
  if (clearNonFinanceBtn) {
    clearNonFinanceBtn.onclick = () => {
      state.notifications = (state.notifications || []).filter((x) => Boolean(x.isFinance));
      saveState();
      render();
    };
  }
  const markAllBtn = document.getElementById("markAllReadBtn");
  if (markAllBtn) {
    markAllBtn.onclick = () => {
      state.notifications.forEach((n) => (n.unread = false));
      saveState();
      render();
    };
  }

  const demoTopupBtn = document.getElementById("demoTopup50kBtn");
  if (demoTopupBtn) {
    demoTopupBtn.onclick = () => {
      const now = Date.now();
      const lastTopup = Number(state.lastDemoTopupAt || 0);
      if (lastTopup && now < lastTopup + DEMO_TOPUP_COOLDOWN_MS) {
        alert("၁ ရက်အတွက် ၅၀,၀၀၀ MMK ထည့်ပြီးပါပြီ။ ၂၄ နာရီပြန်စောင့်ပါ။");
        return;
      }
      state.availableMMK = (state.availableMMK || 0) + DEMO_TOPUP_LIMIT_MMK;
      state.lastDemoTopupAt = now;
      pushNotification(
        `🏦 Demo ငွေသွင်းခြင်း: ${formatMMK(DEMO_TOPUP_LIMIT_MMK)} ထည့်ပြီးပါပြီ (၂၄ နာရီအတွင်း ထပ်သွင်းမရပါ)။`,
        "bank",
        "",
        true
      );
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-acc-sub]").forEach((btn) => {
    btn.onclick = () => {
      accountSubTab = btn.dataset.accSub;
      render();
    };
  });
  const editFbBtn = document.getElementById("editFbProfileBtn");
  if (editFbBtn) editFbBtn.onclick = openFbProfileModal;

  const openSettingsBtn = document.getElementById("openSettingsPageBtn");
  if (openSettingsBtn) {
    openSettingsBtn.onclick = () => {
      state.tab = "settings";
      saveState();
      render();
    };
  }
  const backAccBtn = document.getElementById("backToAccountFromSettings");
  if (backAccBtn) {
    backAccBtn.onclick = () => {
      state.tab = "account";
      saveState();
      render();
    };
  }

  const editAddrBtn = document.getElementById("editAccountAddressBtn");
  if (editAddrBtn) editAddrBtn.onclick = () => openAddressModal("buyer");

  const editSellerAddrBtn = document.getElementById("editSellerPickupAddressBtn");
  if (editSellerAddrBtn) editSellerAddrBtn.onclick = () => openAddressModal("seller");

  const toggleDarkBtn = document.getElementById("toggleDarkBtn");
  if (toggleDarkBtn) {
    toggleDarkBtn.onclick = () => {
      state.dark = !state.dark;
      saveState();
      render();
    };
  }
  const toggleLangBtn = document.getElementById("toggleLangBtn");
  if (toggleLangBtn) {
    toggleLangBtn.onclick = () => {
      state.lang = state.lang === "my" ? "en" : "my";
      saveState();
      render();
    };
  }

  const sendOtpBtn = document.getElementById("sendOtpBtn");
  if (sendOtpBtn) {
    sendOtpBtn.onclick = () => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      state.pendingOtpCode = code;
      state.pendingOtpExpiresAt = Date.now() + 5 * 60 * 1000;
      pushNotification(`🔐 OTP Code: ${code} (5 minutes valid) — Password ပြောင်းရန် အသုံးပြုပါ။`, "settings", "", false);
      saveState();
      render();
    };
  }

  const changePassBtn = document.getElementById("changePassBtn");
  if (changePassBtn) {
    changePassBtn.onclick = () => {
      const oldP = document.getElementById("oldPassInput").value;
      const newP = document.getElementById("newPassInput").value;
      const otp = (document.getElementById("otpInput")?.value || "").trim();
      const otpValid =
        state.pendingOtpCode &&
        otp === state.pendingOtpCode &&
        Date.now() < Number(state.pendingOtpExpiresAt || 0);

      if (!otpValid) {
        alert("OTP မှားနေသည် သို့မဟုတ် သက်တမ်းကုန်သွားပါပြီ။ OTP အသစ်တောင်းပါ။");
        return;
      }
      if (oldP !== state.userPassword || newP.length < 6) {
        alert("လက်ရှိ Password မှားနေသည် သို့မဟုတ် အသစ်သည် ၆ လုံးအောက် ဖြစ်နေသည်။");
        return;
      }
      state.userPassword = newP;
      state.pendingOtpCode = "";
      state.pendingOtpExpiresAt = 0;
      saveState();
      alert("OTP အတည်ပြုပြီး Password ပြောင်းပြီးပါပြီ။");
      render();
    };
  }

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.replace("index.html");
    };
  }
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.onclick = () => {
    state.tab = btn.dataset.tab;
    activeSellerAccount = null;
    activePostThreadId = null;
    openReactionPostId = null;
    saveState();
    render();
  };
});

document.addEventListener("click", (e) => {
  const topTabBtn = e.target.closest("[data-open-tab]");
  if (topTabBtn) {
    state.tab = topTabBtn.dataset.openTab;
    activeSellerAccount = null;
    activePostThreadId = null;
    openReactionPostId = null;
    saveState();
    render();
    return;
  }
  const nBtn = e.target.closest("#notifBtn");
  if (nBtn) {
    state.tab = "notifications";
    activeSellerAccount = null;
    activePostThreadId = null;
    openReactionPostId = null;
    saveState();
    render();
    return;
  }
  if (openReactionPostId && !e.target.closest(".reaction-picker-wrap")) {
    openReactionPostId = null;
    render();
  }
});

const closeModalBtn = document.getElementById("closeModalBtn");
if (closeModalBtn) {
  closeModalBtn.onclick = () => {
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    modal.classList.add("hidden");
  };
}

window.addEventListener(
  "scroll",
  () => {
    const y = window.scrollY;
    if (y <= 24) {
      searchBarVisible = true;
    } else if (y > lastScrollY + 10) {
      searchBarVisible = false;
    } else if (y < lastScrollY - 10) {
      searchBarVisible = true;
    }
    lastScrollY = y;
    const sticky = document.getElementById("searchSticky");
    if (sticky) sticky.classList.toggle("search-hidden", !searchBarVisible);
  },
  { passive: true }
);

function syncLiveTimers() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);

  document.querySelectorAll("[data-handover-timer]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.handoverTimer);
    if (ord?.sellerHandoverDeadlineAt) el.textContent = formatCountdown(ord.sellerHandoverDeadlineAt);
  });
  document.querySelectorAll("[data-countdown-id]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.countdownId);
    if (ord?.autoReleaseAt) el.textContent = formatCountdown(ord.autoReleaseAt);
  });
  document.querySelectorAll("[data-auction-timer-lot]").forEach((el) => {
    const lot = state.auctionLots.find((x) => x.id === el.dataset.auctionTimerLot);
    if (lot?.endsAt) el.textContent = formatCountdown(lot.endsAt);
  });
  const featTimer = document.querySelector("[data-auction-timer-featured]");
  if (featTimer && state.auction?.endsAt) {
    featTimer.textContent = formatCountdown(state.auction.endsAt);
  }
  applyShellPrefs();
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    state = loadState();
    syncLiveTimers();
    render();
  }
});

window.addEventListener("pageshow", () => {
  state = loadState();
  syncLiveTimers();
  render();
});

setInterval(syncLiveTimers, 1000);

render();
