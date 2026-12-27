const SESSION_KEY = "bmk_session_v1";
const STATE_KEY = "bmk_state_v12";
const PREV_STATE_KEYS = [
  "bmk_state_v11",
  "bmk_state_v10",
  "bmk_state_v9",
  "bmk_state_v8",
  "bmk_state_v7",
  "bmk_state_v6",
  "bmk_state_v5"
];
const MAX_VIDEO_SECONDS = 180;
const AUTO_RELEASE_MS = 3 * 60 * 60 * 1000;
const WITHDRAW_WINDOW_MS = 60 * 60 * 1000;
const AUCTION_DURATION_MS = 24 * 60 * 60 * 1000;
const FEE_RATE = 0.001;

const BMK_OFFICE_ORIGIN = {
  hub: "BMK Official Office",
  address: "No. 48, Pyay Road, Hlaing Township, Yangon",
  phone: "09-400000000"
};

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

const defaultMessengerThreads = [
  {
    id: "thread_bmk_support",
    name: "BMK Official Support",
    role: "Escrow & Dispute Desk",
    online: true,
    unread: 1,
    messages: [
      { id: "m_1", sender: "BMK Official Support", text: "မင်္ဂလာပါ။ Escrow၊ Warehouse ၁ နာရီ rule နဲ့ Delivery အတွက် မေးမြန်းနိုင်ပါတယ်။", time: "Just now", me: false }
    ]
  },
  {
    id: "thread_delivery_hub",
    name: "Exp Delivery Hub",
    role: "Courier Dispatch",
    online: true,
    unread: 0,
    messages: [
      { id: "m_2", sender: "Exp Delivery Hub", text: "BMK ရုံးမှ ထုတ်ယူမည်နှိပ်ပြီးပါက Waybill အလိုလျောက် ထွက်လာပါမည်။", time: "10m ago", me: false }
    ]
  }
];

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
  userAddress: {
    recipientName: "",
    phone: "",
    city: "Yangon",
    township: "",
    streetAddress: "",
    note: ""
  },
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
  chats: cloneData(baseData.chats || []),
  messengerThreads: cloneData(defaultMessengerThreads),
  activeChatThreadId: "",
  chatSearch: "",
  notifications: cloneData(baseData.notifications || [])
};

function normalizeWarehouseItem(item, index) {
  const purchasedAt = item.purchasedAt || new Date().toISOString();
  const deadline =
    item.withdrawDeadline ||
    new Date(new Date(purchasedAt).getTime() + WITHDRAW_WINDOW_MS).toISOString();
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
    trackingCode: item.trackingCode || ""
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
    createdAt: lot.createdAt || new Date().toISOString()
  };
}

function normalizeMessengerThreads(threads, legacyChats) {
  const list = Array.isArray(threads) && threads.length ? threads : cloneData(defaultMessengerThreads);
  const normalized = list.map((t, idx) => ({
    id: t.id || `thread_${idx}`,
    name: t.name || "BMK Member",
    role: t.role || "Marketplace",
    online: t.online !== false,
    unread: Number(t.unread || 0),
    messages: Array.isArray(t.messages) ? t.messages : []
  }));
  if (Array.isArray(legacyChats) && legacyChats.length) {
    const support = normalized[0];
    const existingTexts = new Set(support.messages.map((m) => `${m.sender}|${m.text}`));
    legacyChats.forEach((c, i) => {
      const key = `${c.sender || "Me"}|${c.text || ""}`;
      if (c.text && !existingTexts.has(key)) {
        support.messages.push({
          id: `legacy_${i}`,
          sender: c.sender || "Me",
          text: c.text,
          time: c.time || "Earlier",
          me: Boolean(c.me)
        });
      }
    });
  }
  return normalized;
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
    merged.userAddress = { ...cloneData(defaultState.userAddress), ...(saved.userAddress || {}) };
    merged.warehouse = (merged.warehouse || []).map(normalizeWarehouseItem);
    merged.auctionLots = (merged.auctionLots || []).map(normalizeLot);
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
    merged.notifications = Array.isArray(merged.notifications) ? merged.notifications : [];
    merged.messengerThreads = normalizeMessengerThreads(merged.messengerThreads, merged.chats);
    merged.activeChatThreadId = merged.activeChatThreadId || "";
    merged.chatSearch = merged.chatSearch || "";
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

function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function formatMMK(num) {
  return `${Number(num || 0).toLocaleString()} MMK`;
}

function calcFee01Percent(amount) {
  return Math.max(1, Math.round(Number(amount || 0) * FEE_RATE));
}

function pushNotification(text) {
  state.notifications.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    time: "Just now",
    unread: true
  });
}

function formatTimeShort(isoOrLabel) {
  if (!isoOrLabel) return "Just now";
  const d = new Date(isoOrLabel);
  if (Number.isNaN(d.getTime())) return String(isoOrLabel);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function ensureThreadForPeer(peerName, role = "Seller") {
  const cleanName = (peerName || "BMK Seller").trim();
  const id = `thread_${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
  let thread = state.messengerThreads.find((t) => t.id === id || t.name === cleanName);
  if (!thread) {
    thread = {
      id,
      name: cleanName,
      role,
      online: true,
      unread: 0,
      messages: [
        {
          id: `m_init_${Date.now()}`,
          sender: cleanName,
          text: `${cleanName} နှင့် စကားပြောခန်း စတင်ပါပြီ။`,
          time: formatTimeShort(new Date().toISOString()),
          me: false
        }
      ]
    };
    state.messengerThreads.unshift(thread);
  }
  return thread;
}

function formatDateLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString(state.lang === "my" ? "my-MM" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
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

function getNormalizedAddress() {
  const addr = state.userAddress || {};
  return {
    recipientName: addr.recipientName || session.name || "",
    phone: addr.phone || "",
    city: addr.city || "Yangon",
    township: addr.township || "",
    streetAddress: addr.streetAddress || "",
    note: addr.note || ""
  };
}

function formatAddressLine(addr) {
  if (!addr || !addr.streetAddress) return "လိပ်စာ မထည့်ရသေးပါ";
  const parts = [
    addr.recipientName,
    addr.phone,
    addr.streetAddress,
    addr.township,
    addr.city
  ].filter(Boolean);
  return parts.join(" · ");
}

function getSellerInfo(name) {
  return (
    state.sellers[name] || {
      avatarUrl: DEFAULT_AVATAR,
      bio: "BMK Marketplace seller account.",
      city: "Myanmar",
      rating: "4.7 ★",
      joined: "2025"
    }
  );
}

function countCommentsAndReplies(post) {
  return (post.comments || []).reduce(
    (sum, c) => sum + 1 + ((c.replies && c.replies.length) || 0),
    0
  );
}

function releaseEscrowToSeller(ord, noteText) {
  if (!ord || ord.status === "Released" || ord.status === "Refunded") return false;
  const sellerFee = calcFee01Percent(ord.price);
  const netToSeller = Math.max(0, ord.price - sellerFee);

  state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
  state.sellerWalletMMK = (state.sellerWalletMMK || 0) + netToSeller;
  state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + sellerFee;

  ord.sellerFeeMMK = sellerFee;
  ord.netSellerPayoutMMK = netToSeller;
  ord.status = "Released";
  ord.officialNote = `${noteText} (BMK ဝန်ဆောင်ခ 0.1%: ${formatMMK(sellerFee)} · ရောင်းသူရငွေ: ${formatMMK(netToSeller)})`;

  pushNotification(
    `💰 Escrow Released: ${ord.title} အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီး (BMK fee 0.1%: ${formatMMK(sellerFee)})။`
  );
  return true;
}

function createAutoDeliveryOrder(item, addr, routeType) {
  const nowMs = Date.now();
  const isFromOffice = routeType === "BMK_OFFICE_TO_BUYER";
  const existingOrd = state.escrowOrders.find((o) => o.id === item.orderId);
  const orderId = existingOrd ? existingOrd.id : `dlv_${nowMs}`;
  const waybill = `EXP-AUTO-${String(nowMs).slice(-6)}`;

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
    pickupLabel: isFromOffice
      ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
      : `${item.seller || "Seller"} Pickup (${item.city || "Myanmar"})`,
    dropoffLabel: formatAddressLine(addr),
    deliveryAddress: { ...addr },
    deliveryRoute: isFromOffice ? "BMK Office -> Buyer" : "Direct to Buyer",
    courier: "Exp Delivery (Auto)",
    trackingCode: waybill,
    handoverProofUrl: existingOrd?.handoverProofUrl || "",
    status: "Auto-Dispatched (Pending Courier)",
    dispatchedAt: new Date(nowMs).toISOString(),
    handoverAt: new Date(nowMs).toISOString(),
    deliveredAt: null,
    autoReleaseAt: null,
    complaintReason: "",
    officialNote: isFromOffice
      ? `BMK ရုံးမှ အလိုလျောက် Delivery အပ်ပြီးပါပြီ (${waybill})။`
      : `၁ နာရီအတွင်း ထုတ်ယူသဖြင့် ဝယ်သူလိပ်စာသို့ တိုက်ရိုက်ပို့ရန် Delivery အပ်ပြီးပါပြီ (${waybill})။`,
    createdAt: existingOrd?.createdAt || new Date(nowMs).toISOString()
  };

  if (existingOrd) {
    Object.assign(existingOrd, payload);
  } else {
    state.escrowOrders.unshift(payload);
  }

  pushNotification(
    `🚚 Auto Delivery Dispatched: "${item.title}" (${waybill}) — ${payload.pickupLabel} → ${payload.dropoffLabel}`
  );
  return payload;
}

function settleAuctionLot(lot, isFeatured = false) {
  if (!lot || lot.status === "Settled") return false;
  const me = session.name || "Demo Member";
  const winner = lot.highestBidder || (lot.bids.length ? lot.bids[lot.bids.length - 1].user : "");
  const finalAmount = Number(lot.highestBid || 0);

  if (!winner || !lot.bids.length) {
    lot.status = "Ended (No Bids)";
    pushNotification(`🔨 လေလံ "${lot.title || lot.item}" မှာ Bid တင်သူမရှိဘဲ ပြီးဆုံးသွားပါပြီ။`);
    return true;
  }

  const nowMs = Date.now();
  const purchasedAt = new Date(nowMs).toISOString();
  const withdrawDeadline = new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString();
  const orderId = `auc_esc_${nowMs}`;
  const title = lot.title || lot.item || "Auction Item";
  const savedAddr = getNormalizedAddress();

  if (winner === me) {
    state.reservedMMK = Math.max(0, state.reservedMMK - finalAmount);
    state.escrowMMK = (state.escrowMMK || 0) + finalAmount;
  }

  state.escrowOrders.unshift({
    id: orderId,
    postId: lot.id,
    buyer: winner,
    seller: lot.seller || "BMK Official",
    title,
    price: finalAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨",
    category: "Auction",
    pickupLabel: `${lot.seller || "BMK Official"} Pickup`,
    dropoffLabel: formatAddressLine(savedAddr),
    deliveryAddress: { ...savedAddr },
    deliveryRoute: "BMK Office",
    courier: "",
    trackingCode: "",
    handoverProofUrl: "",
    status: "Escrow Held",
    handoverAt: null,
    deliveredAt: null,
    autoReleaseAt: null,
    complaintReason: "",
    officialNote: "လေလံအနိုင်ရ Escrow ငွေထိန်းသိမ်းထားသည်။ ၁ နာရီအတွင်း Warehouse မှာ ထုတ်ယူမည်မနှိပ်ပါက BMK ရုံးသို့ ပို့မည်။",
    createdAt: purchasedAt
  });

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
            purchasedAt,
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
    soldAt: purchasedAt
  });

  lot.status = "Settled";
  lot.winner = winner;
  if (isFeatured) state.auction.status = "Settled";

  pushNotification(
    `🏆 လေလံပြီးဆုံး: "${title}" ကို ${winner} က ${formatMMK(finalAmount)} ဖြင့် အနိုင်ရရှိပြီး Escrow ထဲ ဝင်သွားပါပြီ။`
  );
  return true;
}

function placeBidOnLot(lot, amount, isFeatured = false) {
  const me = session.name || "Demo Member";
  if (!lot || lot.status === "Settled") {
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
    `🔨 Bid Placed: "${lot.title || lot.item}" အတွက် ${me} က ${formatMMK(amount)} တင်လိုက်ပါပြီ။`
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
        ord.officialNote = "၁ နာရီအတွင်း ထုတ်ယူမည် မနှိပ်သဖြင့် Delivery က BMK ရုံးသို့ ပို့ရမည်။";
      }

      pushNotification(
        `🏛️ ၁ နာရီကျော်သွားသဖြင့် "${item.title}" ကို BMK ရုံးက ထိန်းသိမ်းထားပြီး ထိန်းသိမ်းခ 0.1% (${formatMMK(fee)}) ဖြတ်တောက်လိုက်ပါပြီ။`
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
          "Delivery အတည်ပြုပြီး ၃ နာရီအတွင်း ဝယ်သူအတည်ပြုချက်မရှိသဖြင့် ရောင်းသူထံ အလိုလျောက် လွှဲပြီးပါပြီ။"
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
    home: activeSellerAccount
      ? `${activeSellerAccount} · Account`
      : state.lang === "my"
        ? "BMK · ပင်မစာမျက်နှာ"
        : "BMK · Feed",
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    delivery: state.lang === "my" ? "Delivery Services" : "Delivery Services",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: state.lang === "my" ? "Messenger" : "Messenger",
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

  const videoLinkBarHtml =
    p.type === "video"
      ? `
        <div class="video-link-bar">
          <span class="muted">🎥 Video Link Only (No direct download)</span>
          <button type="button" class="mini-react-btn" data-copy-video-link="${escapeHtml(p.mediaUrl)}">🔗 Copy Link</button>
        </div>
      `
      : "";

  const authorInner = `
    <img class="avatar-img" src="${escapeHtml(sellerInfo.avatarUrl)}" alt="${escapeHtml(p.seller)}" />
    <div>
      <strong>${escapeHtml(p.seller)}</strong>
      <div class="muted">${escapeHtml(p.time)} · ${escapeHtml(p.city)} · ${escapeHtml(audienceTag)}</div>
    </div>
  `;

  const authorHeadHtml = showAuthorLink
    ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>`
    : `<div class="fb-author-wrap" style="cursor:default">${authorInner}</div>`;

  const commentSectionHtml = withInlineComments
    ? `
      <div class="comment-section" id="inlineCommentSection">
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="commentInput" class="input" style="margin-bottom:0" placeholder="Comment ရေးရန်..." />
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
                        <input id="replyInput-${c.id}" class="input" style="margin-bottom:0" placeholder="Reply ရေးရန်..." />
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
          <div class="muted">${escapeHtml(info.city)} · ${escapeHtml(info.rating)} · Joined ${escapeHtml(info.joined)}</div>
          <div class="muted">${sellerPosts.length} Active Posts · ${sellerSold.length} Sold</div>
        </div>
      </div>
      <p style="font-size:13px;margin:0 0 12px">${escapeHtml(info.bio)}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="followSellerBtn" class="btn ${isFollowed ? "btn-outline" : "btn-accent"}">
          ${isFollowed ? "Following ✓" : "+ Follow"}
        </button>
        <button type="button" class="btn btn-primary" data-message-seller="${escapeHtml(sellerName)}">💬 Message</button>
      </div>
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
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `
          )
          .join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
      }
    </div>

    ${sellerPosts.map((p) => renderPostCard(p, { showAuthorLink: false })).join("")}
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
      <input id="searchInput" class="search-box" placeholder="${state.lang === "my" ? "စိတ်ကြိုက်ရှာရန်..." : "Search anything..."}" value="${escapeHtml(state.search)}" />
    </div>
    <div class="card create-post-trigger">
      <img class="avatar-img" src="${escapeHtml(myInfo.avatarUrl)}" alt="Me" />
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
  const savedAddr = getNormalizedAddress();
  const hasSavedAddr = Boolean(savedAddr.recipientName && savedAddr.phone && savedAddr.streetAddress);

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

  const noticeCardHtml = `
    <div class="card box-draft-banner">
      <strong>⚠️ Warehouse ထိန်းသိမ်းခ & ၁ နာရီ စည်းမျဉ်း</strong>
      <div class="muted" style="margin-top:4px;line-height:1.5">
        ဝယ်ပြီး <strong>၁ နာရီအတွင်း</strong> "ထုတ်ယူမည်" ကို နှိပ်မှ ဝယ်သူလိပ်စာသို့ တိုက်ရိုက်ပို့မည်။ ကျော်သွားပါက Delivery က <strong>BMK ရုံးသို့ ပို့မည်</strong>ဖြစ်ပြီး ထိန်းသိမ်းခအဖြစ် <strong>0.1%</strong> ဖြတ်တောက်ပါမည်။ BMK ရုံးမှ ထုတ်ယူမည်နှိပ်ပါက Delivery အလိုလျောက် အပ်ပေးပါမည်။
      </div>
      <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="muted">📍 Saved Address: ${escapeHtml(hasSavedAddr ? formatAddressLine(savedAddr) : "မထည့်ရသေးပါ")}</span>
        <button type="button" id="editAccountAddressBtn" class="mini-react-btn active">✏️ ${hasSavedAddr ? "Edit Address" : "Add Address"}</button>
      </div>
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
            const inBox = state.boxDraftIds.includes(item.id);
            const lock = item.lockedAction || (inBox ? "box" : null);
            const isLockedByOther = (actionName) => lock !== null && lock !== actionName;
            const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && !lock;
            const withdrawLabel =
              item.status === "Stored at BMK Office"
                ? "1. BMK ရုံးမှ ထုတ်ယူမည် (Auto Delivery)"
                : within1Hour
                  ? `1. ထုတ်ယူမည် (${formatCountdown(item.withdrawDeadline)})`
                  : "1. ထုတ်ယူမည် (BMK ရုံးမှပို့မည်)";

            return `
            <article class="card card-row">
              <div class="thumb">${escapeHtml(item.emoji)}</div>
              <div style="flex:1">
                <strong>${escapeHtml(item.title)}</strong>
                <div class="price">ဝယ်ရင်း: ${formatMMK(item.price)}</div>
                <div class="warehouse-item-meta">
                  <span class="status-badge ${item.status.includes("Dispatched") || item.status === "Withdrawn" ? "done" : item.status === "Stored at BMK Office" ? "courier" : ""}">${escapeHtml(item.status)}</span>
                  <span class="type-pill">${escapeHtml(item.category)}</span>
                  <span class="type-pill">${item.folder ? `📁 ${escapeHtml(item.folder)}` : "Auto Category"}</span>
                  ${item.trackingCode ? `<span class="type-pill">🔖 ${escapeHtml(item.trackingCode)}</span>` : ""}
                  ${item.storageFeeApplied ? `<span class="status-badge dispute">0.1% Fee: ${formatMMK(item.storageFeeMMK)}</span>` : ""}
                </div>

                <div class="warehouse-action-grid">
                  <button type="button" class="wh-act-btn ${lock === "withdraw" ? "selected-lock" : ""} ${isLockedByOther("withdraw") ? "locked" : ""}" data-wh-withdraw="${escapeHtml(item.id)}" ${isLockedByOther("withdraw") ? "disabled" : ""}>${escapeHtml(withdrawLabel)}</button>
                  <button type="button" class="wh-act-btn accent ${lock === "resell" ? "selected-lock" : ""} ${isLockedByOther("resell") ? "locked" : ""}" data-wh-resell="${escapeHtml(item.id)}" ${isLockedByOther("resell") ? "disabled" : ""}>2. ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${lock === "auction" ? "selected-lock" : ""} ${isLockedByOther("auction") ? "locked" : ""}" data-wh-auction="${escapeHtml(item.id)}" ${isLockedByOther("auction") ? "disabled" : ""}>3. လေလံတင်မယ်</button>
                  <button type="button" class="wh-act-btn box ${lock === "box" ? "selected-lock" : ""} ${isLockedByOther("box") ? "locked" : ""}" data-wh-box-add="${escapeHtml(item.id)}" ${isLockedByOther("box") ? "disabled" : ""}>${inBox ? "4. Box ထဲမှာ ✓" : "4. Box ပုံစံနဲ့လေလံတင်မယ်"}</button>
                </div>

                <div style="margin-top:6px">
                  <button type="button" class="mini-react-btn" data-wh-folder-edit="${escapeHtml(item.id)}">📁 Folder သတ်မှတ်/ပြောင်း</button>
                </div>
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
        <div class="stat-box"><span class="muted">BMK Fee (0.1%)</span><strong>${formatMMK(state.bmkPlatformFeeMMK)}</strong></div>
      </div>
      <div class="muted" style="margin-top:6px">Total Warehouse Value: ${formatMMK(totalSpent)}</div>
    </div>
    ${noticeCardHtml}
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
  const savedAddr = getNormalizedAddress();
  const hasSavedAddr = Boolean(savedAddr.recipientName && savedAddr.phone && savedAddr.streetAddress);

  return `
    <div class="card">
      <div class="card-row">
        <div>
          <h3 style="margin:0">🚚 Delivery Services (BMK Partner Hub)</h3>
          <div class="muted" style="margin-top:4px">
            BMK ရုံးမှ ထုတ်ယူမည်နှိပ်ပါက အလိုလျောက် Delivery အပ်ပေးပြီး Pickup → Dropoff လိပ်စာအသေးစိတ်ကို အောက်တွင် ပြပါသည်။
          </div>
        </div>
        <button type="button" id="editAccountAddressBtn" class="mini-react-btn active">✏️ Edit Address</button>
      </div>
      <div class="muted" style="margin-top:8px">
        📍 Default Buyer Address: <strong>${escapeHtml(hasSavedAddr ? formatAddressLine(savedAddr) : "မထည့်ရသေးပါ")}</strong>
      </div>
    </div>

    ${
      orders.length
        ? orders
            .map((ord) => {
              const isSeller = ord.seller === me;
              const isBuyer = ord.buyer === me;
              const isPendingAuto = ord.status === "Delivered Pending Auto-Release";
              const badgeClass =
                ord.status === "Released" || ord.status === "Refunded" || ord.status.includes("Dispatched")
                  ? "done"
                  : ord.status === "Dispute Review"
                    ? "dispute"
                    : ord.status === "Pending Courier Verification" || isPendingAuto
                      ? "courier"
                      : "";

              const feePreview = calcFee01Percent(ord.price);
              const pickupText =
                ord.pickupLabel ||
                (ord.deliveryRoute && ord.deliveryRoute.includes("BMK Office")
                  ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
                  : `${ord.seller} Pickup`);
              const dropoffText =
                ord.dropoffLabel ||
                (ord.deliveryAddress && ord.deliveryAddress.streetAddress
                  ? formatAddressLine(ord.deliveryAddress)
                  : hasSavedAddr
                    ? formatAddressLine(savedAddr)
                    : `${ord.buyer} (လိပ်စာ မထည့်ရသေးပါ)`);

              return `
                <article class="card">
                  <div class="card-row">
                    <div>
                      <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                      <div class="muted">Seller: ${escapeHtml(ord.seller)} → Buyer: ${escapeHtml(ord.buyer)}</div>
                      <div class="price">${formatMMK(ord.price)} <span class="muted">(0.1% Fee: ${formatMMK(feePreview)})</span></div>
                    </div>
                    <span class="status-badge ${badgeClass}">${escapeHtml(ord.status)}</span>
                  </div>

                  <div class="checkout-summary" style="margin-top:8px">
                    <div class="checkout-row"><span class="muted">📥 ယူမည့်နေရာ (Pickup)</span><strong>${escapeHtml(pickupText)}</strong></div>
                    <div class="checkout-row"><span class="muted">📤 ပို့မည့်နေရာ (Dropoff)</span><strong>${escapeHtml(dropoffText)}</strong></div>
                  </div>

                  <div class="warehouse-item-meta" style="margin-top:8px">
                    <span class="type-pill">📍 Route: ${escapeHtml(ord.deliveryRoute || "BMK Office")}</span>
                    <span class="type-pill">🚚 ${escapeHtml(ord.courier || "Not handed over")}</span>
                    <span class="type-pill">🔖 ${escapeHtml(ord.trackingCode || "No Waybill")}</span>
                    ${ord.handoverProofUrl ? `<a class="mini-react-btn" href="${escapeHtml(ord.handoverProofUrl)}" target="_blank" rel="noopener">🧾 ပြေစာကြည့်ရန်</a>` : ""}
                  </div>

                  ${
                    isPendingAuto && ord.autoReleaseAt
                      ? `<div class="status-badge courier" style="display:inline-block;margin-top:8px">⏱️ 3h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></div>`
                      : ""
                  }
                  ${ord.complaintReason ? `<div class="error-text">Complain: ${escapeHtml(ord.complaintReason)}</div>` : ""}
                  ${ord.officialNote ? `<div class="muted" style="margin-top:8px">${escapeHtml(ord.officialNote)}</div>` : ""}

                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
                    ${
                      isSeller && ord.status === "Escrow Held"
                        ? `<button type="button" class="btn btn-accent" data-seller-handover="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်ပြီးကြောင်း တင်မည်</button>`
                        : ""
                    }
                    ${
                      ord.status === "Pending Courier Verification"
                        ? `<button type="button" class="mini-react-btn active" data-bmk-confirm="${escapeHtml(ord.id)}">🏛️ BMK Confirm & Release (0.1% Fee)</button>`
                        : ""
                    }
                    ${
                      isBuyer && (isPendingAuto || ord.status === "Escrow Held" || ord.status === "Dispute Review" || ord.status.includes("Dispatched"))
                        ? `<button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}">✓ လက်ခံရရှိကြောင်း အတည်ပြု</button>`
                        : ""
                    }
                    ${
                      isBuyer && (isPendingAuto || ord.status === "Pending Courier Verification" || ord.status.includes("Dispatched"))
                        ? `<button type="button" class="mini-react-btn" data-escrow-complain="${escapeHtml(ord.id)}">⚠️ Complain တက်မည်</button>`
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
          : `<span class="status-badge courier">⏱️ <span data-auction-timer-lot="${escapeHtml(lot.id)}">${formatCountdown(lot.endsAt)}</span></span>`;

      return `
      <div class="card">
        <div class="card-row">
          <div>
            <strong>${lot.mode === "box" ? "📦 Box Auction" : "🔨 Single Auction"} · ${escapeHtml(lot.title)}</strong>
            <div class="muted">Seller: ${escapeHtml(lot.seller)} · Start: ${formatMMK(lot.startPrice)} · Highest: <strong class="price">${formatMMK(lot.highestBid)}</strong></div>
            <div class="muted">Leader: ${escapeHtml(lot.highestBidder || "None")} ${isHighestMe ? "(You)" : ""}</div>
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
            : `<div class="muted" style="margin-top:8px">Winner payout & 0.1% BMK fee ကို Delivery Services ထဲတွင် ကြည့်နိုင်ပါသည်။</div>`
        }
      </div>
    `;
    })
    .join("");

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
      <strong>Bid history</strong>
      ${(a.bids || []).slice().reverse().map((b) => `<div class="muted" style="margin-top:6px">${escapeHtml(b.user)} · ${formatMMK(b.amount)}</div>`).join("") || `<div class="muted" style="margin-top:6px">Bid မရှိသေးပါ။</div>`}
    </div>
  `;
}

function renderChat() {
  const q = (state.chatSearch || "").trim().toLowerCase();
  const threads = (state.messengerThreads || []).filter((t) => {
    if (!q) return true;
    const last = t.messages[t.messages.length - 1]?.text || "";
    return t.name.toLowerCase().includes(q) || t.role.toLowerCase().includes(q) || last.toLowerCase().includes(q);
  });

  const activeThread = state.messengerThreads.find((t) => t.id === state.activeChatThreadId);

  if (activeThread) {
    const info = getSellerInfo(activeThread.name);
    const messagesHtml = activeThread.messages.length
      ? activeThread.messages
          .map(
            (m) => `
          <div style="display:flex;flex-direction:column;align-items:${m.me ? "flex-end" : "flex-start"};margin-bottom:8px">
            <div class="chat-bubble ${m.me ? "me" : ""}" style="max-width:82%;margin-bottom:2px">
              ${m.me ? "" : `<strong>${escapeHtml(m.sender)}:</strong> `}${escapeHtml(m.text)}
            </div>
            <span class="muted" style="font-size:11px">${escapeHtml(m.time || "Just now")}</span>
          </div>
        `
          )
          .join("")
      : `<div class="muted">စာစတင်ပို့လိုက်ပါ။</div>`;

    return `
      <div class="card" style="padding:10px 12px">
        <div class="card-row">
          <div style="display:flex;align-items:center;gap:10px">
            <button type="button" id="backToInboxBtn" class="btn btn-outline">← Inbox</button>
            <img class="avatar-img" src="${escapeHtml(info.avatarUrl)}" alt="${escapeHtml(activeThread.name)}" />
            <div>
              <strong>${escapeHtml(activeThread.name)}</strong>
              <div class="muted">${activeThread.online ? "🟢 Active now" : "Offline"} · ${escapeHtml(activeThread.role)}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card" id="messengerThreadBody" style="max-height:52vh;overflow-y:auto">
        ${messagesHtml}
      </div>

      <div class="card" style="padding:10px">
        <div class="chips" style="margin-bottom:8px">
          <button type="button" class="chip" data-quick-msg="ပစ္စည်းလက်ကျန် ရှိပါသလား။">ပစ္စည်းလက်ကျန်?</button>
          <button type="button" class="chip" data-quick-msg="Escrow နဲ့ ဝယ်လို့ရလား။">Escrow ဝယ်မည်</button>
          <button type="button" class="chip" data-quick-msg="Delivery Waybill အခြေအနေ ပြောပြပါ။">Waybill စစ်မည်</button>
        </div>
        <div style="display:flex;gap:8px">
          <input id="chatInput" class="input" style="margin-bottom:0" placeholder="Aa · Message ရိုက်ပါ..." autocomplete="off" />
          <button type="button" id="sendChatBtn" class="btn btn-accent">Send</button>
        </div>
      </div>
    `;
  }

  const quickPeers = [...new Set(state.posts.map((p) => p.seller).filter(Boolean))].slice(0, 5);

  return `
    <div class="card">
      <div class="card-row" style="margin-bottom:8px">
        <h3 style="margin:0">💬 Chats</h3>
        <span class="muted">${state.messengerThreads.length} Threads</span>
      </div>
      <input id="chatSearchInput" class="input" style="margin-bottom:0" placeholder="Messenger ထဲတွင် ရှာရန်..." value="${escapeHtml(state.chatSearch || "")}" />
      ${
        quickPeers.length
          ? `
            <div class="chips" style="margin-top:10px;margin-bottom:0">
              ${quickPeers.map((peer) => `<button type="button" class="chip" data-open-thread-peer="${escapeHtml(peer)}">💬 ${escapeHtml(peer)}</button>`).join("")}
            </div>
          `
          : ""
      }
    </div>

    ${
      threads.length
        ? threads
            .map((t) => {
              const info = getSellerInfo(t.name);
              const lastMsg = t.messages[t.messages.length - 1];
              return `
                <article class="card card-row" data-open-thread="${escapeHtml(t.id)}" style="cursor:pointer">
                  <div style="position:relative">
                    <img class="avatar-img lg" src="${escapeHtml(info.avatarUrl)}" alt="${escapeHtml(t.name)}" />
                    ${t.online ? `<span style="position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;background:#16a34a;border:2px solid #fff"></span>` : ""}
                  </div>
                  <div style="flex:1;min-width:0">
                    <div class="card-row">
                      <strong>${escapeHtml(t.name)}</strong>
                      <span class="muted" style="font-size:11px">${escapeHtml(lastMsg?.time || "")}</span>
                    </div>
                    <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">
                      ${lastMsg ? `${lastMsg.me ? "You: " : ""}${escapeHtml(lastMsg.text)}` : escapeHtml(t.role)}
                    </div>
                  </div>
                  ${t.unread > 0 ? `<span class="status-badge done">${t.unread}</span>` : ""}
                </article>
              `;
            })
            .join("")
        : `<div class="card muted">Chat မတွေ့ပါ။</div>`
    }
  `;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);
  const savedPosts = state.posts.filter((p) => state.savedIds.includes(p.id));
  const myInfo = getSellerInfo(me);
  const savedAddr = getNormalizedAddress();
  const hasSavedAddr = Boolean(savedAddr.recipientName && savedAddr.phone && savedAddr.streetAddress);

  return `
    <div class="card">
      <div class="fb-author-wrap" style="cursor:default">
        <img class="avatar-img lg" src="${escapeHtml(myInfo.avatarUrl)}" alt="Profile" />
        <div>
          <strong>${escapeHtml(me)}</strong>
          <div class="muted">${escapeHtml(session.contact || "Guest mode")}</div>
          <div class="price">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div>
          <div class="muted">BMK Collected 0.1% Fees: ${formatMMK(state.bmkPlatformFeeMMK)}</div>
        </div>
      </div>
      <div class="muted" style="margin-top:10px">
        📍 Delivery Address: <strong>${escapeHtml(hasSavedAddr ? formatAddressLine(savedAddr) : "မထည့်ရသေးပါ")}</strong>
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="editAccountAddressBtn" class="btn btn-outline">Edit Address</button>
        <button type="button" class="btn btn-outline" data-open-modal="wallet">Wallet</button>
        <button type="button" class="btn btn-outline" data-open-modal="settings">Settings</button>
        <button type="button" id="logoutBtn" class="btn btn-primary">Log out</button>
      </div>
    </div>

    <div class="card">
      <strong>Sold Items (${mySold.length})</strong>
      ${
        mySold
          .map(
            (s) => `
          <div class="sold-archive-row">
            <div>
              <strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong>
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `
          )
          .join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
      }
    </div>

    <div class="card">
      <strong>Active Posts (${myPosts.length})</strong>
      ${myPosts.map((p) => `<div class="muted" style="margin-top:8px">${escapeHtml(p.mediaEmoji || "📦")} ${escapeHtml(p.captionMy)} · <span class="price">${formatMMK(p.price)}</span></div>`).join("") || `<div class="muted" style="margin-top:6px">တင်ထားတဲ့ Post မရှိသေးပါ။</div>`}
    </div>

    <div class="card">
      <strong>Saved Posts (${savedPosts.length})</strong>
      ${savedPosts.map((p) => `<div class="muted" style="margin-top:8px">${escapeHtml(p.mediaEmoji || "📦")} ${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>`).join("") || `<div class="muted" style="margin-top:6px">Save နှိပ်ထားတဲ့ Post မရှိသေးပါ။</div>`}
    </div>
  `;
}

function render() {
  applyExpiredStorageFees(false);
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
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
  const threadBody = document.getElementById("messengerThreadBody");
  if (threadBody) threadBody.scrollTop = threadBody.scrollHeight;
}

function checkVideoDuration(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    const timer = setTimeout(() => resolve({ ok: true, duration: 0 }), 5000);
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

function openAddressModal(onSavedCallback) {
  const savedAddr = getNormalizedAddress();
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "ပို့ဆောင်ရမည့် လိပ်စာ (Account Saved)";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="လက်ခံသူအမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့ / ပြည်နယ်" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ် / ရပ်ကွက်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လမ်း၊ အိမ်အမှတ် အပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
    <input id="addrNote" class="input" placeholder="Delivery မှတ်ချက် (optional)" value="${escapeHtml(savedAddr.note)}" />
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
      note: document.getElementById("addrNote").value.trim()
    };
    const errEl = document.getElementById("addrErr");
    if (!nextAddr.recipientName || !nextAddr.phone || !nextAddr.streetAddress) {
      errEl.textContent = "လက်ခံသူအမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    state.userAddress = nextAddr;
    saveState();
    modal.classList.add("hidden");
    if (typeof onSavedCallback === "function") {
      onSavedCallback(nextAddr);
    } else {
      render();
    }
  };
}

function openAddressAndWithdrawModal(itemId, forceEdit = false) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  if (item.lockedAction && item.lockedAction !== "withdraw") return;

  const savedAddr = getNormalizedAddress();
  const hasSavedAddr = Boolean(savedAddr.recipientName && savedAddr.phone && savedAddr.streetAddress);
  const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && item.status === "In Warehouse";
  const routeType = within1Hour ? "DIRECT_TO_BUYER" : "BMK_OFFICE_TO_BUYER";

  const commitWithdraw = (addrToUse) => {
    const ord = createAutoDeliveryOrder(item, addrToUse, routeType);
    item.lockedAction = "withdraw";
    item.status =
      routeType === "BMK_OFFICE_TO_BUYER"
        ? "Auto-Dispatched (BMK Office)"
        : "Auto-Dispatched (Direct)";
    item.deliveryAddress = { ...addrToUse };
    item.trackingCode = ord.trackingCode;
    state.warehouse[idx] = item;
    saveState();
    document.getElementById("utilityModal").classList.add("hidden");
    state.tab = "delivery";
    render();
  };

  if (hasSavedAddr && !forceEdit) {
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    document.getElementById("modalTitle").textContent = "ပစ္စည်းထုတ်ယူရန် · လိပ်စာအတည်ပြု";
    document.getElementById("modalBody").innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(item.title)}</strong></div>
        <div class="checkout-row"><span class="muted">Pickup</span><span>${escapeHtml(routeType === "BMK_OFFICE_TO_BUYER" ? BMK_OFFICE_ORIGIN.hub : item.seller)}</span></div>
        <div class="checkout-row"><span class="muted">Dropoff</span><strong>${escapeHtml(formatAddressLine(savedAddr))}</strong></div>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" id="editSavedAddrBtn" class="btn btn-outline" style="flex:1">✏️ Edit Address</button>
        <button type="button" id="confirmAutoDispatchBtn" class="btn btn-accent" style="flex:1">🚚 Auto Delivery အပ်မည်</button>
      </div>
    `;
    modal.classList.remove("hidden");
    document.getElementById("editSavedAddrBtn").onclick = () => openAddressAndWithdrawModal(itemId, true);
    document.getElementById("confirmAutoDispatchBtn").onclick = () => commitWithdraw(savedAddr);
    return;
  }

  openAddressModal((nextAddr) => commitWithdraw(nextAddr));
}

function openCreatePostModal() {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Post အသစ်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <select id="newPostType" class="input">
      <option value="photo">ပုံ (Photo)</option>
      <option value="video">ဗီဒီယို (Video - Max 3 minutes)</option>
    </select>
    <input id="newPostCaption" class="input" placeholder="Caption / ပစ္စည်းအကြောင်းအရာ..." />
    <input id="newPostPrice" type="number" class="input" placeholder="ဈေးနှုန်း (MMK)" value="15000" />
    <input id="newPostCity" class="input" placeholder="မြို့ (ဥပမာ Yangon, Mandalay)" value="Yangon" />
    <input id="newPostUrl" class="input" placeholder="Photo URL သို့မဟုတ် Video Link (.mp4)..." />
    <div id="createPostError" class="error-text hidden"></div>
    <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("submitPostBtn").onclick = async () => {
    const type = document.getElementById("newPostType").value;
    const caption = document.getElementById("newPostCaption").value.trim();
    const price = Number(document.getElementById("newPostPrice").value || 0);
    const city = document.getElementById("newPostCity").value.trim() || "Myanmar";
    const url = document.getElementById("newPostUrl").value.trim();
    const errEl = document.getElementById("createPostError");

    if (!caption || !url) {
      errEl.textContent = "Caption နဲ့ Media Link နှစ်ခုလုံး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    let durationSec = 0;
    if (type === "video") {
      const check = await checkVideoDuration(url);
      if (check.error) {
        errEl.textContent = "Video link ကို စစ်ဆေးမရပါ။ မှန်ကန်သော video URL ထည့်ပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      if (!check.ok) {
        errEl.textContent = "၃ မိနစ် (၁၈၀ စက္ကန့်) ထက် ပိုရှည်သော Video ကို လုံးဝတင်ခွင့်မပြုပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      durationSec = Math.round(check.duration);
    }

    const author = session.name || "Demo Member";
    state.posts.unshift({
      id: `p_${Date.now()}`,
      type,
      seller: author,
      time: "Just now",
      privacy: "Public",
      audience: "public",
      city,
      category: "General",
      captionMy: caption,
      captionEn: caption,
      price,
      durationSec,
      mediaUrl: url,
      mediaEmoji: type === "video" ? "🎥" : "🖼️",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });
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
      <div class="checkout-row"><span class="muted">၁ နာရီကျော် ထိန်းသိမ်းခ (0.1%)</span><span>${formatMMK(storageFeePreview)}</span></div>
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
    const savedAddr = getNormalizedAddress();

    state.availableMMK -= post.price;
    state.escrowMMK += post.price;
    post.sold = true;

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
      pickupLabel: `${post.seller} Pickup (${post.city || "Myanmar"})`,
      dropoffLabel: formatAddressLine(savedAddr),
      deliveryAddress: { ...savedAddr },
      deliveryRoute: "BMK Office",
      courier: "",
      trackingCode: "",
      handoverProofUrl: "",
      status: "Escrow Held",
      handoverAt: null,
      deliveredAt: null,
      autoReleaseAt: null,
      complaintReason: "",
      officialNote: "၁ နာရီအတွင်း ထုတ်ယူမည်မနှိပ်ပါက Delivery က BMK ရုံးသို့ ပို့ရမည်။",
      createdAt: purchasedAt
    });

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

    pushNotification(
      `⏰ "${titleText}" ကို ဝယ်ပြီးပါပြီ။ ၁ နာရီအတွင်း Warehouse မှာ ထုတ်ယူမည်မနှိပ်ပါက BMK ရုံးသို့ ပို့ပြီး ထိန်းသိမ်းခ 0.1% (${formatMMK(storageFeePreview)}) ဖြတ်တောက်ပါမည်။`
    );

    if (activePostThreadId === post.id) activePostThreadId = null;
    saveState();
    modal.classList.add("hidden");
    render();
    alert("ငွေရှင်းပြီးပါပြီ။ ၁ နာရီအတွင်း Warehouse မှာ ထုတ်ယူမည်နှိပ်မှ ဝယ်သူဆီ တိုက်ရိုက်ပို့မည်ဖြစ်သည်။");
  };
}

function openSellerHandoverModal(orderId) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Delivery သို့ ပစ္စည်းအပ်နှံကြောင်း အတည်ပြုရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(ord.title)}</strong></div>
      <div class="checkout-row"><span class="muted">ပို့ဆောင်မည့်နေရာ</span><strong>${escapeHtml(ord.dropoffLabel || ord.deliveryRoute || "BMK Office")}</strong></div>
    </div>
    <select id="handoverCourier" class="input">
      <option value="Exp Delivery">Exp Delivery</option>
      <option value="KEX Express">KEX Express</option>
      <option value="Flash Express">Flash Express</option>
      <option value="Royal Express">Royal Express</option>
    </select>
    <input id="handoverTracking" class="input" placeholder="Tracking / Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး)" />
    <input id="handoverProof" class="input" placeholder="ပြေစာဓာတ်ပုံ Link / Proof URL" />
    <div id="handoverErr" class="error-text hidden"></div>
    <button type="button" id="submitHandoverBtn" class="btn btn-accent" style="width:100%">အပ်နှံပြီးကြောင်း တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("submitHandoverBtn").onclick = () => {
    const courier = document.getElementById("handoverCourier").value;
    const tracking = document.getElementById("handoverTracking").value.trim();
    const proof = document.getElementById("handoverProof").value.trim();
    const errEl = document.getElementById("handoverErr");

    if (!tracking || tracking.length < 6 || !proof) {
      errEl.textContent = "Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး) နှင့် ပြေစာဓာတ်ပုံ Proof နှစ်ခုလုံး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    ord.courier = courier;
    ord.trackingCode = tracking;
    ord.handoverProofUrl = proof;
    ord.handoverAt = new Date().toISOString();
    ord.status = "Pending Courier Verification";
    ord.officialNote = `ရောင်းသူက ${courier} (${tracking}) သို့ အပ်ပြီးပါပြီ (${ord.deliveryRoute || "BMK Office"})။`;
    saveState();
    modal.classList.add("hidden");
    render();
  };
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
      <div class="checkout-row"><span class="muted">ရောင်းသူ ဝန်ဆောင်ခ</span><span>0.1%</span></div>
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
    if (!customCaption) {
      errEl.textContent = "Caption ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    if (!price || price <= 0) {
      errEl.textContent = "မှန်ကန်သော ရောင်းဈေး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    state.warehouse[idx] = { ...item, lockedAction: "resell", status: "Listed Resell" };
    state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);

    state.posts.unshift({
      id: `p_sale_${Date.now()}`,
      type: "photo",
      seller: me,
      time: "Just now",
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
    <input id="auctionStartInput" type="number" class="input" value="${minPrice}" />
    <div id="auctionErr" class="error-text hidden"></div>
    <button type="button" id="confirmAuctionBtn" class="btn btn-primary" style="width:100%">လေလံစာမျက်နှာသို့ တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmAuctionBtn").onclick = () => {
    const startPrice = Number(document.getElementById("auctionStartInput").value || 0);
    const errEl = document.getElementById("auctionErr");
    if (startPrice < minPrice || startPrice > maxPrice) {
      errEl.textContent = `လေလံဈေးသည် ${formatMMK(minPrice)} နှင့် ${formatMMK(maxPrice)} ကြားသာ ဖြစ်ရမည်။`;
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    state.warehouse[idx] = { ...item, lockedAction: "auction", status: "In Auction" };
    state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);

    state.auctionLots.unshift(
      normalizeLot(
        {
          id: `lot_${Date.now()}`,
          mode: "single",
          title: item.title,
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
    <input id="boxAuctionPriceInput" type="number" class="input" style="margin-top:8px" value="${minPrice}" />
    <div id="boxAuctionErr" class="error-text hidden"></div>
    <button type="button" id="confirmBoxAuctionBtn" class="btn btn-primary" style="width:100%">Box လေလံတင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmBoxAuctionBtn").onclick = () => {
    const startPrice = Number(document.getElementById("boxAuctionPriceInput").value || 0);
    const errEl = document.getElementById("boxAuctionErr");
    if (startPrice < minPrice || startPrice > maxPrice) {
      errEl.textContent = `Box လေလံဈေးသည် ${formatMMK(minPrice)} နှင့် ${formatMMK(maxPrice)} ကြားသာ ဖြစ်ရမည်။`;
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    const idSet = new Set(selectedItems.map((x) => x.id));
    state.warehouse = state.warehouse.map((raw, i) => {
      const norm = normalizeWarehouseItem(raw, i);
      return idSet.has(norm.id) ? { ...norm, lockedAction: "box", status: "In Box Auction" } : norm;
    });
    state.boxDraftIds = [];

    state.auctionLots.unshift(
      normalizeLot(
        {
          id: `box_${Date.now()}`,
          mode: "box",
          title: `Mystery Box (${selectedItems.length} Items)`,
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
      ${["", "Personal", "Resell", "Gift"].map((f) => `<button type="button" class="chip" data-pick-folder="${f}">${f || "Auto Category"}</button>`).join("")}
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
    const folder = document.getElementById("customFolderInput").value.trim();
    state.warehouse[idx] = { ...current, folder };
    if (folder) state.warehouseFolder = folder;
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function toggleCommentReaction(comment, key) {
  comment.reactions = comment.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  const prev = state.commentReactions[comment.id];
  if (prev && comment.reactions[prev] > 0) comment.reactions[prev] -= 1;
  if (prev === key) delete state.commentReactions[comment.id];
  else {
    comment.reactions[key] = (comment.reactions[key] || 0) + 1;
    state.commentReactions[comment.id] = key;
  }
  saveState();
}

function toggleReplyReaction(reply, key) {
  reply.reactions = reply.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  const prev = state.replyReactions[reply.id];
  if (prev && reply.reactions[prev] > 0) reply.reactions[prev] -= 1;
  if (prev === key) delete state.replyReactions[reply.id];
  else {
    reply.reactions[key] = (reply.reactions[key] || 0) + 1;
    state.replyReactions[reply.id] = key;
  }
  saveState();
}

function sendMessageToActiveThread(rawText) {
  const text = (rawText || "").trim();
  if (!text) return;
  const thread = state.messengerThreads.find((t) => t.id === state.activeChatThreadId);
  if (!thread) return;
  const nowLabel = formatTimeShort(new Date().toISOString());
  thread.messages.push({
    id: `m_${Date.now()}`,
    sender: session.name || "Me",
    text,
    time: nowLabel,
    me: true
  });
  thread.unread = 0;
  state.chats.push({ sender: "Me", text, me: true });
  saveState();
  render();
}

function bindScreenEvents() {
  document.querySelectorAll("#editAccountAddressBtn").forEach((btn) => {
    btn.addEventListener("click", () => openAddressModal());
  });

  document.querySelectorAll("[data-wh-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.warehouseFilter = btn.dataset.whTab;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-wh-folder]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.warehouseFolder = btn.dataset.whFolder;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-wh-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.warehouseCategory = btn.dataset.whCat;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-wh-folder-edit]").forEach((btn) => {
    btn.addEventListener("click", () => openMoveFolderModal(btn.dataset.whFolderEdit));
  });

  document.querySelectorAll("[data-wh-withdraw]").forEach((btn) => {
    btn.addEventListener("click", () => openAddressAndWithdrawModal(btn.dataset.whWithdraw, false));
  });

  document.querySelectorAll("[data-wh-resell]").forEach((btn) => {
    btn.addEventListener("click", () => openResellModal(btn.dataset.whResell));
  });

  document.querySelectorAll("[data-wh-auction]").forEach((btn) => {
    btn.addEventListener("click", () => openSingleAuctionModal(btn.dataset.whAuction));
  });

  document.querySelectorAll("[data-wh-box-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.whBoxAdd;
      const idx = state.warehouse.findIndex((x) => x.id === id);
      if (idx < 0) return;
      const item = normalizeWarehouseItem(state.warehouse[idx], idx);
      if (item.lockedAction && item.lockedAction !== "box") return;

      const draftIdx = state.boxDraftIds.indexOf(id);
      if (draftIdx >= 0) {
        state.boxDraftIds.splice(draftIdx, 1);
        state.warehouse[idx] = { ...item, lockedAction: null };
      } else {
        state.boxDraftIds.push(id);
        state.warehouse[idx] = { ...item, lockedAction: "box" };
      }
      saveState();
      render();
    });
  });

  const openBoxBtn = document.getElementById("openBoxAuctionBtn");
  if (openBoxBtn) openBoxBtn.addEventListener("click", openBoxAuctionModal);

  const clearBoxBtn = document.getElementById("clearBoxDraftBtn");
  if (clearBoxBtn) {
    clearBoxBtn.addEventListener("click", () => {
      const ids = new Set(state.boxDraftIds);
      state.warehouse = state.warehouse.map((raw, i) => {
        const norm = normalizeWarehouseItem(raw, i);
        return ids.has(norm.id) && norm.lockedAction === "box"
          ? { ...norm, lockedAction: null }
          : norm;
      });
      state.boxDraftIds = [];
      saveState();
      render();
    });
  }

  document.querySelectorAll("[data-seller-handover]").forEach((btn) => {
    btn.addEventListener("click", () => openSellerHandoverModal(btn.dataset.sellerHandover));
  });

  document.querySelectorAll("[data-bmk-confirm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.bmkConfirm);
      if (!ord || ord.status !== "Pending Courier Verification") return;
      if (releaseEscrowToSeller(ord, "BMK က အတည်ပြုလိုက်သဖြင့် ရောင်းသူထံ ငွေရောက်ရှိပြီးပါပြီ။")) {
        saveState();
        render();
      }
    });
  });

  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowConfirm);
      if (releaseEscrowToSeller(ord, "ဝယ်သူလက်ခံအတည်ပြုသဖြင့် ရောင်းသူထံ ငွေလွှဲပြီးပါပြီ။")) {
        saveState();
        render();
        alert("လက်ခံကြောင်း အတည်ပြုပြီးပါပြီ။ Escrow ငွေကို ရောင်းသူထံ လွှဲပေးလိုက်ပါပြီ။");
      }
    });
  });

  document.querySelectorAll("[data-escrow-complain]").forEach((btn) => {
    btn.addEventListener("click", () => openComplaintModal(btn.dataset.escrowComplain));
  });

  document.querySelectorAll("[data-official-refund]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRefund);
      if (!ord || ord.status !== "Dispute Review") return;
      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;
      ord.status = "Refunded";
      ord.officialNote = "Official ရုံးစစ်ဆေးချက်အရ ဝယ်သူထံ ငွေပြန်အမ်းပြီးပါပြီ။";
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-official-release]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRelease);
      if (!ord || ord.status !== "Dispute Review") return;
      if (releaseEscrowToSeller(ord, "Official ရုံးစစ်ဆေးချက်အရ ရောင်းသူထံ ငွေလွှဲပြီးပါပြီ။")) {
        saveState();
        render();
      }
    });
  });

  document.querySelectorAll("[data-bid-lot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lotId = btn.dataset.bidLot;
      const lot = state.auctionLots.find((x) => x.id === lotId);
      const input = document.querySelector(`.bid-lot-input[data-lot-id="${lotId}"]`);
      const amount = Number(input && input.value);
      if (placeBidOnLot(lot, amount, false)) {
        render();
      }
    });
  });

  document.querySelectorAll("[data-settle-lot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lot = state.auctionLots.find((x) => x.id === btn.dataset.settleLot);
      if (settleAuctionLot(lot, false)) {
        saveState();
        render();
      }
    });
  });

  const settleFeaturedBtn = document.getElementById("settleFeaturedBtn");
  if (settleFeaturedBtn) {
    settleFeaturedBtn.addEventListener("click", () => {
      if (settleAuctionLot(state.auction, true)) {
        saveState();
        render();
      }
    });
  }

  const openCreateBtn = document.getElementById("openCreatePostBtn");
  if (openCreateBtn) openCreateBtn.addEventListener("click", openCreatePostModal);

  const backSellerBtn = document.getElementById("backToFeedFromAccountBtn");
  if (backSellerBtn) {
    backSellerBtn.addEventListener("click", () => {
      activeSellerAccount = null;
      render();
    });
  }

  const followBtn = document.getElementById("followSellerBtn");
  if (followBtn && activeSellerAccount) {
    followBtn.addEventListener("click", () => {
      const idx = state.followedSellers.indexOf(activeSellerAccount);
      if (idx >= 0) state.followedSellers.splice(idx, 1);
      else state.followedSellers.push(activeSellerAccount);
      saveState();
      render();
    });
  }

  document.querySelectorAll("[data-message-seller]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const thread = ensureThreadForPeer(btn.dataset.messageSeller, "Seller");
      state.activeChatThreadId = thread.id;
      thread.unread = 0;
      activeSellerAccount = null;
      state.tab = "chat";
      saveState();
      render();
    });
  });

  const backBtn = document.getElementById("backToFeedBtn");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      activePostThreadId = null;
      activeReplyCommentId = null;
      render();
    });
  }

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

  document.querySelectorAll("[data-open-seller]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSellerAccount = btn.dataset.openSeller;
      activePostThreadId = null;
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });

  document.querySelectorAll("[data-copy-video-link]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const link = btn.dataset.copyVideoLink;
      try {
        await navigator.clipboard.writeText(link);
      } catch {}
      alert(`Video link copy လုပ်ပြီးပါပြီ:\n${link}`);
    });
  });

  document.querySelectorAll("[data-photo-url]").forEach((img) => {
    img.addEventListener("click", () => openPhotoLightbox(img.dataset.photoUrl, img.dataset.photoName));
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
      post.reactions = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prevKey = state.userReactions[pid];
      if (prevKey && post.reactions[prevKey] > 0) post.reactions[prevKey] -= 1;
      if (prevKey === key) delete state.userReactions[pid];
      else {
        post.reactions[key] = (post.reactions[key] || 0) + 1;
        state.userReactions[pid] = key;
      }
      openReactionPostId = null;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-comment-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.dataset.commentPost;
      activePostThreadId = activePostThreadId === pid ? null : pid;
      activeSellerAccount = null;
      activeReplyCommentId = null;
      render();
    });
  });

  const addCommentBtn = document.getElementById("addCommentBtn");
  if (addCommentBtn && activePostThreadId) {
    addCommentBtn.addEventListener("click", () => {
      const post = state.posts.find((p) => p.id === activePostThreadId);
      const input = document.getElementById("commentInput");
      const text = input && input.value.trim();
      if (!post || !text) return;
      post.comments = post.comments || [];
      post.comments.push({
        id: `c_${Date.now()}`,
        author: session.name || "Me",
        time: "Just now",
        text,
        reactions: { like: 0, love: 0, haha: 0, angry: 0 },
        replies: []
      });
      saveState();
      render();
    });
  }

  document.querySelectorAll("[data-comment-react]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = state.posts.find((p) => p.id === activePostThreadId);
      if (!post) return;
      const [cid, key] = btn.dataset.commentReact.split(":");
      const comment = (post.comments || []).find((x) => x.id === cid);
      if (!comment) return;
      toggleCommentReaction(comment, key);
      render();
    });
  });

  document.querySelectorAll("[data-reply-react]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = state.posts.find((p) => p.id === activePostThreadId);
      if (!post) return;
      const [cid, rid, key] = btn.dataset.replyReact.split(":");
      const comment = (post.comments || []).find((x) => x.id === cid);
      const reply = comment && (comment.replies || []).find((x) => x.id === rid);
      if (!reply) return;
      toggleReplyReaction(reply, key);
      render();
    });
  });

  document.querySelectorAll("[data-toggle-reply]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cid = btn.dataset.toggleReply;
      activeReplyCommentId = activeReplyCommentId === cid ? null : cid;
      render();
    });
  });

  document.querySelectorAll("[data-send-reply]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = state.posts.find((p) => p.id === activePostThreadId);
      if (!post) return;
      const cid = btn.dataset.sendReply;
      const input = document.getElementById(`replyInput-${cid}`);
      const text = input && input.value.trim();
      if (!text) return;
      const comment = (post.comments || []).find((x) => x.id === cid);
      if (!comment) return;
      comment.replies = comment.replies || [];
      comment.replies.push({
        id: `r_${Date.now()}`,
        author: session.name || "Me",
        time: "Just now",
        text,
        reactions: { like: 0, love: 0, haha: 0, angry: 0 }
      });
      activeReplyCommentId = null;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const post = state.posts.find((p) => p.id === btn.dataset.sharePost);
      if (!post) return;
      post.shares = (post.shares || 0) + 1;
      saveState();
      try {
        await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#post-${post.id}`);
      } catch {}
      render();
      alert("Share link copy လုပ်ပြီးပါပြီ!");
    });
  });

  document.querySelectorAll("[data-save-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.dataset.savePost;
      const idx = state.savedIds.indexOf(pid);
      if (idx >= 0) state.savedIds.splice(idx, 1);
      else state.savedIds.unshift(pid);
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.addEventListener("click", () => openBuyConfirmModal(btn.dataset.buyPost));
  });

  const bidBtn = document.getElementById("bidBtn");
  if (bidBtn) {
    bidBtn.addEventListener("click", () => {
      const amount = Number(document.getElementById("bidInput").value);
      if (placeBidOnLot(state.auction, amount, true)) {
        render();
      }
    });
  }

  const chatSearchInput = document.getElementById("chatSearchInput");
  if (chatSearchInput) {
    chatSearchInput.addEventListener("input", (e) => {
      state.chatSearch = e.target.value;
      saveState();
      render();
      const restored = document.getElementById("chatSearchInput");
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });
  }

  document.querySelectorAll("[data-open-thread]").forEach((el) => {
    el.addEventListener("click", () => {
      const thread = state.messengerThreads.find((t) => t.id === el.dataset.openThread);
      if (!thread) return;
      thread.unread = 0;
      state.activeChatThreadId = thread.id;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-open-thread-peer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const thread = ensureThreadForPeer(btn.dataset.openThreadPeer, "Seller");
      thread.unread = 0;
      state.activeChatThreadId = thread.id;
      saveState();
      render();
    });
  });

  const backToInboxBtn = document.getElementById("backToInboxBtn");
  if (backToInboxBtn) {
    backToInboxBtn.addEventListener("click", () => {
      state.activeChatThreadId = "";
      saveState();
      render();
    });
  }

  document.querySelectorAll("[data-quick-msg]").forEach((btn) => {
    btn.addEventListener("click", () => sendMessageToActiveThread(btn.dataset.quickMsg));
  });

  const sendChatBtn = document.getElementById("sendChatBtn");
  const chatInput = document.getElementById("chatInput");
  if (sendChatBtn && chatInput) {
    sendChatBtn.addEventListener("click", () => sendMessageToActiveThread(chatInput.value));
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        sendMessageToActiveThread(chatInput.value);
      }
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
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");

  if (type === "wallet") {
    title.textContent = "Demo Wallet (MMK)";
    body.innerHTML = `
      <p class="muted">Demo wallet — virtual balance only.</p>
      <div class="wallet-banner" style="margin-bottom:12px">
        <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
        <div class="stat-box"><span class="muted">Escrow</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
        <div class="stat-box"><span class="muted">Seller Wallet</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
      </div>
      <div class="muted" style="margin-bottom:12px">BMK 0.1% Fee Collected: <strong>${formatMMK(state.bmkPlatformFeeMMK)}</strong></div>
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
    (state.notifications || []).forEach((n) => (n.unread = false));
    saveState();
    applyShellPrefs();
    body.innerHTML =
      (state.notifications || [])
        .map((n) => `<div class="chat-bubble">${escapeHtml(n.text)}</div>`)
        .join("") || `<div class="muted">Notification မရှိပါ။</div>`;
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

setInterval(() => {
  applyExpiredStorageFees(true);
  processAutoReleases(true);
  processExpiredAuctions(true);
  document.querySelectorAll("[data-countdown-id]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.countdownId);
    if (ord && ord.autoReleaseAt) {
      el.textContent = formatCountdown(ord.autoReleaseAt);
    }
  });
  document.querySelectorAll("[data-auction-timer-lot]").forEach((el) => {
    const lot = state.auctionLots.find((x) => x.id === el.dataset.auctionTimerLot);
    if (lot && lot.status === "Open" && lot.endsAt) {
      el.textContent = formatCountdown(lot.endsAt);
    }
  });
  document.querySelectorAll("[data-auction-timer-featured]").forEach((el) => {
    if (state.auction && state.auction.status === "Open" && state.auction.endsAt) {
      el.textContent = formatCountdown(state.auction.endsAt);
    }
  });
}, 1000);

window.addEventListener(
  "scroll",
  () => {
    if (state.tab !== "home" || activePostThreadId || activeSellerAccount) return;
    const currentY = window.scrollY;
    const delta = currentY - lastScrollY;
    const sticky = document.getElementById("searchSticky");
    if (currentY <= 24) searchBarVisible = true;
    else if (delta > 12) searchBarVisible = false;
    else if (delta < -8) searchBarVisible = true;
    if (sticky) sticky.classList.toggle("search-hidden", !searchBarVisible);
    lastScrollY = currentY;
  },
  { passive: true }
);

document.addEventListener("click", () => {
  if (openReactionPostId) {
    openReactionPostId = null;
    render();
  }
});

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.tab = btn.dataset.tab;
    activePostThreadId = null;
    activeSellerAccount = null;
    openReactionPostId = null;
    searchBarVisible = true;
    saveState();
    render();
  });
});

document.querySelectorAll("[data-open-modal]").forEach((btn) => {
  btn.addEventListener("click", () => openUtilityModal(btn.dataset.openModal));
});

document.getElementById("closeModalBtn").addEventListener("click", () => {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  modal.classList.add("hidden");
});

render();
