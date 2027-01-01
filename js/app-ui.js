function applyShellPrefs() {
  document.body.classList.toggle("dark", state.dark);
  const disputeCount = state.escrowOrders.filter((o) => o.status === "Dispute Review").length;
  const unread = (state.notifications || []).filter((n) => n.unread).length + disputeCount;
  const dot = document.getElementById("notifDot");
  if (dot) { dot.textContent = unread; dot.classList.toggle("hidden", unread === 0); }
  document.querySelectorAll(".nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === state.tab));
  document.querySelectorAll("[data-open-tab]").forEach((btn) => btn.classList.toggle("active", btn.dataset.openTab === state.tab));
}

function getTotalReactions(post) {
  const r = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  return (r.like || 0) + (r.love || 0) + (r.haha || 0) + (r.angry || 0);
}

function renderPostCard(p, options = {}) {
  const { showAuthorLink = true, showOwnerActions = false } = options;
  const me = session?.name || "Demo Member";
  const isOwner = p.seller === me;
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

  const mediaHtml = p.type === "video"
    ? `<video class="fb-media" src="${escapeHtml(mediaSrc)}" controls playsinline preload="metadata"></video>`
    : mediaSrc
      ? `<img class="fb-media clickable-photo" src="${escapeHtml(mediaSrc)}" alt="${escapeHtml(p.category)}" loading="lazy" />`
      : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`;

  const authorInner = `<img class="avatar-img" src="${escapeHtml(resolveMediaUrl(sellerInfo.avatarUrl))}" alt="${escapeHtml(p.seller)}" /><div><strong>${escapeHtml(p.seller)}</strong><div class="muted">${escapeHtml(postTime)} · ${escapeHtml(p.city)} · ${escapeHtml(audienceTag)}</div></div>`;
  const authorHeadHtml = showAuthorLink ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>` : `<div class="fb-author-wrap" style="cursor:default">${authorInner}</div>`;
  const ownerActionsHtml = (showOwnerActions && isOwner) ? `<div style="display:flex;gap:6px"><button type="button" class="mini-react-btn" data-edit-post="${escapeHtml(p.id)}">✏️ Edit</button><button type="button" class="mini-react-btn" data-delete-post="${escapeHtml(p.id)}">🗑️ Delete</button></div>` : "";
  const buyBtnHtml = isOwner ? `<button type="button" class="fb-action-btn" disabled style="opacity:0.45;cursor:not-allowed">🛒 ကိုယ်ပိုင်</button>` : `<button type="button" class="fb-action-btn buy-btn" data-buy-post="${p.id}">🛒 ဝယ်</button>`;

  return `
    <article class="card fb-post" data-post-id="${p.id}">
      <div class="fb-post-head">${authorHeadHtml}<div style="display:flex;align-items:center;gap:6px">${ownerActionsHtml}<span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span></div></div>
      <div class="fb-caption">${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>
      <div class="fb-price-bar"><span class="muted">${escapeHtml(p.category)}</span><span class="price">${formatMMK(p.price)}</span></div>
      <div class="fb-media-wrap">${mediaHtml}</div>
      <div class="fb-stats"><span>👍 ${r.like || 0} · ❤️ ${r.love || 0} · 😂 ${r.haha || 0} · 😡 ${r.angry || 0} (${totalReact})</span><span>${totalComments} comments · ${p.shares || 0} shares</span></div>
      <div class="fb-actions">
        <button type="button" class="fb-action-btn ${myReaction ? "active" : ""}" data-react-post="${p.id}">${activeMeta.icon} ${myReaction ? activeMeta.labelMy : "Like"}</button>
        <button type="button" class="fb-action-btn" data-share-post="${p.id}">↗️ Share</button>
        <button type="button" class="fb-action-btn ${isSaved ? "active" : ""}" data-save-post="${p.id}">🔖 ${isSaved ? "Saved" : "Save"}</button>
        ${buyBtnHtml}
      </div>
    </article>`;
}

function renderHome() {
  if (activeSellerAccount) {
    const sellerPosts = state.posts.filter((p) => p.seller === activeSellerAccount && !p.sold);
    const info = getSellerInfo(activeSellerAccount);
    return `<div class="thread-topbar"><button type="button" id="backToFeedFromAccountBtn" class="btn btn-outline">← Newsfeed</button><span class="muted">${escapeHtml(activeSellerAccount)}</span></div><div class="card"><strong>${escapeHtml(activeSellerAccount)}</strong><div class="muted">${escapeHtml(info.city)} · ${escapeHtml(info.rating)}</div></div>${sellerPosts.map((p) => renderPostCard(p, { showAuthorLink: false })).join("")}`;
  }
  const q = (state.search || "").trim().toLowerCase();
  const filtered = state.posts.filter((p) => !p.sold && (state.filterType === "all" || p.type === state.filterType) && (!q || (p.captionMy || "").toLowerCase().includes(q) || (p.seller || "").toLowerCase().includes(q)));
  const myInfo = getSellerInfo(session.name);
  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}"><input id="searchInput" type="text" class="search-box" placeholder="စိတ်ကြိုက်ရှာရန်..." value="${escapeHtml(state.search)}" /></div>
    <div class="card create-post-trigger"><img class="avatar-img" src="${escapeHtml(resolveMediaUrl(myInfo.avatarUrl))}" alt="Me" /><button type="button" id="openCreatePostBtn" class="create-post-btn">ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) တင်ရန်...</button></div>
    <div class="chips">${["all", "photo", "video"].map((k) => `<button type="button" class="chip ${state.filterType === k ? "active" : ""}" data-ftype="${k}">${k.toUpperCase()}</button>`).join("")}</div>
    ${filtered.map((p) => renderPostCard(p)).join("") || `<div class="card muted">Post မတွေ့ပါ။</div>`}`;
}

function renderWarehouse() {
  const visibleItems = state.warehouse.map(normalizeWarehouseItem).filter((i) => !["Listed Resell", "In Auction", "In Box Auction"].includes(i.status));
  const groups = new Map();
  visibleItems.forEach((item) => {
    const key = item.folder ? `📁 ${item.folder}` : `🏷️ ${item.category || "General"}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return `
    <div class="card"><h3 style="margin:0">📦 Warehouse (${visibleItems.length})</h3><div class="muted">Escrow: ${formatMMK(state.escrowMMK)} · Fees: ${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</div></div>
    ${[...groups.entries()].map(([gName, items]) => `
      <div class="warehouse-group-title">${escapeHtml(gName)} (${items.length})</div>
      ${items.map((item) => {
        const isStock = item.folder === "Stock";
        const isSoldout = item.folder === "Soldout";
        const mediaThumb = item.mediaUrl ? `<img src="${escapeHtml(resolveMediaUrl(item.mediaUrl))}" style="width:52px;height:52px;border-radius:10px;object-fit:cover" />` : `<div class="thumb">${escapeHtml(item.emoji)}</div>`;
        return `
          <article class="card card-row">
            ${mediaThumb}
            <div style="flex:1">
              <strong>${escapeHtml(item.title)}</strong>
              <div class="price">${formatMMK(item.price)}</div>
              <div class="warehouse-item-meta"><span class="status-badge">${escapeHtml(item.status)}</span></div>
              ${isSoldout
                ? `<div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(item.orderId)}">ကိုယ်တိုင်အပ်မည်</button><button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(item.orderId)}">Delivery ကလာယူမည်</button></div>`
                : `<div class="warehouse-action-grid">
                    ${!isStock ? `<button type="button" class="wh-act-btn" data-wh-withdraw="${escapeHtml(item.id)}">1. ထုတ်ယူမယ် (${formatCountdown(item.withdrawDeadline)})</button>` : ""}
                    <button type="button" class="wh-act-btn accent" data-wh-resell="${escapeHtml(item.id)}">ပြန်ရောင်းမည်</button>
                    <button type="button" class="wh-act-btn primary" data-wh-auction="${escapeHtml(item.id)}">လေလံတင်မယ်</button>
                  </div>`
              }
            </div>
          </article>`;
      }).join("")}
    `).join("") || `<div class="card muted">Warehouse ထဲ ပစ္စည်းမရှိပါ။</div>`}`;
}

function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  const orders = state.escrowOrders || [];
  return `
    <div class="card"><h3 style="margin:0">🚚 Delivery Services</h3><div class="muted">Seller 30m Auto-Confirm · Buyer 1h Auto-Release</div></div>
    ${orders.map((ord) => {
      const isSeller = ord.seller === me;
      const isBuyer = ord.buyer === me;
      const isSellerPending = ord.stage === "seller_pending" && ord.status === "Escrow Held";
      const isAwaitingBuyer = ord.stage === "awaiting_buyer" || ord.status === "Delivered Pending Auto-Release";
      const isDone = ["Released", "Refunded", "Returned (24h Timeout)"].includes(ord.status);

      let actionsHtml = "";
      if (isDone) {
        actionsHtml = `<span class="status-badge done">${escapeHtml(ord.status)}</span>`;
      } else if (isSeller && isSellerPending) {
        actionsHtml = `
          <button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(ord.id)}">ကိုယ်တိုင်အပ်မည်</button>
          <button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">Delivery ကလာယူမည်</button>
          <span class="status-badge courier">⏱️ 30m Auto: <span data-seller-auto-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerAutoConfirmAt || new Date(Date.now() + SELLER_AUTO_CONFIRM_MS).toISOString())}</span></span>`;
      } else if (isSeller && ord.status === "Pending Courier Verification") {
        actionsHtml = `
          <button type="button" class="btn btn-primary" data-mark-delivered="${escapeHtml(ord.id)}">အပ်ပြီးကြောင်းတင်ပြရန်</button>
          <span class="status-badge courier">⏱️ 30m Auto: <span data-seller-auto-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerAutoConfirmAt || new Date(Date.now() + SELLER_AUTO_CONFIRM_MS).toISOString())}</span></span>`;
      } else if (isBuyer && isSellerPending && !isSeller) {
        actionsHtml = `<span class="status-badge courier">ရောင်းသူမှ delivery အပ်နေသည်</span>`;
      } else if (isBuyer && isAwaitingBuyer) {
        actionsHtml = `
          <button type="button" class="mini-react-btn active" data-escrow-confirm="${escapeHtml(ord.id)}">✓ လက်ခံရရှိပြီ</button>
          <button type="button" class="mini-react-btn" data-escrow-complain="${escapeHtml(ord.id)}">⚠️ Complain</button>
          <span class="status-badge courier">⏱️ 1h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></span>`;
      } else {
        actionsHtml = `<span class="status-badge courier">ဝယ်သူမှလက်ခံရရှိရန်စောင့်ဆိုင်းနေသည်</span>`;
      }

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
          ${ord.handoverProofUrl ? `<div style="margin-top:8px"><img src="${escapeHtml(resolveMediaUrl(ord.handoverProofUrl))}" style="max-height:140px;border-radius:8px" alt="Receipt" /></div>` : ""}
          <div class="muted" style="margin-top:8px">${escapeHtml(ord.officialNote || "")}</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${actionsHtml}</div>
        </article>`;
    }).join("") || `<div class="card muted">Delivery Order မရှိသေးပါ။</div>`}`;
}

function renderBankPage() {
  const now = Date.now();
  const lastTopup = Number(state.lastDemoTopupAt || 0);
  const canDemoTopup = Math.max(0, lastTopup + DEMO_TOPUP_COOLDOWN_MS - now) === 0;
  const txList = state.bankHistory || [];
  return `
    <div class="card"><h3 style="margin:0">🏦 BMK Bank</h3><div class="price" style="margin-top:6px">Available: ${formatMMK(state.availableMMK)}</div><div class="muted">Escrow: ${formatMMK(state.escrowMMK)} · Seller Wallet: ${formatMMK(state.sellerWalletMMK)}</div></div>
    <div class="card"><button type="button" id="demoTopup50kBtn" class="btn btn-primary" style="width:100%" ${canDemoTopup ? "" : "disabled"}>${canDemoTopup ? "➕ Demo ငွေသွင်းရန် (50,000 MMK)" : `⏳ ${formatCountdown(lastTopup + DEMO_TOPUP_COOLDOWN_MS)}`}</button></div>
    <div class="card">
      <strong>📜 ဘဏ် Transaction History (${txList.length})</strong>
      ${txList.map((tx) => `
        <div class="sold-archive-row" style="margin-top:8px">
          <div><strong>${escapeHtml(tx.note || tx.type)}</strong><div class="muted">${escapeHtml(formatDateTimeLabel(tx.createdAt))}</div></div>
          <strong class="${["in","escrow_release","refund"].includes(tx.type) ? "price" : "muted"}">${["in","escrow_release","refund"].includes(tx.type) ? "+" : "-"}${formatMMK(tx.amount)}</strong>
        </div>
      `).join("") || `<div class="muted" style="margin-top:6px">မှတ်တမ်း မရှိသေးပါ။</div>`}
    </div>`;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const myInfo = getSellerInfo(me);
  return `
    <div class="card">
      <div class="fb-author-wrap" style="cursor:default"><img class="avatar-img lg" src="${escapeHtml(resolveMediaUrl(myInfo.avatarUrl))}" alt="Me" /><div><h3 style="margin:0">${escapeHtml(me)}</h3><div class="muted">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div></div></div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="accountCreatePostBtn" class="btn btn-primary">+ Post တင်ရန်</button><button type="button" id="openSettingsPageBtn" class="btn btn-outline">⚙️ Settings</button></div>
    </div>
    ${myPosts.map((p) => renderPostCard(p, { showAuthorLink: false, showOwnerActions: true })).join("") || `<div class="card muted">Post မရှိသေးပါ။</div>`}`;
}

function renderAuction() {
  const a = state.auction;
  return `<div class="card"><strong>${escapeHtml(a.item)}</strong><div class="price">${formatMMK(a.highestBid)}</div><div style="display:flex;gap:8px;margin-top:8px"><input id="bidInput" type="number" class="input" style="margin-bottom:0" placeholder="Bid MMK" /><button type="button" id="bidBtn" class="btn btn-primary">Bid</button></div></div>`;
}
function renderChat() { return `<div class="card muted">Messenger ready.</div>`; }
function renderNotificationsPage() {
  return `<div class="card"><button type="button" id="markAllReadBtn" class="mini-react-btn">All Read</button></div>${(state.notifications || []).map((n) => `<div class="card">${escapeHtml(n.text)}</div>`).join("")}`;
}
function renderSettingsPage() {
  return `<div class="card"><button type="button" id="logoutBtn" class="btn btn-primary">Log out</button></div>`;
}

function render() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerAutoConfirm30m(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  if (!container) return;
  const views = {
    home: renderHome, warehouse: renderWarehouse, delivery: renderDeliveryPage,
    auction: renderAuction, chat: renderChat, notifications: renderNotificationsPage,
    bank: renderBankPage, settings: renderSettingsPage, account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}
