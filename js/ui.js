let activeSellerAccount = null;
let activePostThreadId = null;
let activeReplyCommentId = null;
let openReactionPostId = null;
let accountSubTab = "posts";
let callTimerInterval = null;
let searchBarVisible = true;
let lastScrollY = 0;

function applyShellPrefs() {
  document.body.classList.toggle("dark", Boolean(state.dark));
  const unread = (state.notifications || []).filter((n) => n.unread).length;
  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) notifBtn.textContent = unread ? `Alerts (${unread})` : "Alerts";
}

function openModal(title, html) {
  const modal = document.getElementById("utilityModal");
  if (!modal) return;
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = html;
  modal.classList.remove("hidden");
}

function closeModal() {
  if (callTimerInterval) {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
  }
  const modal = document.getElementById("utilityModal");
  if (!modal) return;
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  modal.classList.add("hidden");
}

function openSellerHandoverModal(orderId, isDirectPickup = false) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  openModal(
    isDirectPickup ? "Direct Pickup အတည်ပြုရန်" : "Delivery Handover အတည်ပြုရန်",
    `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">Order</span><strong>${escapeHtml(ord.title)}</strong></div>
        <div class="checkout-row"><span class="muted">Amount</span><span>${formatMMK(ord.price)}</span></div>
      </div>
      <input id="courierNameInput" class="input" placeholder="Courier / Rider name (e.g. Royal Express)" />
      <input id="trackingCodeInput" class="input" placeholder="Tracking / Waybill code" />
      <button type="button" id="confirmHandoverBtn" class="btn btn-primary" style="width:100%">Confirm Handover</button>
    `
  );
  document.getElementById("confirmHandoverBtn").onclick = () => {
    ord.courier = (document.getElementById("courierNameInput").value || "BMK Courier").trim();
    ord.trackingCode = (document.getElementById("trackingCodeInput").value || `TRK-${Date.now()}`).trim();
    ord.handoverMode = isDirectPickup ? "direct" : "courier";
    ord.handoverAt = new Date().toISOString();
    ord.status = "In Transit";
    ord.officialNote = `${ord.courier} (${ord.trackingCode}) ဖြင့် Delivery အပ်နှံပြီးပါပြီ။`;
    saveState();
    closeModal();
    render();
  };
}

function openWithdrawWithAddressModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  const addr = getNormalizedAddress("buyer");
  openModal(
    "Warehouse Withdraw",
    `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">Item</span><strong>${escapeHtml(item.title)}</strong></div>
      </div>
      <input id="wdAddrInput" class="input" value="${escapeHtml(addr.line1)}" placeholder="Delivery address..." />
      <button type="button" id="confirmWdBtn" class="btn btn-primary" style="width:100%">Confirm Withdraw</button>
    `
  );
  document.getElementById("confirmWdBtn").onclick = () => {
    state.addresses.buyer.line1 = (document.getElementById("wdAddrInput").value || "").trim();
    item.status = "Withdrawn";
    state.warehouse[idx] = item;
    saveState();
    closeModal();
    render();
  };
}

function openResellModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  openModal(
    "Resell List",
    `
      <input id="resellPriceInput" type="number" class="input" value="${item.price}" />
      <button type="button" id="confirmResellBtn" class="btn btn-accent" style="width:100%">List for Resell</button>
    `
  );
  document.getElementById("confirmResellBtn").onclick = () => {
    const price = Number(document.getElementById("resellPriceInput").value || item.price);
    item.status = "Listed Resell";
    state.warehouse[idx] = item;
    state.posts.unshift({
      id: `p_${Date.now()}`,
      author: session.name || "Demo Member",
      title: item.title,
      text: `Resell from Warehouse (${item.folder || "General"})`,
      price,
      type: "market",
      shares: 0,
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: []
    });
    saveState();
    closeModal();
    state.tab = "home";
    render();
  };
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((x) => x.id === postId);
  if (!post) return;
  openModal(
    "Confirm Purchase",
    `
      <div class="checkout-summary">
        <div class="checkout-row"><span>${escapeHtml(post.title)}</span><strong>${formatMMK(post.price)}</strong></div>
      </div>
      <button type="button" id="confirmBuyBtn" class="btn btn-primary" style="width:100%">Pay with Escrow</button>
    `
  );
  document.getElementById("confirmBuyBtn").onclick = () => {
    const amt = Number(post.price || 0);
    if (state.availableMMK < amt) return alert("Balance မလုံလောက်ပါ။");
    state.availableMMK -= amt;
    state.escrowMMK += amt;
    state.escrowOrders.unshift({
      id: `ord_${Date.now()}`,
      buyer: session.name || "Demo Member",
      seller: post.author || "BMK Seller",
      title: post.title,
      price: amt,
      emoji: "🛒",
      status: "Escrow Held",
      sellerHandoverDeadlineAt: new Date(Date.now() + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
      officialNote: "Escrow ထိန်းသိမ်းထားသည်။",
      createdAt: new Date().toISOString()
    });
    saveState();
    closeModal();
    state.tab = "delivery";
    render();
  };
}

function openCreatePostModal() {
  openModal(
    "Create Post",
    `
      <input id="postTitleInput" class="input" placeholder="Title" />
      <textarea id="postTextInput" class="input" rows="3" placeholder="What's on your mind?"></textarea>
      <input id="postPriceInput" type="number" class="input" placeholder="Price (MMK, optional)" />
      <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">Publish</button>
    `
  );
  document.getElementById("submitPostBtn").onclick = () => {
    const title = (document.getElementById("postTitleInput").value || "Post").trim();
    const text = (document.getElementById("postTextInput").value || "").trim();
    const price = Number(document.getElementById("postPriceInput").value || 0);
    state.posts.unshift({
      id: `p_${Date.now()}`,
      author: session.name || "Demo Member",
      title,
      text,
      price,
      type: price > 0 ? "market" : "social",
      shares: 0,
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: []
    });
    saveState();
    closeModal();
    render();
  };
}

function openMediaActionModal(kind) {
  openModal(`Update ${kind}`, `<div class="muted">Demo preview mode: media upload stub ready.</div>`);
}
function openPrivacyModal(type) {
  openModal("Privacy", `<div class="muted">Mode: ${escapeHtml(type)}</div>`);
}
function openPhotoLightbox(url, name) {
  openModal(name || "Photo", `<div class="muted">${escapeHtml(url || "")}</div>`);
}
function openCallModal(thread, mode) {
  openModal(`${mode.toUpperCase()} Call · ${thread.name}`, `<div class="muted">Connecting...</div>`);
}
function openFbProfileModal() {
  openModal("Profile", `<div class="muted">${escapeHtml(session.name)}</div>`);
}
function openAddressModal(role) {
  const cur = getNormalizedAddress(role);
  openModal(
    `Edit ${role} Address`,
    `
      <input id="addrCityInp" class="input" value="${escapeHtml(cur.city)}" placeholder="City" />
      <input id="addrLineInp" class="input" value="${escapeHtml(cur.line1)}" placeholder="Street / Address" />
      <button type="button" id="saveAddrBtn" class="btn btn-primary" style="width:100%">Save</button>
    `
  );
  document.getElementById("saveAddrBtn").onclick = () => {
    state.addresses[role].city = (document.getElementById("addrCityInp").value || "Yangon").trim();
    state.addresses[role].line1 = (document.getElementById("addrLineInp").value || "").trim();
    saveState();
    closeModal();
    render();
  };
}

function renderHome() {
  const q = (state.search || "").trim().toLowerCase();
  const list = (state.posts || []).filter((p) => {
    if (state.filterType === "market" && !(p.price > 0)) return false;
    if (!q) return true;
    return `${p.title} ${p.text} ${p.author}`.toLowerCase().includes(q);
  });
  return `
    <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="openCreatePostBtn" class="btn btn-primary">+ Create Post</button>
      <button type="button" class="chip ${state.filterType === "all" ? "active" : ""}" data-ftype="all">All</button>
      <button type="button" class="chip ${state.filterType === "market" ? "active" : ""}" data-ftype="market">Market</button>
    </div>
    ${list
      .map(
        (p) => `
      <div class="card">
        <div class="card-row">
          <div>
            <strong data-open-seller="${escapeHtml(p.author)}" style="cursor:pointer">${escapeHtml(p.author)}</strong>
            <div style="font-weight:600;margin-top:4px">${escapeHtml(p.title)}</div>
            <div class="muted">${escapeHtml(p.text || "")}</div>
            ${p.price ? `<div class="price" style="margin-top:4px">${formatMMK(p.price)}</div>` : ""}
          </div>
          ${p.price ? `<button type="button" class="btn btn-primary" data-buy-post="${escapeHtml(p.id)}">Buy</button>` : ""}
        </div>
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="mini-react-btn" data-react-post="${escapeHtml(p.id)}" data-react-key="like">👍 ${p.reactions?.like || 0}</button>
          <button type="button" class="mini-react-btn" data-comment-post="${escapeHtml(p.id)}">💬 ${(p.comments || []).length}</button>
          <button type="button" class="mini-react-btn" data-share-post="${escapeHtml(p.id)}">↗ ${p.shares || 0}</button>
          <button type="button" class="mini-react-btn" data-save-post="${escapeHtml(p.id)}">${state.savedIds.includes(p.id) ? "Saved" : "Save"}</button>
        </div>
      </div>
    `
      )
      .join("")}
  `;
}

function renderChat() {
  const thread = (state.chatThreads || []).find((t) => t.id === state.activeChatThreadId);
  if (!thread) {
    return (state.chatThreads || [])
      .map(
        (t) =>
          `<div class="card" data-open-thread="${escapeHtml(t.id)}" style="cursor:pointer"><strong>${escapeHtml(t.name)}</strong></div>`
      )
      .join("");
  }
  return `
    <div class="card">
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <button type="button" id="backToChatListBtn" class="btn btn-soft">← Back</button>
        <button type="button" id="audioCallBtn" class="btn btn-soft">📞</button>
        <button type="button" id="videoCallBtn" class="btn btn-soft">🎥</button>
      </div>
      ${(thread.messages || []).map((m) => `<div style="margin:6px 0"><strong>${escapeHtml(m.sender)}:</strong> ${escapeHtml(m.text)}</div>`).join("")}
      <div style="display:flex;gap:6px;margin-top:8px">
        <input id="chatInput" class="input" style="margin-bottom:0" placeholder="Message..." />
        <button type="button" id="sendChatBtn" class="btn btn-primary">Send</button>
      </div>
    </div>
  `;
}

function renderNotificationsPage() {
  return `
    <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="markAllReadBtn" class="btn btn-soft">Mark All Read</button>
      <button type="button" id="clearNonFinanceNotifBtn" class="btn btn-soft">Clear Non-Finance</button>
    </div>
    ${(state.notifications || [])
      .map(
        (n) => `
      <div class="card card-row">
        <div data-open-notif="${escapeHtml(n.id)}" style="cursor:pointer">${escapeHtml(n.text)}</div>
        <button type="button" class="btn btn-soft" data-delete-notif="${escapeHtml(n.id)}">✕</button>
      </div>
    `
      )
      .join("")}
  `;
}

function renderSettingsPage() {
  return `
    <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" id="backToAccountFromSettings" class="btn btn-soft">← Account</button>
      <button type="button" id="toggleDarkBtn" class="btn btn-soft">Toggle Dark</button>
      <button type="button" id="toggleLangBtn" class="btn btn-soft">Lang: ${escapeHtml(state.lang)}</button>
    </div>
    <div class="card">
      <button type="button" id="sendOtpBtn" class="btn btn-soft" style="margin-bottom:8px">Send OTP</button>
      <input id="otpInput" class="input" placeholder="6-digit OTP" />
      <input id="oldPassInput" type="password" class="input" placeholder="Current password" />
      <input id="newPassInput" type="password" class="input" placeholder="New password (6+ chars)" />
      <button type="button" id="changePassBtn" class="btn btn-primary">Change Password</button>
    </div>
  `;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  return `
    <div class="card">
      <strong>${escapeHtml(me)}</strong>
      <div class="muted">${escapeHtml(state.profileMeta?.bio || "No bio yet")}</div>
      <input id="inlineBioInput" class="input" style="margin-top:8px" value="${escapeHtml(state.profileMeta?.bio || "")}" placeholder="Bio..." />
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="saveInlineBioBtn" class="btn btn-primary">Save Bio</button>
        <button type="button" id="openSettingsPageBtn" class="btn btn-soft">Settings</button>
        <button type="button" id="logoutBtn" class="btn btn-soft">Logout</button>
      </div>
    </div>
  `;
}
