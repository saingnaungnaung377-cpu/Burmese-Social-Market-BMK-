function openEditPostModal(postId) {
  const post = state.posts.find((p) => p.id === postId && p.seller === (session?.name || "Demo Member"));
  if (!post) return;
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = "Post ပြင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <textarea id="editPostCaption" class="input" rows="3">${escapeHtml(post.captionMy || post.captionEn || "")}</textarea>
    <input id="editPostPrice" type="number" class="input" value="${Number(post.price || 0)}" />
    <button type="button" id="saveEditPostBtn" class="btn btn-primary" style="width:100%">သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("saveEditPostBtn").onclick = () => {
    const cap = document.getElementById("editPostCaption").value.trim();
    const pr = Number(document.getElementById("editPostPrice").value || 0);
    if (!cap || pr <= 0) return;
    post.captionMy = cap; post.captionEn = cap; post.price = pr;
    saveState(); modal.classList.add("hidden"); render();
  };
}

function openBuyConfirmModal(postId) {
  const post = state.posts.find((p) => p.id === postId && !p.sold);
  const me = session?.name || "Demo Member";
  if (!post) return;
  if (post.seller === me) { alert("ကိုယ်တိုင်တင်ထားတဲ့ ပစ္စည်းကို ကိုယ်တိုင် ပြန်ဝယ်လို့မရပါ။"); return; }

  const titleText = state.lang === "my" ? post.captionMy : post.captionEn;
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = "Escrow ဖြင့် ဝယ်ယူမှု အတည်ပြုရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(titleText)}</strong></div>
      <div class="checkout-total"><span>ဈေးနှုန်း</span><span>${formatMMK(post.price)}</span></div>
    </div>
    <input id="bankPassInput" type="password" class="input" placeholder="Bank Password (123456)" />
    <div id="buyErrorText" class="error-text hidden"></div>
    <button type="button" id="confirmBuyBtn" class="btn btn-primary" style="width:100%">Escrow ဖြင့် ရှင်းမည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmBuyBtn").onclick = () => {
    const pass = document.getElementById("bankPassInput").value;
    const errEl = document.getElementById("buyErrorText");
    if (pass !== state.bankPin) { errEl.textContent = "Password မှားနေပါသည်။"; errEl.classList.remove("hidden"); return; }
    if (state.availableMMK < post.price) { errEl.textContent = "Balance မလုံလောက်ပါ။"; errEl.classList.remove("hidden"); return; }

    const nowMs = Date.now();
    const purchasedAt = new Date(nowMs).toISOString();
    const orderId = `esc_${nowMs}`;
    const addr = getNormalizedAddress("buyer");

    state.availableMMK -= post.price;
    state.escrowMMK += post.price;
    post.sold = true;
    recordBankTx({ type: "escrow_hold", amount: post.price, note: `Buy escrow: ${titleText}`, refId: orderId, counterParty: post.seller });

    const stkIdx = state.warehouse.findIndex((w) => (w.postId === post.id || w.id === `stk_${post.id}`) && w.folder === "Stock");
    if (stkIdx >= 0) {
      state.warehouse[stkIdx] = { ...normalizeWarehouseItem(state.warehouse[stkIdx], stkIdx), orderId, folder: "Soldout", status: "Soldout (Pending Delivery)" };
    }

    state.warehouse.unshift(normalizeWarehouseItem({
      orderId, title: titleText, price: post.price, emoji: post.mediaEmoji || "📦",
      mediaUrl: post.mediaUrl || "", seller: post.seller, city: post.city,
      category: post.category || "General", folder: "", status: "In Warehouse",
      purchasedAt, withdrawDeadline: new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString()
    }, 0));

    state.soldArchive.unshift({ id: `sold_${nowMs}`, postId: post.id, seller: post.seller, buyer: me, title: titleText, price: post.price, emoji: post.mediaEmoji || "📦", category: post.category || "General", soldAt: purchasedAt });

    state.escrowOrders.unshift({
      id: orderId, postId: post.id, buyer: me, seller: post.seller, title: titleText, price: post.price,
      emoji: post.mediaEmoji || "📦", mediaUrl: post.mediaUrl || "", category: post.category || "General",
      serviceable: hasSavedDeliveryAddress(addr) ? isDeliveryServiceable(addr) : true,
      stage: "seller_pending", handoverMode: "pending", pickupConfirmed: false, pickupFeeMMK: 0,
      pickupLabel: `${post.seller} Pickup (${post.city || "Myanmar"})`,
      dropoffLabel: hasSavedDeliveryAddress(addr) ? formatAddressLine(addr) : "Warehouse / Pending Address",
      deliveryAddress: hasSavedDeliveryAddress(addr) ? { ...addr } : null,
      deliveryRoute: "BMK Office", courier: "", trackingCode: "", handoverProofUrl: "",
      status: "Escrow Held", courierDeliveredReported: false,
      sellerAutoConfirmAt: new Date(nowMs + SELLER_AUTO_CONFIRM_MS).toISOString(),
      sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
      handoverAt: null, deliveredAt: null, autoReleaseAt: null, complaintReason: "",
      officialNote: "ရောင်းသူမှ delivery အပ်နေသည် — မိနစ် ၃၀ အတွင်း အတည်မပြုပါက အလိုလျောက် အတည်ပြုမည်။",
      createdAt: purchasedAt
    });

    pushNotification(`⏳ "${titleText}" ကို ဝယ်ပြီးပါပြီ (${formatMMK(post.price)} Escrow)။`, "bank", orderId, true);
    saveState(); modal.classList.add("hidden"); render();
  };
}

function openSellerHandoverModal(orderId, defaultPickup = false) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const savedSellerAddr = getNormalizedAddress("seller");
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = "Delivery သို့ ပစ္စည်းအပ်နှံရန်";
  document.getElementById("modalBody").innerHTML = `
    <select id="handoverModeSelect" class="input">
      <option value="self" ${!defaultPickup ? "selected" : ""}>ကိုယ်တိုင်အပ်မည်</option>
      <option value="pickup" ${defaultPickup ? "selected" : ""}>Delivery ကလာယူမည် (${formatMMK(SELLER_PICKUP_FEE_MMK)})</option>
    </select>
    <div id="pickupAddrBox" class="${defaultPickup ? "" : "hidden"}">
      <input id="spName" class="input" placeholder="အမည်" value="${escapeHtml(savedSellerAddr.recipientName)}" />
      <input id="spPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedSellerAddr.phone)}" />
      <input id="spCity" class="input" placeholder="မြို့" value="${escapeHtml(savedSellerAddr.city)}" />
      <input id="spTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(savedSellerAddr.township)}" />
      <textarea id="spStreet" class="input" rows="2" placeholder="လိပ်စာ">${escapeHtml(savedSellerAddr.streetAddress)}</textarea>
    </div>
    <input id="handoverTracking" class="input" placeholder="Tracking / Waybill နံပါတ်" value="${escapeHtml(ord.trackingCode || "")}" />
    <div style="display:flex;gap:8px;margin-bottom:8px">
      <button type="button" id="cameraReceiptBtn" class="btn btn-outline" style="flex:1">📷 Camera</button>
      <button type="button" id="galleryReceiptBtn" class="btn btn-outline" style="flex:1">🖼️ ဖုန်းထဲကယူတင်မည်</button>
    </div>
    <input id="cameraReceiptInput" type="file" accept="image/*" capture="environment" class="hidden" />
    <input id="galleryReceiptInput" type="file" accept="image/*" class="hidden" />
    <div id="receiptPreviewBox" style="margin-bottom:8px">${ord.handoverProofUrl ? `<img src="${escapeHtml(resolveMediaUrl(ord.handoverProofUrl))}" style="max-height:130px;border-radius:8px" />` : ""}</div>
    <div id="handoverErr" class="error-text hidden"></div>
    <button type="button" id="submitHandoverBtn" class="btn btn-primary" style="width:100%">အပ်နှံပြီးကြောင်း တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  let proofKey = ord.handoverProofUrl || "";
  const modeSel = document.getElementById("handoverModeSelect");
  modeSel.onchange = () => document.getElementById("pickupAddrBox").classList.toggle("hidden", modeSel.value !== "pickup");

  const camInp = document.getElementById("cameraReceiptInput");
  const galInp = document.getElementById("galleryReceiptInput");
  document.getElementById("cameraReceiptBtn").onclick = () => camInp.click();
  document.getElementById("galleryReceiptBtn").onclick = () => galInp.click();

  const handleReceipt = async (file) => {
    if (!file || !isImageFile(file)) return;
    proofKey = await prepareLocalMedia(file);
    document.getElementById("receiptPreviewBox").innerHTML = `<img src="${escapeHtml(resolveMediaUrl(proofKey))}" style="max-height:130px;border-radius:8px" />`;
  };
  camInp.onchange = () => handleReceipt(camInp.files?.[0]);
  galInp.onchange = () => handleReceipt(galInp.files?.[0]);

  document.getElementById("submitHandoverBtn").onclick = () => {
    const mode = modeSel.value;
    const tracking = document.getElementById("handoverTracking").value.trim();
    const errEl = document.getElementById("handoverErr");
    if (mode === "pickup") {
      const addr = {
        recipientName: document.getElementById("spName").value.trim(),
        phone: document.getElementById("spPhone").value.trim(),
        city: document.getElementById("spCity").value.trim() || "Yangon",
        township: document.getElementById("spTownship").value.trim(),
        streetAddress: document.getElementById("spStreet").value.trim(),
        note: ""
      };
      if (!addr.recipientName || !addr.phone || !addr.streetAddress) { errEl.textContent = "လိပ်စာအပြည့်အစုံ ဖြည့်ပါ။"; errEl.classList.remove("hidden"); return; }
      state.sellerPickupAddress = addr;
      ord.pickupFeeMMK = SELLER_PICKUP_FEE_MMK;
    }
    if (!tracking || tracking.length < 4 || !proofKey) { errEl.textContent = "Waybill နံပါတ်နှင့် ပြေစာပုံ (Camera/Gallery) ထည့်ပါ။"; errEl.classList.remove("hidden"); return; }

    ord.handoverMode = mode;
    ord.trackingCode = tracking;
    ord.handoverProofUrl = proofKey;
    ord.handoverAt = new Date().toISOString();
    ord.status = "Pending Courier Verification";
    ord.officialNote = "အပ်နှံပြီးပါပြီ။ 'အပ်ပြီးကြောင်းတင်ပြရန်' ကို နှိပ်ပါ (သို့မဟုတ် မိနစ် ၃၀ ပြည့်လျှင် အလိုလျောက် အတည်ပြုမည်)။";
    state.warehouse = (state.warehouse || []).filter((w) => !(w.orderId === ord.id && w.folder === "Soldout"));
    saveState(); modal.classList.add("hidden"); render();
  };
}

function openCreatePostModal() {
  const modal = document.getElementById("utilityModal");
  document.getElementById("modalTitle").textContent = "Post အသစ်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <input id="newPostFile" type="file" accept="image/*,video/*" class="input" />
    <input id="newPostCaption" class="input" placeholder="Caption..." />
    <input id="newPostPrice" type="number" class="input" placeholder="ဈေးနှုန်း (MMK)" value="15000" />
    <input id="newPostCity" class="input" placeholder="မြို့" value="Yangon" />
    <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");
  document.getElementById("submitPostBtn").onclick = async () => {
    const file = document.getElementById("newPostFile").files?.[0];
    const caption = document.getElementById("newPostCaption").value.trim();
    const price = Number(document.getElementById("newPostPrice").value || 0);
    const city = document.getElementById("newPostCity").value.trim() || "Myanmar";
    if (!caption || !file) return;
    const mediaKey = await prepareLocalMedia(file);
    const nowIso = new Date().toISOString();
    const postId = `p_${Date.now()}`;
    const me = session?.name || "Demo Member";
    state.posts.unshift({ id: postId, type: isVideoFile(file) ? "video" : "photo", seller: me, time: formatDateTimeLabel(nowIso), createdAt: nowIso, privacy: "Public", audience: "public", city, category: "Stock", captionMy: caption, captionEn: caption, price, mediaUrl: mediaKey, mediaEmoji: "📦", reactions: { like: 0, love: 0, haha: 0, angry: 0 }, comments: [], shares: 0 });
    state.warehouse.unshift(normalizeWarehouseItem({ id: `stk_${postId}`, postId, title: caption, price, mediaUrl: mediaKey, seller: me, city, category: "Stock", folder: "Stock", status: "Stock (On Sale)", purchasedAt: nowIso }, 0));
    saveState(); modal.classList.add("hidden"); render();
  };
}

function bindScreenEvents() {
  document.getElementById("openCreatePostBtn")?.addEventListener("click", openCreatePostModal);
  document.getElementById("accountCreatePostBtn")?.addEventListener("click", openCreatePostModal);
  document.querySelectorAll("[data-buy-post]").forEach((btn) => (btn.onclick = () => openBuyConfirmModal(btn.dataset.buyPost)));
  document.querySelectorAll("[data-edit-post]").forEach((btn) => (btn.onclick = () => openEditPostModal(btn.dataset.editPost)));
  document.querySelectorAll("[data-delete-post]").forEach((btn) => (btn.onclick = () => {
    const pid = btn.dataset.deletePost;
    if (!confirm("ဤ Post ကို ဖျက်မှာ သေချာပါသလား?")) return;
    state.posts = state.posts.filter((p) => p.id !== pid);
    saveState(); render();
  }));
  document.querySelectorAll("[data-seller-handover]").forEach((btn) => (btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerHandover, false)));
  document.querySelectorAll("[data-seller-pickup-direct]").forEach((btn) => (btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerPickupDirect, true)));
  document.querySelectorAll("[data-mark-delivered]").forEach((btn) => (btn.onclick = () => {
    const ord = state.escrowOrders.find((x) => x.id === btn.dataset.markDelivered);
    if (ord && finalizeSellerDeliveryHandover(ord, { auto: false })) { saveState(); render(); }
  }));
  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => (btn.onclick = () => {
    const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowConfirm);
    if (ord && releaseEscrowToSeller(ord, "ဝယ်သူက လက်ခံရရှိကြောင်း အတည်ပြုပြီး Escrow လွှဲပြီးပါပြီ။")) { saveState(); render(); }
  }));
  document.querySelectorAll("[data-escrow-complain]").forEach((btn) => (btn.onclick = () => {
    const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowComplain);
    if (!ord) return;
    const reason = prompt("Complain အကြောင်းရင်း ရေးပါ:");
    if (!reason) return;
    ord.status = "Dispute Review"; ord.autoReleaseAt = null; ord.complaintReason = reason;
    saveState(); render();
  }));
  document.getElementById("demoTopup50kBtn")?.addEventListener("click", () => {
    const now = Date.now();
    const lastTopup = Number(state.lastDemoTopupAt || 0);
    if (lastTopup && now < lastTopup + DEMO_TOPUP_COOLDOWN_MS) return;
    state.availableMMK = (state.availableMMK || 0) + DEMO_TOPUP_LIMIT_MMK;
    state.lastDemoTopupAt = now;
    recordBankTx({ type: "in", amount: DEMO_TOPUP_LIMIT_MMK, note: "Demo top-up (24h limit)", counterParty: "BMK Bank" });
    pushNotification(`🏦 Demo ငွေသွင်းခြင်း: ${formatMMK(DEMO_TOPUP_LIMIT_MMK)} ထည့်ပြီးပါပြီ။`, "bank", "", true);
    saveState(); render();
  });
  document.getElementById("bidBtn")?.addEventListener("click", () => {
    const amt = Number(document.getElementById("bidInput")?.value || 0);
    if (placeBidOnLot(state.auction, amt, true)) render();
  });
  document.getElementById("openSettingsPageBtn")?.addEventListener("click", () => { state.tab = "settings"; saveState(); render(); });
  document.getElementById("logoutBtn")?.addEventListener("click", () => { localStorage.removeItem(SESSION_KEY); window.location.replace("index.html"); });
  document.getElementById("markAllReadBtn")?.addEventListener("click", () => { state.notifications.forEach((n) => (n.unread = false)); saveState(); render(); });
}

document.querySelectorAll(".nav-item").forEach((btn) => (btn.onclick = () => { state.tab = btn.dataset.tab; activeSellerAccount = null; activePostThreadId = null; saveState(); render(); }));
document.addEventListener("click", (e) => {
  const topBtn = e.target.closest("[data-open-tab]");
  if (topBtn) { state.tab = topBtn.dataset.openTab; saveState(); render(); }
});
document.getElementById("closeModalBtn")?.addEventListener("click", () => document.getElementById("utilityModal")?.classList.add("hidden"));

function syncLiveTimers() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerAutoConfirm30m(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);
  document.querySelectorAll("[data-seller-auto-timer]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.sellerAutoTimer);
    if (ord?.sellerAutoConfirmAt) el.textContent = formatCountdown(ord.sellerAutoConfirmAt);
  });
  document.querySelectorAll("[data-countdown-id]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.countdownId);
    if (ord?.autoReleaseAt) el.textContent = formatCountdown(ord.autoReleaseAt);
  });
  applyShellPrefs();
}

document.addEventListener("visibilitychange", () => { if (!document.hidden) { state = loadState(); syncLiveTimers(); render(); } });
window.addEventListener("pageshow", () => { state = loadState(); syncLiveTimers(); render(); });
setInterval(syncLiveTimers, 1000);
render();
