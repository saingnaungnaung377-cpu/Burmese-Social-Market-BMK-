const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v19";
const PREV_STATE_KEYS = [
  "bmk_state_v18",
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

const REACTIONS = {
  like: { icon: "👍", labelMy: "Like", labelEn: "Like" },
  love: { icon: "❤️", labelMy: "Love", labelEn: "Love" },
  haha: { icon: "😂", labelMy: "Haha", labelEn: "Haha" },
  angry: { icon: "😡", labelMy: "Angry", labelEn: "Angry" }
};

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
  coverUrl: "",
  walletPrivacy: "onlyme"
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
  pendingOtpCode: "",
  pendingOtpExpiresAt: 0,
  userAddress: emptyAddress(),
  sellerPickupAddress: emptyAddress(),
  profileMeta: emptyProfileMeta(),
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
    unread: Boolean(n.unread),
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
      unread: Boolean(n.unread),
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

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    alert("ဖုန်းထဲက ပုံ/ဗီဒီယို အရွယ်အစား ကြီးနေသဖြင့် သိမ်းမရပါ။ ပုံသေးသေး သို့မဟုတ် ဗီဒီယိုတိုတို ရွေးကြည့်ပါ။");
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

function triggerLocalFilePicker(accept, onFile) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (file && typeof onFile === "function") onFile(file);
  };
  input.click();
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

function pushNotification(text, targetTab = "home", targetId = "") {
  const nowIso = new Date().toISOString();
  state.notifications.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    time: formatDateTimeLabel(nowIso),
    createdAt: nowIso,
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
      joined: "2025",
      walletPrivacy: "friends"
    };
  if (name === (session?.name || "Demo Member") && state.profileMeta) {
    return {
      ...base,
      bio: state.profileMeta.bio || base.bio,
      city: state.profileMeta.livesIn || base.city,
      walletPrivacy: state.profileMeta.walletPrivacy || "onlyme"
    };
  }
  return base;
}

function canViewWallet(targetName, privacy) {
  const me = session.name || "Demo Member";
  if (targetName === me) return true;
  if (privacy === "public") return true;
  if (privacy === "friends") return (state.friendsList || []).includes(targetName);
  return false;
}

function getPrivacyLabel(mode) {
  if (mode === "public") return "🌐 Public";
  if (mode === "friends") return "👥 Friends";
  return "🔒 Only Me";
}

function countCommentsAndReplies(post, includeHiddenForOwner = false) {
  const me = session.name || "Demo Member";
  const isOwner = post.seller === me;
  return (post.comments || []).reduce((sum, c) => {
    if (c.hidden && !(isOwner && includeHiddenForOwner)) return sum;
    return sum + 1 + ((c.replies && c.replies.length) || 0);
  }, 0);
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
  state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + sellerFee + pickupFee;

  ord.sellerFeeMMK = sellerFee;
  ord.netSellerPayoutMMK = netToSeller;
  ord.releasedAt = new Date().toISOString();
  ord.status = "Released";
  ord.officialNote = `${noteText} (BMK 0.1%: ${formatMMK(sellerFee)} · Delivery Fee → BMK: ${formatMMK(pickupFee)} · ရောင်းသူရငွေ: ${formatMMK(netToSeller)})`;

  pushNotification(
    `💰 Escrow Released: ${ord.title} အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီး (BMK ရငွေ: ${formatMMK(sellerFee + pickupFee)})။`,
    "delivery",
    ord.id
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
      lot.id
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
    lot.id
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
    lot.id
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
        "ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";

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
    officialNote: serviceable ? `Waybill: ${waybill}` : "ဤလိပ်စာသို့ Delivery မရောက်ပါ။",
    createdAt: existingOrd?.createdAt || nowIso
  };

  if (existingOrd) Object.assign(existingOrd, payload);
  else state.escrowOrders.unshift(payload);

  pushNotification(
    `🚚 Delivery: "${item.title}" (${waybill || "Unavailable"})`,
    "delivery",
    orderId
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

  const titles = {
    home: activeSellerAccount ? `${activeSellerAccount} · Account` : "BMK · ပင်မစာမျက်နှာ",
    warehouse: "သိုလှောင်ရုံ",
    delivery: "Delivery Services",
    auction: "လေလံဈေးကွက်",
    chat: "Messenger",
    notifications: "အသိပေးချက်များ",
    settings: "Settings & Privacy",
    account: "အကောင့်"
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
  const me = session.name || "Demo Member";
  const isOwner = p.seller === me;
  const myReaction = state.userReactions[p.id];
  const activeMeta = myReaction ? REACTIONS[myReaction] : REACTIONS.like;
  const isSaved = state.savedIds.includes(p.id);
  const totalReact = getTotalReactions(p);
  const totalComments = countCommentsAndReplies(p, false);
  const sellerInfo = getSellerInfo(p.seller);
  const audienceTag = p.audience === "friend" ? "👥 Friend Only" : "🌐 Public";
  const r = p.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  const postTime = p.createdAt ? formatDateTimeLabel(p.createdAt) : p.time;

  const mediaHtml =
    p.type === "video"
      ? `
        <video
          class="fb-media"
          src="${escapeHtml(p.mediaUrl)}"
          poster="${escapeHtml(p.posterUrl || "")}"
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          playsinline
          preload="metadata"
          oncontextmenu="return false;"
        ></video>
      `
      : p.mediaUrl
        ? `
          <img
            class="fb-media clickable-photo"
            src="${escapeHtml(p.mediaUrl)}"
            data-photo-url="${escapeHtml(p.mediaUrl)}"
            data-photo-name="bmk-${escapeHtml(p.id)}.jpg"
            alt="${escapeHtml(p.category)}"
            loading="lazy"
          />
        `
        : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`;

  const authorInner = `
    <img class="avatar-img" src="${escapeHtml(sellerInfo.avatarUrl)}" alt="${escapeHtml(p.seller)}" />
    <div>
      <strong>${escapeHtml(p.seller)}</strong>
      <div class="muted">${escapeHtml(postTime)} · ${escapeHtml(p.city)} · ${escapeHtml(audienceTag)}</div>
    </div>
  `;

  const authorHeadHtml = showAuthorLink
    ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>`
    : `<div class="fb-author-wrap" style="cursor:default">${authorInner}</div>`;

  const visibleComments = (p.comments || []).filter((c) => !c.hidden || isOwner);

  const commentSectionHtml = withInlineComments
    ? `
      <div class="comment-section" id="inlineCommentSection">
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="commentInput" class="input" style="margin-bottom:0" placeholder="Comment ရေးရန်..." autocomplete="off" />
          <button type="button" id="addCommentBtn" class="btn btn-accent">Post</button>
        </div>
        <div id="commentList">
          ${
            visibleComments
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
                            .map(([k, m]) => `<button type="button" class="mini-react-btn ${myRr === k ? "active" : ""}" data-reply-react="${c.id}:${rItem.id}:${k}">${m.icon} ${rr[k] || 0}</button>`)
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

                const ownerModControls = isOwner
                  ? `
                    <button type="button" class="mini-react-btn" data-toggle-hide-comment="${p.id}:${c.id}">${c.hidden ? "👁️ Unhide" : "🙈 Hide"}</button>
                    <button type="button" class="mini-react-btn" data-delete-comment="${p.id}:${c.id}">🗑️ Delete</button>
                  `
                  : "";

                return `
                  <div class="comment-item" style="${c.hidden ? "opacity:0.6;border-left:3px solid #d97706" : ""}">
                    <div class="comment-head">
                      <strong>${escapeHtml(c.author)} ${c.hidden ? `<span class="status-badge">Hidden</span>` : ""}</strong>
                      <span class="muted">${escapeHtml(c.time || "now")}</span>
                    </div>
                    <div class="comment-body">${escapeHtml(c.text)}</div>
                    <div class="comment-actions">
                      ${Object.entries(REACTIONS)
                        .map(([k, m]) => `<button type="button" class="mini-react-btn ${myCr === k ? "active" : ""}" data-comment-react="${c.id}:${k}">${m.icon} ${cr[k] || 0}</button>`)
                        .join("")}
                      <button type="button" class="mini-react-btn" data-toggle-reply="${c.id}">↩ Reply</button>
                      ${ownerModControls}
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
      <div class="fb-stats">
        <span>👍 ${r.like || 0} · ❤️ ${r.love || 0} · 😂 ${r.haha || 0} · 😡 ${r.angry || 0} (${totalReact})</span>
        <span>${totalComments} comments · ${p.shares || 0} shares</span>
      </div>
      <div class="fb-actions">
        <div class="reaction-picker-wrap">
          <div class="reaction-picker ${openReactionPostId === p.id ? "open" : ""}">
            ${Object.entries(REACTIONS)
              .map(([key, meta]) => `<button type="button" class="reaction-opt" data-react-post="${p.id}" data-react-key="${key}" title="${meta.labelEn}">${meta.icon}</button>`)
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
  const showWallet = canViewWallet(sellerName, info.walletPrivacy || "friends");

  return `
    <div class="thread-topbar">
      <button type="button" id="backToFeedFromAccountBtn" class="btn btn-outline">← Newsfeed သို့ ပြန်ရန်</button>
      <span class="muted">Account Profile</span>
    </div>
    <div class="card">
      <div class="fb-author-wrap" style="cursor:default;margin-bottom:10px">
        <img class="avatar-img lg" src="${escapeHtml(info.avatarUrl)}" alt="${escapeHtml(sellerName)}" />
        <div>
          <h3 style="margin:0">${escapeHtml(sellerName)}</h3>
          <div class="muted">${escapeHtml(info.city)} · ${escapeHtml(info.rating)} · ${sellerPosts.length} Posts · ${sellerSold.length} Sold</div>
        </div>
      </div>
      <p style="font-size:13px;margin:0 0 10px">${escapeHtml(info.bio)}</p>
      ${
        showWallet
          ? `<div class="price" style="margin-bottom:10px">Balance / Earnings: ${formatMMK(state.sellerWalletMMK)}</div>`
          : `<div class="muted" style="margin-bottom:10px">${getPrivacyLabel(info.walletPrivacy || "friends")} · ဝင်ငွေနှင့် လက်ကျန်ငွေကို သီးသန့်ကန့်သတ်ထားပါသည်။</div>`
      }
      <button type="button" id="followSellerBtn" class="btn ${isFollowed ? "btn-outline" : "btn-accent"}">
        ${isFollowed ? "Following ✓" : "+ Follow"}
      </button>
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
    { key: "all", label: "အားလုံး" },
    { key: "photo", label: "ပုံ (Photo)" },
    { key: "video", label: "ဗီဒီယို (Video)" }
  ];
  const myInfo = getSellerInfo(session.name);

  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}">
      <input id="searchInput" type="text" class="search-box" autocomplete="off" placeholder="စိတ်ကြိုက်ရှာရန်..." value="${escapeHtml(state.search)}" />
    </div>
    <div class="card create-post-trigger">
      <img class="avatar-img" src="${escapeHtml(myInfo.avatarUrl)}" alt="Me" />
      <button type="button" id="openCreatePostBtn" class="create-post-btn">ဖုန်းထဲက ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) တင်ရန်...</button>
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

  const boxBannerHtml =
    boxDraftCount > 0
      ? `
        <div class="card box-draft-banner">
          <strong>📦 Box လေလံ Draft (${boxDraftCount} မျိုး)</strong>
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
            const inBox = state.boxDraftIds.includes(item.id);
            const lock = item.lockedAction || (inBox ? "box" : null);
            const isLockedByOther = (actionName) => lock !== null && lock !== actionName;
            const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && !lock;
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
                  <button type="button" class="wh-act-btn accent" data-wh-resell="${escapeHtml(item.id)}">ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary" data-wh-auction="${escapeHtml(item.id)}">လေလံတင်မယ်</button>
                </div>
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
                  <button type="button" class="wh-act-btn ${isLockedByOther("withdraw") ? "locked" : ""}" data-wh-withdraw="${escapeHtml(item.id)}" ${isLockedByOther("withdraw") ? "disabled" : ""}>${escapeHtml(withdrawLabel)}</button>
                  <button type="button" class="wh-act-btn accent ${isLockedByOther("resell") ? "locked" : ""}" data-wh-resell="${escapeHtml(item.id)}" ${isLockedByOther("resell") ? "disabled" : ""}>2. ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${isLockedByOther("auction") ? "locked" : ""}" data-wh-auction="${escapeHtml(item.id)}" ${isLockedByOther("auction") ? "disabled" : ""}>3. လေလံတင်မယ်</button>
                  <button type="button" class="wh-act-btn box ${isLockedByOther("box") ? "locked" : ""}" data-wh-box-add="${escapeHtml(item.id)}" ${isLockedByOther("box") ? "disabled" : ""}>${inBox ? "4. Box ထဲမှာ ✓" : "4. Box ပုံစံနဲ့လေလံတင်မယ်"}</button>
                </div>
                <div style="margin-top:6px"><button type="button" class="mini-react-btn" data-wh-folder-edit="${escapeHtml(item.id)}">📁 Folder သတ်မှတ်/ပြောင်း</button></div>
              `;
            }

            return `
              <article class="card card-row">
                <div class="thumb">${escapeHtml(item.emoji)}</div>
                <div style="flex:1">
                  <strong>${escapeHtml(item.title)}</strong>
                  <div class="price">${isStock ? "ရောင်းဈေး" : "ဝယ်ရင်း"}: ${formatMMK(item.price)}</div>
                  <div class="warehouse-item-meta">
                    <span class="status-badge">${escapeHtml(item.status)}</span>
                    <span class="type-pill">${escapeHtml(item.category)}</span>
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
      <h3 style="margin:0">သိုလှောင်ရုံ (Warehouse)</h3>
      <div class="warehouse-stats">
        <div class="stat-box"><span class="muted">Items</span><strong>${visibleItems.length}</strong></div>
        <div class="stat-box"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
        <div class="stat-box"><span class="muted">BMK Fee</span><strong>${formatMMK(state.bmkPlatformFeeMMK)}</strong></div>
      </div>
      <div class="muted" style="margin-top:6px">Total Value: ${formatMMK(totalSpent)}</div>
    </div>
    <div class="card box-draft-banner" style="border-left:4px solid #d97706">
      <strong>📢 Warehouse အသိပေးစာ</strong>
      <div class="muted" style="margin-top:4px">၁ နာရီအတွင်း မထုတ်ရင် BMK ရုံးက ပြန်ထုတ်ပြီး ထိန်းသိမ်းခ 0.1% ပေးရပါမည်။</div>
    </div>
    <div class="card card-row">
      <div style="flex:1">
        <strong>📍 Delivery လိပ်စာ</strong>
        <div class="muted" style="margin-top:4px">${escapeHtml(addrReady ? formatAddressLine(savedAddr) : "လိပ်စာ မထည့်ရသေးပါ")}</div>
      </div>
      <button type="button" id="editAccountAddressBtn" class="btn btn-outline">${addrReady ? "Edit" : "Add"}</button>
    </div>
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
      <div class="muted" style="margin-top:4px">Delivery က ပို့ပြီးကြောင်း မတင်ပြရသေးရင် ဝယ်သူဘက်မှာ ခလုတ် ၂ ခု ပါပေမဲ့ နှိပ်မရပါ။</div>
    </div>
    ${
      orders.length
        ? orders
            .map((ord) => {
              const isSeller = ord.seller === me;
              const isBuyer = ord.buyer === me;
              const isBuyerViewOnly = isBuyer && !isSeller;
              const isPendingAuto = ord.status === "Delivered Pending Auto-Release";
              const isDeliveredReported = Boolean(ord.courierDeliveredReported || isPendingAuto);
              const isAutoDispatched =
                ord.status === "Auto-Dispatched (Pending Courier)" ||
                ord.status === "Pickup Requested (Pending Courier)";

              return `
                <article class="card">
                  <div class="card-row">
                    <div>
                      <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                      <div class="muted">Seller: ${escapeHtml(ord.seller)} → Buyer: ${escapeHtml(ord.buyer)}</div>
                      <div class="price">${formatMMK(ord.price)}</div>
                    </div>
                    <span class="status-badge">${escapeHtml(ord.status)}</span>
                  </div>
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
                          ${isSeller && ord.status === "Escrow Held" ? `<button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်မည်</button>` : ""}
                          ${ord.status === "Pickup Requested (Pending Courier)" ? `<button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">🧾 Code / ပြေစာ တင်မည်</button>` : ""}
                          ${ord.status === "Pending Courier Verification" || isAutoDispatched ? `<button type="button" class="mini-react-btn" data-mark-delivered="${escapeHtml(ord.id)}">📦 Delivery ပို့ပြီးကြောင်း တင်ပြမည်</button><button type="button" class="mini-react-btn active" data-bmk-confirm="${escapeHtml(ord.id)}">🏛️ BMK Confirm</button>` : ""}
                          ${ord.status === "Dispute Review" ? `<button type="button" class="mini-react-btn active" data-official-refund="${escapeHtml(ord.id)}">🏢 Refund</button><button type="button" class="mini-react-btn" data-official-release="${escapeHtml(ord.id)}">🏢 Release</button>` : ""}
                        `
                    }
                  </div>
                </article>
              `;
            })
            .join("")
        : `<div class="card muted">Order မရှိသေးပါ။</div>`
    }
  `;
}

function renderAuction() {
  const a = state.auction;
  return `
    <div class="card wallet-banner">
      <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Escrow</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
    </div>
    ${state.auctionLots
      .map(
        (lot) => `
      <div class="card">
        <strong>${lot.mode === "box" ? "📦 Box" : "🔨 Single"} · ${escapeHtml(lot.title)}</strong>
        <div class="muted">Highest: <strong class="price">${formatMMK(lot.highestBid)}</strong> · ${escapeHtml(lot.status)}</div>
        ${
          lot.status === "Open"
            ? `<div style="margin-top:8px;display:flex;gap:8px"><input type="number" class="input bid-lot-input" data-lot-id="${escapeHtml(lot.id)}" style="margin-bottom:0" placeholder="Bid (MMK)" /><button type="button" class="btn btn-primary" data-bid-lot="${escapeHtml(lot.id)}">Bid</button><button type="button" class="mini-react-btn active" data-settle-lot="${escapeHtml(lot.id)}">🏆 Settle</button></div>`
            : ""
        }
      </div>
    `
      )
      .join("")}
    <div class="card">
      <strong>${escapeHtml(a.item || a.title)}</strong>
      <div class="muted">Highest: <strong class="price">${formatMMK(a.highestBid)}</strong> · Leader: ${escapeHtml(a.highestBidder || "None")}</div>
      <div style="margin-top:10px;display:flex;gap:8px">
        <input id="bidInput" type="number" class="input" style="margin-bottom:0" placeholder="Your bid (MMK)" />
        <button type="button" id="bidBtn" class="btn btn-primary">Bid</button>
      </div>
    </div>
  `;
}

function renderChat() {
  if (!state.activeChatThreadId) {
    return `<div class="card">${state.chatThreads.map((t) => `<button type="button" class="fb-author-wrap" data-open-thread="${escapeHtml(t.id)}" style="width:100%;padding:10px 6px"><img class="avatar-img" src="${escapeHtml(t.avatar)}" /><div><strong>${escapeHtml(t.name)}</strong></div></button>`).join("")}</div>`;
  }
  const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId) || state.chatThreads[0];
  return `
    <div class="card">
      <button type="button" id="backToChatListBtn" class="btn btn-outline">←</button>
      <strong style="margin-left:8px">${escapeHtml(thread.name)}</strong>
      <div style="margin:12px 0;max-height:50vh;overflow-y:auto">
        ${thread.messages.map((m) => `<div style="margin-bottom:8px;text-align:${m.me ? "right" : "left"}"><span style="display:inline-block;padding:8px 12px;border-radius:14px;background:${m.me ? "#0084ff" : "#e4e6eb"};color:${m.me ? "#fff" : "#000"}">${escapeHtml(m.text)}</span></div>`).join("")}
      </div>
      <div style="display:flex;gap:8px">
        <input id="chatInput" class="input" style="margin-bottom:0" placeholder="Message..." />
        <button type="button" id="sendChatBtn" class="btn btn-primary">Send</button>
      </div>
    </div>
  `;
}

function renderNotificationsPage() {
  return `
    <div class="card"><strong>🔔 Notifications</strong></div>
    ${(state.notifications || []).map((n) => `<button type="button" class="card" data-open-notif="${escapeHtml(n.id)}" style="width:100%;text-align:left">${escapeHtml(n.text)}</button>`).join("") || `<div class="card muted">Notification မရှိပါ။</div>`}
  `;
}

function renderSettingsPage() {
  const otpActive = state.pendingOtpCode && Date.now() < Number(state.pendingOtpExpiresAt || 0);
  return `
    <div class="card">
      <button type="button" id="backToAccountFromSettings" class="btn btn-outline">←</button>
      <strong style="margin-left:8px">⚙️ Settings & Privacy</strong>
      <div style="margin-top:12px;display:flex;gap:8px">
        <button type="button" id="toggleDarkBtn" class="btn btn-outline">Dark Mode</button>
        <button type="button" id="logoutBtn" class="btn btn-primary">Log out</button>
      </div>
    </div>
    <div class="card">
      <strong>Password & Security (OTP)</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <input id="oldPassInput" type="password" class="input" placeholder="လက်ရှိ Password" style="margin-bottom:0" />
        <input id="newPassInput" type="password" class="input" placeholder="Password အသစ်" style="margin-bottom:0" />
        <div style="display:flex;gap:8px">
          <button type="button" id="sendOtpBtn" class="btn btn-outline" style="flex:1">📩 OTP တောင်းမည်</button>
          <span class="muted" style="align-self:center;font-size:12px">${otpActive ? `OTP: <strong>${escapeHtml(state.pendingOtpCode)}</strong>` : "OTP မရှိ"}</span>
        </div>
        <input id="otpInput" class="input" placeholder="OTP ၆ လုံး" style="margin-bottom:0" />
        <button type="button" id="changePassBtn" class="btn btn-accent">Password ပြောင်းမည်</button>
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
  const privacy = pm.walletPrivacy || "onlyme";
  const showWallet = canViewWallet(me, privacy);

  const coverStyle = pm.coverUrl
    ? `background:url('${escapeHtml(pm.coverUrl)}') center/cover no-repeat`
    : "background:linear-gradient(135deg,#1877f2,#42b72a)";

  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div id="coverPhotoTrigger" style="height:135px;cursor:pointer;position:relative;${coverStyle}">
        <span class="type-pill" style="position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,0.6);color:#fff">📷 Cover</span>
      </div>
      <div style="padding:0 16px 16px;margin-top:-38px">
        <img id="avatarPhotoTrigger" class="avatar-img lg" src="${escapeHtml(myInfo.avatarUrl)}" alt="Profile" style="border:3px solid #fff;width:80px;height:80px;cursor:pointer" />
        <h3 style="margin:6px 0 2px">${escapeHtml(me)}</h3>
        <div class="muted">${escapeHtml(session.contact || "Guest mode")}</div>
        <p style="font-size:13px;margin:8px 0">${escapeHtml(pm.bio || "")}</p>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0">
          <span class="muted">ဝင်ငွေ / လက်ကျန်ငွေ Privacy:</span>
          <select id="walletPrivacySelect" class="input" style="width:auto;margin-bottom:0;padding:6px 10px">
            <option value="onlyme" ${privacy === "onlyme" ? "selected" : ""}>🔒 Only Me</option>
            <option value="friends" ${privacy === "friends" ? "selected" : ""}>👥 Friends</option>
            <option value="public" ${privacy === "public" ? "selected" : ""}>🌐 Public</option>
          </select>
        </div>
        ${
          showWallet
            ? `<div class="price">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div><div class="muted">Available: ${formatMMK(state.availableMMK)} · Escrow: ${formatMMK(state.escrowMMK)}</div>`
            : `<div class="muted">ဝင်ငွေနှင့် လက်ကျန်ငွေကို ဖွက်ထားပါသည်။</div>`
        }
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="accountCreatePostBtn" class="btn btn-primary">+ Post တင်ရန်</button>
          <button type="button" id="editFbProfileBtn" class="btn btn-accent">✏️ Edit Profile</button>
          <button type="button" id="openSettingsPageBtn" class="btn btn-outline">⚙️ Settings</button>
        </div>
      </div>
    </div>

    <div class="chips">
      <button type="button" class="chip ${accountSubTab === "posts" ? "active" : ""}" data-acc-sub="posts">Posts (${myPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "friends" ? "active" : ""}" data-acc-sub="friends">Friends (${myFriends.length})</button>
      <button type="button" class="chip ${accountSubTab === "sold" ? "active" : ""}" data-acc-sub="sold">Sold (${mySold.length})</button>
      <button type="button" class="chip ${accountSubTab === "saved" ? "active" : ""}" data-acc-sub="saved">Saved (${savedPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "wallet" ? "active" : ""}" data-acc-sub="wallet">Wallet</button>
    </div>

    ${
      accountSubTab === "wallet"
        ? showWallet
          ? `<div class="card"><div class="checkout-row"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div><div class="checkout-row"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div><div class="checkout-row"><span class="muted">Seller Earnings</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div></div>`
          : `<div class="card muted">${getPrivacyLabel(privacy)} · Wallet ကို ကန့်သတ်ထားပါသည်။</div>`
        : accountSubTab === "friends"
          ? `<div class="card">${myFriends.map((f) => `<div class="muted" style="margin-top:6px">👥 ${escapeHtml(f)}</div>`).join("")}</div>`
          : accountSubTab === "sold"
            ? `<div class="card">${mySold.map((s) => `<div class="muted" style="margin-top:6px">${escapeHtml(s.title)} · ${formatMMK(s.price)}</div>`).join("") || `<div class="muted">Sold မရှိသေးပါ။</div>`}</div>`
            : accountSubTab === "saved"
              ? `<div>${savedPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: true })).join("") || `<div class="card muted">Saved မရှိသေးပါ။</div>`}</div>`
              : `<div>${myPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: false })).join("") || `<div class="card muted">Post မရှိသေးပါ။</div>`}</div>`
    }
  `;
}

function render() {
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
    settings: renderSettingsPage,
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function openPhotoActionSheet(kind) {
  const isCover = kind === "cover";
  const me = session.name || "Demo Member";
  const info = getSellerInfo(me);
  const currentUrl = isCover ? state.profileMeta?.coverUrl || "" : info.avatarUrl || "";

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isCover ? "Cover Photo စီမံရန်" : "Profile Photo စီမံရန်";
  document.getElementById("modalBody").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" id="photoSheetSaveBtn" class="btn btn-outline" ${currentUrl ? "" : "disabled"}>📥 ဖုန်းထဲ Save မည်</button>
      <button type="button" id="photoSheetPickBtn" class="btn btn-primary">📷 အသစ်တင်မည် (ဖုန်းထဲက ရွေးရန်)</button>
      <button type="button" id="photoSheetDeleteBtn" class="btn btn-accent" ${currentUrl ? "" : "disabled"}>🗑️ ဖျက်မည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("photoSheetSaveBtn").onclick = () => {
    if (currentUrl) openPhotoLightbox(currentUrl, `${kind}-${Date.now()}.jpg`);
  };
  document.getElementById("photoSheetPickBtn").onclick = () => {
    triggerLocalFilePicker("image/*", async (file) => {
      const dataUrl = await readFileAsDataUrl(file);
      if (isCover) state.profileMeta.coverUrl = dataUrl;
      else state.sellers[me] = { ...(state.sellers[me] || info), avatarUrl: dataUrl };
      saveState();
      modal.classList.add("hidden");
      render();
    });
  };
  document.getElementById("photoSheetDeleteBtn").onclick = () => {
    if (isCover) state.profileMeta.coverUrl = "";
    else state.sellers[me] = { ...(state.sellers[me] || info), avatarUrl: DEFAULT_AVATAR };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openFbProfileModal() {
  const pm = state.profileMeta || emptyProfileMeta();
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Edit Profile";
  document.getElementById("modalBody").innerHTML = `
    <textarea id="pfBio" class="input" rows="2" placeholder="Bio">${escapeHtml(pm.bio || "")}</textarea>
    <input id="pfWork" class="input" placeholder="Work" value="${escapeHtml(pm.work || "")}" />
    <input id="pfEdu" class="input" placeholder="Education" value="${escapeHtml(pm.education || "")}" />
    <input id="pfCity" class="input" placeholder="Lives in" value="${escapeHtml(pm.livesIn || "")}" />
    <select id="pfWalletPrivacy" class="input">
      <option value="onlyme" ${pm.walletPrivacy === "onlyme" ? "selected" : ""}>ဝင်ငွေ/လက်ကျန်ငွေ: Only Me</option>
      <option value="friends" ${pm.walletPrivacy === "friends" ? "selected" : ""}>ဝင်ငွေ/လက်ကျန်ငွေ: Friends</option>
      <option value="public" ${pm.walletPrivacy === "public" ? "selected" : ""}>ဝင်ငွေ/လက်ကျန်ငွေ: Public</option>
    </select>
    <button type="button" id="saveFbProfileBtn" class="btn btn-primary" style="width:100%">Profile သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("saveFbProfileBtn").onclick = () => {
    const me = session.name || "Demo Member";
    state.profileMeta = {
      ...pm,
      bio: document.getElementById("pfBio").value.trim(),
      work: document.getElementById("pfWork").value.trim(),
      education: document.getElementById("pfEdu").value.trim(),
      livesIn: document.getElementById("pfCity").value.trim() || "Yangon",
      walletPrivacy: document.getElementById("pfWalletPrivacy").value
    };
    state.sellers[me] = {
      ...(state.sellers[me] || getSellerInfo(me)),
      bio: state.profileMeta.bio,
      city: state.profileMeta.livesIn,
      walletPrivacy: state.profileMeta.walletPrivacy
    };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function checkVideoDuration(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    const timer = setTimeout(() => resolve({ ok: true, duration: 0 }), 5000);
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      resolve({ ok: Number(v.duration || 0) <= MAX_VIDEO_SECONDS, duration: Number(v.duration || 0) });
    };
    v.onerror = () => {
      clearTimeout(timer);
      resolve({ ok: false, duration: 0, error: true });
    };
  });
}

function openCreatePostModal() {
  let pickedDataUrl = "";
  let pickedType = "photo";
  let pickedFileName = "";

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Post အသစ်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <button type="button" id="pickMediaFileBtn" class="btn btn-outline" style="width:100%;margin-bottom:8px">📱 ဖုန်းထဲက ပုံ / ဗီဒီယို ရွေးမည်</button>
    <div id="pickedMediaPreview" class="muted" style="margin-bottom:10px">ဖိုင် မရွေးရသေးပါ။</div>
    <input id="newPostCaption" class="input" placeholder="Caption / ပစ္စည်းအကြောင်းအရာ..." />
    <input id="newPostPrice" type="number" class="input" placeholder="ဈေးနှုန်း (MMK)" value="15000" />
    <input id="newPostCity" class="input" placeholder="မြို့" value="Yangon" />
    <div id="createPostError" class="error-text hidden"></div>
    <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("pickMediaFileBtn").onclick = () => {
    triggerLocalFilePicker("image/*,video/*", async (file) => {
      pickedType = file.type.startsWith("video/") ? "video" : "photo";
      pickedFileName = file.name;
      pickedDataUrl = await readFileAsDataUrl(file);
      document.getElementById("pickedMediaPreview").textContent = `✅ ရွေးပြီး: ${pickedFileName}`;
    });
  };

  document.getElementById("submitPostBtn").onclick = async () => {
    const caption = document.getElementById("newPostCaption").value.trim();
    const price = Number(document.getElementById("newPostPrice").value || 0);
    const city = document.getElementById("newPostCity").value.trim() || "Myanmar";
    const errEl = document.getElementById("createPostError");

    if (!caption || !pickedDataUrl) {
      errEl.textContent = "Caption နဲ့ ဖုန်းထဲက ပုံ/ဗီဒီယို ရွေးပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    if (pickedType === "video") {
      const check = await checkVideoDuration(pickedDataUrl);
      if (!check.ok) {
        errEl.textContent = "၃ မိနစ်ထက် ပိုရှည်သော Video ကို တင်ခွင့်မပြုပါ။";
        errEl.classList.remove("hidden");
        return;
      }
    }

    const author = session.name || "Demo Member";
    const nowIso = new Date().toISOString();
    const postId = `p_${Date.now()}`;
    state.posts.unshift({
      id: postId,
      type: pickedType,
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
      mediaUrl: pickedDataUrl,
      mediaEmoji: pickedType === "video" ? "🎥" : "🖼️",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });

    state.warehouse.unshift(
      normalizeWarehouseItem(
        {
          id: `stk_${postId}`,
          postId,
          title: caption,
          price,
          emoji: pickedType === "video" ? "🎥" : "📦",
          mediaUrl: pickedDataUrl,
          seller: author,
          city,
          category: "Stock",
          folder: "Stock",
          status: "Stock (On Sale)",
          purchasedAt: nowIso
        },
        0
      )
    );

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
    <a class="btn btn-accent" style="display:block;text-align:center" href="${escapeHtml(url)}" download="${escapeHtml(filename)}">📥 ဖုန်းထဲ Save မည်</a>
  `;
  modal.classList.remove("hidden");
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((p) => p.id === postId && !p.sold);
  if (!post) return;
  const titleText = state.lang === "my" ? post.captionMy : post.captionEn;
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Escrow ဖြင့် ဝယ်ယူမှု အတည်ပြုရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(titleText)}</strong></div>
      <div class="checkout-total"><span>ဈေးနှုန်း</span><span>${formatMMK(post.price)}</span></div>
    </div>
    <input id="bankPassInput" type="password" class="input" placeholder="Bank PIN (123456)" />
    <div id="buyErrorText" class="error-text hidden"></div>
    <button type="button" id="confirmBuyBtn" class="btn btn-primary" style="width:100%">Escrow ဖြင့် ရှင်းမည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmBuyBtn").onclick = () => {
    const pass = document.getElementById("bankPassInput").value;
    const errEl = document.getElementById("buyErrorText");
    if (pass !== state.bankPin) {
      errEl.textContent = "PIN မှားနေပါတယ်။";
      errEl.classList.remove("hidden");
      return;
    }
    if (state.availableMMK < post.price) {
      errEl.textContent = "Balance မလုံလောက်ပါ။";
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
      serviceable: true,
      deliveryAddress: hasSavedDeliveryAddress(addr) ? { ...addr } : null,
      status: "Escrow Held",
      courierDeliveredReported: false,
      sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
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
            status: "In Warehouse",
            purchasedAt,
            withdrawDeadline
          },
          0
        )
      );
    }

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
  document.getElementById("modalTitle").textContent = isSeller ? "Seller Pickup Address" : "Delivery လိပ်စာ";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လိပ်စာအပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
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
      note: ""
    };
    if (!nextAddr.recipientName || !nextAddr.phone || !nextAddr.streetAddress) return;
    if (isSeller) state.sellerPickupAddress = nextAddr;
    else state.userAddress = nextAddr;
    saveState();
    modal.classList.add("hidden");
    if (typeof onSaved === "function") onSaved(nextAddr);
    else render();
  };
}

function openWithdrawWithAddressModal(itemId, pickupMode = false) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  const savedAddr = getNormalizedAddress("buyer");
  const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && item.status === "In Warehouse";
  const routeType = pickupMode ? "DELIVERY_PICKUP" : within1Hour ? "DIRECT_TO_BUYER" : "BMK_OFFICE_TO_BUYER";

  const commit = (addrToUse) => {
    const ok = isDeliveryServiceable(addrToUse);
    createAutoDeliveryOrder(item, addrToUse, routeType);
    if (ok) {
      state.warehouse = state.warehouse.filter((w) => w.id !== itemId);
      state.boxDraftIds = state.boxDraftIds.filter((id) => id !== itemId);
    } else {
      item.status = "Delivery Unavailable";
      state.warehouse[idx] = item;
    }
    saveState();
    state.tab = "delivery";
    render();
  };

  if (hasSavedDeliveryAddress(savedAddr)) commit(savedAddr);
  else openAddressModal("buyer", commit);
}

function openResellModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "ပြန်ရောင်းမည်";
  document.getElementById("modalBody").innerHTML = `
    <textarea id="resellCaptionInput" class="input" rows="2">${escapeHtml(item.title)}</textarea>
    <input id="resellPriceInput" type="number" class="input" value="${item.price}" />
    <button type="button" id="confirmResellBtn" class="btn btn-accent" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("confirmResellBtn").onclick = () => {
    const caption = document.getElementById("resellCaptionInput").value.trim() || item.title;
    const price = Number(document.getElementById("resellPriceInput").value || item.price);
    const nowIso = new Date().toISOString();
    state.warehouse[idx] = { ...item, lockedAction: "resell", status: "Listed Resell" };
    state.posts.unshift({
      id: `p_sale_${Date.now()}`,
      type: "photo",
      seller: session.name || "Demo Member",
      time: formatDateTimeLabel(nowIso),
      createdAt: nowIso,
      privacy: "Public",
      audience: "public",
      city: item.city || "Yangon",
      category: item.category || "General",
      captionMy: caption,
      captionEn: caption,
      price,
      mediaUrl: item.mediaUrl || "",
      mediaEmoji: item.emoji || "📦",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });
    saveState();
    modal.classList.add("hidden");
    state.tab = "home";
    render();
  };
}

function openSingleAuctionModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  const startPrice = Math.round(item.price * 0.3) || 1000;
  state.warehouse = state.warehouse.filter((w) => w.id !== item.id);
  state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);
  state.auctionLots.unshift(
    normalizeLot(
      {
        id: `lot_${Date.now()}`,
        mode: "single",
        title: item.title,
        seller: session.name || "Demo Member",
        secretItems: [item],
        basePrice: item.price,
        startPrice,
        highestBid: startPrice,
        status: "Open",
        endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString()
      },
      0
    )
  );
  saveState();
  state.tab = "auction";
  render();
}

function openBoxAuctionModal() {
  const selectedItems = state.warehouse.filter((i) => state.boxDraftIds.includes(i.id));
  if (selectedItems.length < 2) {
    alert("Box လေလံအတွက် ပစ္စည်း ၂ မျိုးနဲ့အထက် ရွေးပါ။");
    return;
  }
  const totalBase = selectedItems.reduce((s, x) => s + Number(x.price || 0), 0);
  const startPrice = Math.round(totalBase * 0.3) || 1000;
  const set = new Set(selectedItems.map((x) => x.id));
  state.warehouse = state.warehouse.filter((w) => !set.has(w.id));
  state.boxDraftIds = [];
  state.auctionLots.unshift(
    normalizeLot(
      {
        id: `box_${Date.now()}`,
        mode: "box",
        title: `Mystery Box (${selectedItems.length} Items)`,
        seller: session.name || "Demo Member",
        itemsCount: selectedItems.length,
        secretItems: selectedItems,
        basePrice: totalBase,
        startPrice,
        highestBid: startPrice,
        status: "Open",
        endsAt: new Date(Date.now() + AUCTION_DURATION_MS).toISOString()
      },
      0
    )
  );
  saveState();
  state.tab = "auction";
  render();
}

function openMoveFolderModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const folder = prompt("Folder name:", state.warehouse[idx].folder || "");
  if (folder === null) return;
  state.warehouse[idx].folder = folder.trim();
  saveState();
  render();
}

function openSellerHandoverModal(orderId, defaultPickup = false) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Delivery သို့ ပစ္စည်းအပ်နှံရန်";
  document.getElementById("modalBody").innerHTML = `
    <input id="handoverTracking" class="input" placeholder="Tracking / Waybill နံပါတ်" value="${escapeHtml(ord.trackingCode || "")}" />
    <input id="handoverProof" class="input" placeholder="ပြေစာ Proof URL / Note" value="${escapeHtml(ord.handoverProofUrl || "receipt-ok")}" />
    <button type="button" id="submitHandoverBtn" class="btn btn-primary" style="width:100%">အပ်နှံပြီးကြောင်း တင်မည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("submitHandoverBtn").onclick = () => {
    const tracking = document.getElementById("handoverTracking").value.trim() || `EXP-${Date.now().toString().slice(-6)}`;
    ord.courier = defaultPickup ? "Exp Delivery (Pickup)" : "Exp Delivery";
    ord.trackingCode = tracking;
    ord.handoverProofUrl = document.getElementById("handoverProof").value.trim() || "receipt-ok";
    ord.status = "Pending Courier Verification";
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openComplaintModal(orderId) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const reason = prompt("Complain အကြောင်းရင်း:");
  if (!reason) return;
  ord.status = "Dispute Review";
  ord.complaintReason = reason;
  saveState();
  render();
}

function bindScreenEvents() {
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.oninput = (e) => {
      state.search = looksLikePhone(e.target.value) ? "" : e.target.value;
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-ftype]").forEach((btn) => {
    btn.onclick = () => { state.filterType = btn.dataset.ftype; saveState(); render(); };
  });

  document.querySelectorAll("[data-open-seller]").forEach((btn) => {
    btn.onclick = () => { activeSellerAccount = btn.dataset.openSeller; activePostThreadId = null; state.tab = "home"; render(); };
  });

  const backFromAcc = document.getElementById("backToFeedFromAccountBtn");
  if (backFromAcc) backFromAcc.onclick = () => { activeSellerAccount = null; render(); };
  const backFromThread = document.getElementById("backToFeedBtn");
  if (backFromThread) backFromThread.onclick = () => { activePostThreadId = null; render(); };

  const followBtn = document.getElementById("followSellerBtn");
  if (followBtn && activeSellerAccount) {
    followBtn.onclick = () => {
      const i = state.followedSellers.indexOf(activeSellerAccount);
      if (i >= 0) state.followedSellers.splice(i, 1);
      else state.followedSellers.push(activeSellerAccount);
      saveState();
      render();
    };
  }

  const openCreateBtn = document.getElementById("openCreatePostBtn");
  if (openCreateBtn) openCreateBtn.onclick = openCreatePostModal;
  const accCreatePostBtn = document.getElementById("accountCreatePostBtn");
  if (accCreatePostBtn) accCreatePostBtn.onclick = openCreatePostModal;

  const coverTrig = document.getElementById("coverPhotoTrigger");
  if (coverTrig) coverTrig.onclick = () => openPhotoActionSheet("cover");
  const avatarTrig = document.getElementById("avatarPhotoTrigger");
  if (avatarTrig) avatarTrig.onclick = () => openPhotoActionSheet("avatar");

  const walletPrivacySel = document.getElementById("walletPrivacySelect");
  if (walletPrivacySel) {
    walletPrivacySel.onchange = (e) => {
      const me = session.name || "Demo Member";
      state.profileMeta.walletPrivacy = e.target.value;
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), walletPrivacy: e.target.value };
      saveState();
      render();
    };
  }

  document.querySelectorAll(".clickable-photo").forEach((img) => {
    img.onclick = () => openPhotoLightbox(img.dataset.photoUrl, img.dataset.photoName);
  });

  document.querySelectorAll("[data-toggle-picker]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      openReactionPostId = openReactionPostId === btn.dataset.togglePicker ? null : btn.dataset.togglePicker;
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
      if (prev === key) delete state.userReactions[pid];
      else {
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
      activePostThreadId = activePostThreadId === btn.dataset.commentPost ? null : btn.dataset.commentPost;
      activeReplyCommentId = null;
      render();
    };
  });

  const addCommentBtn = document.getElementById("addCommentBtn");
  if (addCommentBtn && activePostThreadId) {
    addCommentBtn.onclick = () => {
      const text = document.getElementById("commentInput")?.value.trim();
      if (!text) return;
      const post = state.posts.find((x) => x.id === activePostThreadId);
      if (!post) return;
      post.comments = post.comments || [];
      post.comments.push({
        id: `c_${Date.now()}`,
        author: session.name || "Demo Member",
        text,
        hidden: false,
        time: formatDateTimeLabel(new Date().toISOString()),
        reactions: { like: 0, love: 0, haha: 0, angry: 0 },
        replies: []
      });
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-toggle-hide-comment]").forEach((btn) => {
    btn.onclick = () => {
      const [pid, cid] = btn.dataset.toggleHideComment.split(":");
      const c = state.posts.find((x) => x.id === pid)?.comments?.find((x) => x.id === cid);
      if (c) { c.hidden = !c.hidden; saveState(); render(); }
    };
  });

  document.querySelectorAll("[data-delete-comment]").forEach((btn) => {
    btn.onclick = () => {
      const [pid, cid] = btn.dataset.deleteComment.split(":");
      const post = state.posts.find((x) => x.id === pid);
      if (post) { post.comments = (post.comments || []).filter((x) => x.id !== cid); saveState(); render(); }
    };
  });

  document.querySelectorAll("[data-toggle-reply]").forEach((btn) => {
    btn.onclick = () => { activeReplyCommentId = activeReplyCommentId === btn.dataset.toggleReply ? null : btn.dataset.toggleReply; render(); };
  });

  document.querySelectorAll("[data-send-reply]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.sendReply;
      const text = document.getElementById(`replyInput-${cid}`)?.value.trim();
      if (!text) return;
      const c = state.posts.find((x) => x.id === activePostThreadId)?.comments?.find((x) => x.id === cid);
      if (!c) return;
      c.replies = c.replies || [];
      c.replies.push({ id: `r_${Date.now()}`, author: session.name || "Demo Member", text, time: formatDateTimeLabel(new Date().toISOString()), reactions: { like: 0, love: 0, haha: 0, angry: 0 } });
      activeReplyCommentId = null;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.onclick = () => { const p = state.posts.find((x) => x.id === btn.dataset.sharePost); if (p) { p.shares = (p.shares || 0) + 1; saveState(); render(); } };
  });

  document.querySelectorAll("[data-save-post]").forEach((btn) => {
    btn.onclick = () => {
      const i = state.savedIds.indexOf(btn.dataset.savePost);
      if (i >= 0) state.savedIds.splice(i, 1);
      else state.savedIds.push(btn.dataset.savePost);
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.onclick = () => openBuyConfirmModal(btn.dataset.buyPost);
  });

  document.querySelectorAll("[data-wh-tab]").forEach((btn) => { btn.onclick = () => { state.warehouseFilter = btn.dataset.whTab; saveState(); render(); }; });
  document.querySelectorAll("[data-wh-folder]").forEach((btn) => { btn.onclick = () => { state.warehouseFolder = btn.dataset.whFolder; saveState(); render(); }; });
  document.querySelectorAll("[data-wh-cat]").forEach((btn) => { btn.onclick = () => { state.warehouseCategory = btn.dataset.whCat; saveState(); render(); }; });
  document.querySelectorAll("[data-wh-withdraw]").forEach((btn) => { btn.onclick = () => openWithdrawWithAddressModal(btn.dataset.whWithdraw, false); });
  document.querySelectorAll("[data-wh-resell]").forEach((btn) => { btn.onclick = () => openResellModal(btn.dataset.whResell); });
  document.querySelectorAll("[data-wh-auction]").forEach((btn) => { btn.onclick = () => openSingleAuctionModal(btn.dataset.whAuction); });
  document.querySelectorAll("[data-wh-folder-edit]").forEach((btn) => { btn.onclick = () => openMoveFolderModal(btn.dataset.whFolderEdit); });
  document.querySelectorAll("[data-wh-box-add]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.whBoxAdd;
      const idx = state.warehouse.findIndex((x) => x.id === id);
      if (idx < 0) return;
      const pos = state.boxDraftIds.indexOf(id);
      if (pos >= 0) { state.boxDraftIds.splice(pos, 1); state.warehouse[idx].lockedAction = null; }
      else { state.boxDraftIds.push(id); state.warehouse[idx].lockedAction = "box"; }
      saveState();
      render();
    };
  });

  const openBoxBtn = document.getElementById("openBoxAuctionBtn");
  if (openBoxBtn) openBoxBtn.onclick = openBoxAuctionModal;
  const clearBoxBtn = document.getElementById("clearBoxDraftBtn");
  if (clearBoxBtn) clearBoxBtn.onclick = () => { state.boxDraftIds = []; saveState(); render(); };

  document.querySelectorAll("[data-seller-handover]").forEach((btn) => { btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerHandover, false); });
  document.querySelectorAll("[data-seller-pickup-direct]").forEach((btn) => { btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerPickupDirect, true); });

  document.querySelectorAll("[data-mark-delivered]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.markDelivered);
      if (!ord) return;
      ord.courierDeliveredReported = true;
      ord.status = "Delivered Pending Auto-Release";
      ord.autoReleaseAt = new Date(Date.now() + AUTO_RELEASE_MS).toISOString();
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-bmk-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.bmkConfirm);
      if (ord) { releaseEscrowToSeller(ord, "BMK Confirm"); saveState(); render(); }
    };
  });

  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowConfirm);
      if (ord && ord.courierDeliveredReported) { releaseEscrowToSeller(ord, "ဝယ်သူ လက်ခံအတည်ပြုပြီး"); saveState(); render(); }
    };
  });

  document.querySelectorAll("[data-escrow-complain]").forEach((btn) => { btn.onclick = () => openComplaintModal(btn.dataset.escrowComplain); });

  document.querySelectorAll("[data-official-refund]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRefund);
      if (ord && ord.status !== "Released" && ord.status !== "Refunded") {
        state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
        state.availableMMK += ord.price;
        ord.status = "Refunded";
        saveState();
        render();
      }
    };
  });

  document.querySelectorAll("[data-official-release]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRelease);
      if (ord) { releaseEscrowToSeller(ord, "Official Release"); saveState(); render(); }
    };
  });

  const bidBtn = document.getElementById("bidBtn");
  if (bidBtn) bidBtn.onclick = () => { if (placeBidOnLot(state.auction, Number(document.getElementById("bidInput").value || 0), true)) render(); };

  document.querySelectorAll("[data-bid-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lotId = btn.dataset.bidLot;
      const lot = state.auctionLots.find((x) => x.id === lotId);
      const amt = Number(document.querySelector(`.bid-lot-input[data-lot-id="${lotId}"]`)?.value || 0);
      if (placeBidOnLot(lot, amt, false)) render();
    };
  });

  document.querySelectorAll("[data-settle-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lot = state.auctionLots.find((x) => x.id === btn.dataset.settleLot);
      if (settleAuctionLot(lot, false)) { saveState(); render(); }
    };
  });

  document.querySelectorAll("[data-open-thread]").forEach((btn) => { state.activeChatThreadId = btn.dataset.openThread; saveState(); render(); });
  const backChatBtn = document.getElementById("backToChatListBtn");
  if (backChatBtn) backChatBtn.onclick = () => { state.activeChatThreadId = null; saveState(); render(); };
  const sendChatBtn = document.getElementById("sendChatBtn");
  if (sendChatBtn) {
    sendChatBtn.onclick = () => {
      const text = document.getElementById("chatInput")?.value.trim();
      const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
      if (!text || !thread) return;
      thread.messages.push({ id: `m_${Date.now()}`, sender: session.name || "Me", text, me: true, time: formatDateTimeLabel(new Date().toISOString()) });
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
      saveState();
      render();
    };
  });

  const editAddrBtn = document.getElementById("editAccountAddressBtn");
  if (editAddrBtn) editAddrBtn.onclick = () => openAddressModal("buyer");

  document.querySelectorAll("[data-acc-sub]").forEach((btn) => { accountSubTab = btn.dataset.accSub; render(); });
  const editFbBtn = document.getElementById("editFbProfileBtn");
  if (editFbBtn) editFbBtn.onclick = openFbProfileModal;
  const openSettingsBtn = document.getElementById("openSettingsPageBtn");
  if (openSettingsBtn) openSettingsBtn.onclick = () => { state.tab = "settings"; saveState(); render(); };
  const backAccBtn = document.getElementById("backToAccountFromSettings");
  if (backAccBtn) backAccBtn.onclick = () => { state.tab = "account"; saveState(); render(); };
  const toggleDarkBtn = document.getElementById("toggleDarkBtn");
  if (toggleDarkBtn) toggleDarkBtn.onclick = () => { state.dark = !state.dark; saveState(); render(); };
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.onclick = () => { localStorage.removeItem(SESSION_KEY); window.location.replace("index.html"); };

  const sendOtpBtn = document.getElementById("sendOtpBtn");
  if (sendOtpBtn) {
    sendOtpBtn.onclick = () => {
      state.pendingOtpCode = String(Math.floor(100000 + Math.random() * 900000));
      state.pendingOtpExpiresAt = Date.now() + 5 * 60 * 1000;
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
      if (!state.pendingOtpCode || otp !== state.pendingOtpCode || Date.now() > Number(state.pendingOtpExpiresAt || 0)) {
        alert("OTP မှားနေသည် သို့မဟုတ် သက်တမ်းကုန်သွားပါပြီ။");
        return;
      }
      if (oldP !== state.userPassword || newP.length < 6) {
        alert("Password မမှန်ပါ။");
        return;
      }
      state.userPassword = newP;
      state.pendingOtpCode = "";
      saveState();
      alert("Password ပြောင်းပြီးပါပြီ။");
      render();
    };
  }
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.onclick = () => {
    state.tab = btn.dataset.tab;
    activeSellerAccount = null;
    activePostThreadId = null;
    saveState();
    render();
  };
});

document.addEventListener("click", (e) => {
  const nBtn = e.target.closest("#notifBtn");
  if (nBtn) {
    state.tab = "notifications";
    activeSellerAccount = null;
    activePostThreadId = null;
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
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    modal.classList.add("hidden");
  };
}

setInterval(() => {
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);
  applyShellPrefs();
}, 1000);

render();
