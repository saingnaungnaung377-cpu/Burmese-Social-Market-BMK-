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
const WITHDRAW_WINDOW_MS = 60 * 60 * 1000; // 1 hour window
const FEE_RATE = 0.001; // 0.1%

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
          item: "Demo Auction Item",
          seller: "BMK Official",
          highestBid: 10000,
          bids: []
        },
        chats: [],
        notifications: []
      };

const defaultState = {
  lang: "my",
  dark: false,
  tab: "home",
  filterType: "all",
  warehouseFilter: "auto",
  warehouseFolder: "All",
  warehouseCategory: "All",
  auctionFilter: "active", // active | ended
  search: "",
  availableMMK: 500000,
  reservedMMK: 0,
  escrowMMK: 0,
  sellerWalletMMK: 0,
  bmkPlatformFeeMMK: 0,
  bankPin: "123456",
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
  auction: cloneData(baseData.auction || {}),
  chats: cloneData(baseData.chats || []),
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
    storageFeeMMK: Number(item.storageFeeMMK || 0)
  };
}

function normalizeAuctionLot(lot, index) {
  const createdAt = lot.createdAt || new Date().toISOString();
  const endsAt =
    lot.endsAt ||
    new Date(new Date(createdAt).getTime() + 60 * 60 * 1000).toISOString();
  return {
    id: lot.id || `lot_${Date.now()}_${index}`,
    mode: lot.mode || "single",
    title: lot.title || "Auction Lot",
    seller: lot.seller || "BMK Seller",
    itemsCount: Number(lot.itemsCount || (lot.secretItems ? lot.secretItems.length : 1)),
    secretItems: Array.isArray(lot.secretItems) ? lot.secretItems : [],
    basePrice: Number(lot.basePrice || lot.startPrice || 0),
    startPrice: Number(lot.startPrice || 0),
    highestBid: Number(lot.highestBid || lot.startPrice || 0),
    highestBidder: lot.highestBidder || null,
    minStep: Number(lot.minStep || 1000),
    bids: Array.isArray(lot.bids) ? lot.bids : [],
    status: lot.status || "active", // active | settled | unsold
    winner: lot.winner || null,
    endsAt,
    createdAt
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
    merged.warehouse = (merged.warehouse || []).map(normalizeWarehouseItem);
    merged.auctionLots = (merged.auctionLots || []).map(normalizeAuctionLot);
    merged.boxDraftIds = Array.isArray(merged.boxDraftIds) ? merged.boxDraftIds : [];
    merged.soldArchive = Array.isArray(merged.soldArchive) ? merged.soldArchive : [];
    merged.escrowOrders = Array.isArray(merged.escrowOrders) ? merged.escrowOrders : [];
    merged.notifications = Array.isArray(merged.notifications) ? merged.notifications : [];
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

/* Auction Auto-Settlement */
function settleAuctionLot(lot) {
  if (!lot || lot.status !== "active") return false;
  const nowIso = new Date().toISOString();
  const withdrawDeadline = new Date(Date.now() + WITHDRAW_WINDOW_MS).toISOString();
  const me = session.name || "Demo Member";

  if (!lot.highestBidder || !lot.bids.length) {
    lot.status = "unsold";
    lot.winner = null;
    pushNotification(`🔨 လေလံပိတ်ပါပြီ: "${lot.title}" အတွက် လေလံဆွဲသူမရှိပါ။`);
    return true;
  }

  const winAmount = lot.highestBid;
  const winner = lot.highestBidder;
  lot.status = "settled";
  lot.winner = winner;

  // Move winner's reserved funds to Escrow
  if (winner === me) {
    state.reservedMMK = Math.max(0, state.reservedMMK - winAmount);
    state.escrowMMK += winAmount;
  }

  const orderId = `esc_auc_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  // Create Delivery Service order
  state.escrowOrders.unshift({
    id: orderId,
    postId: lot.id,
    buyer: winner,
    seller: lot.seller,
    title: lot.title,
    price: winAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨",
    category: lot.mode === "box" ? "Mystery Box" : "Auction",
    deliveryRoute: "BMK Office",
    courier: "",
    trackingCode: "",
    handoverProofUrl: "",
    status: "Escrow Held",
    handoverAt: null,
    deliveredAt: null,
    autoReleaseAt: null,
    complaintReason: "",
    officialNote: "လေလံအနိုင်ရပစ္စည်း — ၁ နာရီအတွင်း ထုတ်ယူမည်မနှိပ်ပါက BMK ရုံးသို့ ပို့ရမည်။",
    createdAt: nowIso
  });

  // Archive as Sold
  state.soldArchive.unshift({
    id: `sold_auc_${Date.now()}`,
    postId: lot.id,
    seller: lot.seller,
    buyer: winner,
    title: lot.title,
    price: winAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨",
    category: lot.mode === "box" ? "Mystery Box" : "Auction",
    soldAt: nowIso
  });

  // Deliver secret items (if Box) or single item to winner's Warehouse
  const itemsToMove =
    lot.secretItems && lot.secretItems.length
      ? lot.secretItems
      : [{ title: lot.title, emoji: "🔨", category: "Auction", mediaUrl: "" }];

  itemsToMove.forEach((it, idx) => {
    state.warehouse.unshift(
      normalizeWarehouseItem(
        {
          orderId,
          title: it.title || lot.title,
          price: Math.round(winAmount / itemsToMove.length),
          emoji: it.emoji || (lot.mode === "box" ? "📦" : "🔨"),
          mediaUrl: it.mediaUrl || "",
          seller: lot.seller,
          city: it.city || "Myanmar",
          category: it.category || "Auction",
          folder: "",
          lockedAction: null,
          status: "In Warehouse",
          purchasedAt: nowIso,
          withdrawDeadline
        },
        idx
      )
    );
  });

  pushNotification(
    `🏆 လေလံအနိုင်ရသူ ပေါ်ထွက်ပါပြီ! "${lot.title}" ကို ${winner} က ${formatMMK(winAmount)} ဖြင့် အနိုင်ရပြီး Warehouse သို့ ပို့လိုက်ပါပြီ။`
  );
  return true;
}

function processAuctionEndings(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.auctionLots.forEach((lot) => {
    if (lot.status === "active" && lot.endsAt && now >= new Date(lot.endsAt).getTime()) {
      if (settleAuctionLot(lot)) changed = true;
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

      const ord = state.escrowOrders.find((o) => o.id === item.orderId);
      if (ord && ord.status === "Escrow Held") {
        ord.deliveryRoute = "BMK Office";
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
    chat: state.lang === "my" ? "စကားပြောရန်" : "Chat",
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
          ${(p.comments || []).map((c) => {
            const cr = c.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
            const myCr = state.commentReactions[c.id];
            const repliesHtml = (c.replies || []).map((rItem) => {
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
                    ${Object.entries(REACTIONS).map(([k, m]) => `
                      <button type="button" class="mini-react-btn ${myRr === k ? "active" : ""}" data-reply-react="${c.id}:${rItem.id}:${k}">
                        ${m.icon} ${rr[k] || 0}
                      </button>
                    `).join("")}
                  </div>
                </div>
              `;
            }).join("");

            const replyBoxHtml = activeReplyCommentId === c.id ? `
              <div style="display:flex;gap:6px;margin-top:8px">
                <input id="replyInput-${c.id}" class="input" style="margin-bottom:0" placeholder="Reply ရေးရန်..." />
                <button type="button" class="btn btn-accent" data-send-reply="${c.id}">Reply</button>
              </div>
            ` : "";

            return `
              <div class="comment-item">
                <div class="comment-head">
                  <strong>${escapeHtml(c.author)}</strong>
                  <span class="muted">${escapeHtml(c.time || "now")}</span>
                </div>
                <div class="comment-body">${escapeHtml(c.text)}</div>
                <div class="comment-actions">
                  ${Object.entries(REACTIONS).map(([k, m]) => `
                    <button type="button" class="mini-react-btn ${myCr === k ? "active" : ""}" data-comment-react="${c.id}:${k}">
                      ${m.icon} ${cr[k] || 0}
                    </button>
                  `).join("")}
                  <button type="button" class="mini-react-btn" data-toggle-reply="${c.id}">↩ Reply</button>
                </div>
                <div class="reply-list">${repliesHtml}</div>
                ${replyBoxHtml}
              </div>
            `;
          }).join("") || `<p class="muted">Comment မရှိသေးပါ။</p>`}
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
            ${Object.entries(REACTIONS).map(([key, meta]) => `
              <button type="button" class="reaction-opt" data-react-post="${p.id}" data-react-key="${key}" title="${meta.labelEn}">${meta.icon}</button>
            `).join("")}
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
      <button type="button" id="followSellerBtn" class="btn ${isFollowed ? "btn-outline" : "btn-accent"}">
        ${isFollowed ? "Following ✓" : "+ Follow"}
      </button>
    </div>

    <div class="card">
      <strong>Sold Items (${sellerSold.length})</strong>
      ${
        sellerSold.map((s) => `
          <div class="sold-archive-row">
            <div>
              <strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong>
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `).join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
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
        ဝယ်ပြီး <strong>၁ နာရီအတွင်း</strong> "ပစ္စည်းထုတ်ယူမည်" ကို နှိပ်မှ Delivery က ဝယ်သူထံ တိုက်ရိုက်ပို့မည်။ ကျော်သွားပါက (သို့မဟုတ် တခြားခလုတ်နှိပ်/မနှိပ်ပါက) Delivery က <strong>BMK ရုံးသို့ ပို့မည်</strong>ဖြစ်ပြီး ထိန်းသိမ်းခအဖြစ် ဝယ်သူထံမှ ပစ္စည်းတန်ဖိုး၏ <strong>0.1%</strong> ကို ဖြတ်တောက်ပါမည်။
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
    ? [...groups.entries()].map(([groupName, groupItems]) => `
        <div class="warehouse-group-title">${escapeHtml(groupName)} (${groupItems.length})</div>
        ${groupItems.map((item) => {
          const inBox = state.boxDraftIds.includes(item.id);
          const lock = item.lockedAction || (inBox ? "box" : null);
          const isLockedByOther = (actionName) => lock !== null && lock !== actionName;
          const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && !lock;
          const withdrawLabel =
            item.status === "Stored at BMK Office"
              ? "1. BMK ရုံးမှ ထုတ်ယူမယ်"
              : within1Hour
                ? `1. ထုတ်ယူမယ် (${formatCountdown(item.withdrawDeadline)})`
                : "1. ထုတ်ယူမယ် (BMK ရုံးမှပို့မည်)";

          return `
            <article class="card card-row">
              <div class="thumb">${escapeHtml(item.emoji)}</div>
              <div style="flex:1">
                <strong>${escapeHtml(item.title)}</strong>
                <div class="price">ဝယ်ရင်း: ${formatMMK(item.price)}</div>
                <div class="warehouse-item-meta">
                  <span class="status-badge ${item.status === "Withdrawn" || item.status === "Shipping from BMK Office" ? "done" : item.status === "Stored at BMK Office" ? "courier" : ""}">${escapeHtml(item.status)}</span>
                  <span class="type-pill">${escapeHtml(item.category)}</span>
                  <span class="type-pill">${item.folder ? `📁 ${escapeHtml(item.folder)}` : "Auto Category"}</span>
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
        }).join("")}
      `).join("")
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

  return `
    <div class="card">
      <h3 style="margin:0">🚚 Delivery Services (BMK Partner Hub)</h3>
      <div class="muted" style="margin-top:4px">
        အရောင်းအဝယ်တိုင်းတွင် ရောင်းသူဘက်မှ ဝန်ဆောင်ခ <strong>0.1%</strong> ပေးဆောင်ရမည်။ ဝယ်ပြီး ၁ နာရီအတွင်း ထုတ်ယူမည်မနှိပ်ပါက Delivery က BMK ရုံးသို့ ပို့ရမည်။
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
                ord.status === "Released" || ord.status === "Refunded"
                  ? "done"
                  : ord.status === "Dispute Review"
                    ? "dispute"
                    : ord.status === "Pending Courier Verification" || isPendingAuto
                      ? "courier"
                      : "";

              const feePreview = calcFee01Percent(ord.price);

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
                      isBuyer && (isPendingAuto || ord.status === "Escrow Held" || ord.status === "Dispute Review")
                        ? `<button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}">✓ လက်ခံရရှိကြောင်း အတည်ပြု</button>`
                        : ""
                    }
                    ${
                      isBuyer && (isPendingAuto || ord.status === "Pending Courier Verification")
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
  const me = session.name || "Demo Member";
  const lots = (state.auctionLots || []).map(normalizeAuctionLot);
  const activeLots = lots.filter((l) => l.status === "active");
  const endedLots = lots.filter((l) => l.status !== "active");
  const visibleLots = state.auctionFilter === "ended" ? endedLots : activeLots;

  const lotsHtml = visibleLots
    .map((lot) => {
      const isOwner = lot.seller === me;
      const isActive = lot.status === "active";
      const minNextBid = lot.bids.length ? lot.highestBid + lot.minStep : lot.startPrice;

      const secretListHtml =
        lot.mode === "box"
          ? isOwner || (lot.status === "settled" && lot.winner === me)
            ? `<div class="muted" style="margin-top:6px">🔓 Box Contents: ${(lot.secretItems || []).map((x) => escapeHtml(x.title)).join(", ")}</div>`
            : `<div class="muted" style="margin-top:6px">📦 Mystery Box · ပစ္စည်း ${lot.itemsCount} မျိုး ပါဝင်သည် (ပိတ်မှသာ အနိုင်ရသူ မြင်ရမည်)</div>`
          : "";

      const statusBadgeHtml = isActive
        ? `<span class="status-badge courier">⏱️ <span data-auction-countdown="${escapeHtml(lot.id)}">${formatCountdown(lot.endsAt)}</span></span>`
        : lot.status === "settled"
          ? `<span class="status-badge done">🏆 Winner: ${escapeHtml(lot.winner)}</span>`
          : `<span class="status-badge">ပိတ်ပြီး (ဆွဲသူမရှိ)</span>`;

      const bidControlsHtml = isActive
        ? `
          <div style="margin-top:10px;display:flex;gap:8px">
            <input type="number" class="input bid-lot-input" data-lot-id="${escapeHtml(lot.id)}" style="margin-bottom:0" placeholder="Bid (${minNextBid}+)" min="${minNextBid}" step="${lot.minStep}" value="${minNextBid}" />
            <button type="button" class="btn btn-primary" data-bid-lot="${escapeHtml(lot.id)}">Bid</button>
          </div>
          <div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center">
            <span class="muted">Min Step: +${formatMMK(lot.minStep)}</span>
            <button type="button" class="mini-react-btn" data-end-lot-now="${escapeHtml(lot.id)}">⏩ End Auction Now</button>
          </div>
        `
        : `<div class="muted" style="margin-top:8px">${lot.status === "settled" ? "လေလံအနိုင်ရပစ္စည်းကို Warehouse & Delivery Services သို့ လွှဲပြောင်းပြီးပါပြီ။" : "လေလံပိတ်ပြီးပါပြီ။"}</div>`;

      const historyHtml = lot.bids.length
        ? `
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
            <div class="muted" style="margin-bottom:4px">Bid History (${lot.bids.length})</div>
            ${lot.bids
              .slice()
              .reverse()
              .slice(0, 4)
              .map(
                (b) => `
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:2px">
                    <span>${escapeHtml(b.user)} ${b.user === lot.highestBidder ? "👑" : ""}</span>
                    <strong>${formatMMK(b.amount)}</strong>
                  </div>
                `
              )
              .join("")}
          </div>
        `
        : `<div class="muted" style="margin-top:8px">လေလံဆွဲထားသူ မရှိသေးပါ။</div>`;

      return `
        <article class="card">
          <div class="card-row">
            <div>
              <strong>${lot.mode === "box" ? "📦 Box Auction" : "🔨 Single Auction"} · ${escapeHtml(lot.title)}</strong>
              <div class="muted">Seller: ${escapeHtml(lot.seller)} · Start: ${formatMMK(lot.startPrice)}</div>
              <div class="price">Current: ${formatMMK(lot.highestBid)} ${lot.highestBidder ? `(${escapeHtml(lot.highestBidder)})` : ""}</div>
            </div>
            ${statusBadgeHtml}
          </div>
          ${secretListHtml}
          ${bidControlsHtml}
          ${historyHtml}
        </article>
      `;
    })
    .join("");

  return `
    <div class="card wallet-banner">
      <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Reserved (Bid)</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Escrow</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
    </div>

    <div class="chips">
      <button type="button" class="chip ${state.auctionFilter === "active" ? "active" : ""}" data-auc-filter="active">🔥 Active (${activeLots.length})</button>
      <button type="button" class="chip ${state.auctionFilter === "ended" ? "active" : ""}" data-auc-filter="ended">🏁 Ended (${endedLots.length})</button>
    </div>

    ${lotsHtml || `<div class="card muted">လက်ရှိ ${state.auctionFilter === "ended" ? "ပိတ်ပြီးသား" : "ဖွင့်ထားသော"} လေလံပစ္စည်း မရှိပါ။ Warehouse မှတစ်ဆင့် လေလံတင်နိုင်ပါသည်။</div>`}
  `;
}

function renderChat() {
  return `
    <div class="card">
      ${(state.chats || []).map((m) => `<div class="chat-bubble ${m.me ? "me" : ""}"><strong>${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</div>`).join("")}
      <div style="display:flex;gap:8px;margin-top:10px">
        <input id="chatInput" class="input" style="margin-bottom:0" placeholder="Type a message..." />
        <button type="button" id="sendChatBtn" class="btn btn-accent">Send</button>
      </div>
    </div>
  `;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);
  const savedPosts = state.posts.filter((p) => state.savedIds.includes(p.id));
  const myInfo = getSellerInfo(me);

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
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-outline" data-open-modal="wallet">Wallet</button>
        <button type="button" class="btn btn-outline" data-open-modal="settings">Settings</button>
        <button type="button" id="logoutBtn" class="btn btn-primary">Log out</button>
      </div>
    </div>

    <div class="card">
      <strong>Sold Items (${mySold.length})</strong>
      ${
        mySold.map((s) => `
          <div class="sold-archive-row">
            <div>
              <strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong>
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `).join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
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
  processAuctionEndings(false);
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
  document.getElementById("modalTitle
