modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isSeller
    ? "Seller Pickup လိပ်စာ (Account Saved)"
    : "Delivery လိပ်စာ (Account Saved)";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့ / ပြည်နယ်" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ် / ရပ်ကွက်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လမ်း၊ အိမ်အမှတ် အပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
    <input id="addrNote" class="input" placeholder="မှတ်ချက် (optional)" value="${escapeHtml(savedAddr.note)}" />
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

function openSellerHandoverChoiceModal(context, onDone = null) {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Delivery အပ်နှံမှု ရွေးချယ်ရန်";
  const sellerAddr = getNormalizedAddress("seller");
  const addrReady = hasSavedDeliveryAddress(sellerAddr);

  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(context.title || "Item")}</strong></div>
      <div class="checkout-row"><span class="muted">Delivery လာယူခ (Fee)</span><span>${formatMMK(SELLER_PICKUP_FEE_MMK)}</span></div>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" id="chooseSelfDropBtn" class="btn btn-outline">📤 ကိုယ်တိုင်သွားအပ်မည်</button>
      <button type="button" id="chooseCourierPickupBtn" class="btn btn-accent">🚚 Delivery ကလာယူမည် (${formatMMK(SELLER_PICKUP_FEE_MMK)})</button>
    </div>
    <div id="sellerPickupBox" class="hidden" style="margin-top:10px">
      <div class="muted" style="margin-bottom:6px">
        Pickup Address: ${escapeHtml(addrReady ? formatAddressLine(sellerAddr) : "လိပ်စာ မထည့်ရသေးပါ")}
        ${addrReady ? `<button type="button" id="editSellerAddrInlineBtn" class="mini-react-btn" style="margin-left:6px">Edit</button>` : ""}
      </div>
      <input id="spName" class="input" placeholder="အမည်" value="${escapeHtml(sellerAddr.recipientName)}" />
      <input id="spPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(sellerAddr.phone)}" />
      <input id="spCity" class="input" placeholder="မြို့" value="${escapeHtml(sellerAddr.city)}" />
      <input id="spTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(sellerAddr.township)}" />
      <textarea id="spStreet" class="input" rows="2" placeholder="လိပ်စာအပြည့်အစုံ">${escapeHtml(sellerAddr.streetAddress)}</textarea>
      <div id="spErr" class="error-text hidden"></div>
      <button type="button" id="confirmPickupScheduleBtn" class="btn btn-primary" style="width:100%">လိပ်စာသိမ်းပြီး Pickup Fee ဖြင့် အပ်မည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("chooseSelfDropBtn").onclick = () => {
    modal.classList.add("hidden");
    if (typeof onDone === "function") onDone({ mode: "self", address: null, pickupFeeMMK: 0 });
  };

  document.getElementById("chooseCourierPickupBtn").onclick = () => {
    document.getElementById("sellerPickupBox").classList.remove("hidden");
  };

  const editInline = document.getElementById("editSellerAddrInlineBtn");
  if (editInline) {
    editInline.onclick = () => {
      openAddressModal("seller", (nextAddr) => {
        modal.classList.add("hidden");
        if (typeof onDone === "function")
          onDone({ mode: "pickup", address: nextAddr, pickupFeeMMK: SELLER_PICKUP_FEE_MMK });
      });
    };
  }

  document.getElementById("confirmPickupScheduleBtn").onclick = () => {
    const nextAddr = {
      recipientName: document.getElementById("spName").value.trim(),
      phone: document.getElementById("spPhone").value.trim(),
      city: document.getElementById("spCity").value.trim() || "Yangon",
      township: document.getElementById("spTownship").value.trim(),
      streetAddress: document.getElementById("spStreet").value.trim(),
      note: sellerAddr.note || ""
    };
    const errEl = document.getElementById("spErr");
    if (!nextAddr.recipientName || !nextAddr.phone || !nextAddr.streetAddress) {
      errEl.textContent = "အမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    state.sellerPickupAddress = nextAddr;
    saveState();
    modal.classList.add("hidden");
    if (typeof onDone === "function")
      onDone({ mode: "pickup", address: nextAddr, pickupFeeMMK: SELLER_PICKUP_FEE_MMK });
  };
}

function openWithdrawWithAddressModal(itemId, forceEdit = false) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  if (item.lockedAction && item.lockedAction !== "withdraw") return;

  const savedAddr = getNormalizedAddress("buyer");
  const addrReady = hasSavedDeliveryAddress(savedAddr);
  const within1Hour = Date.now() < new Date(item.withdrawDeadline).getTime() && item.status === "In Warehouse";
  const routeType = within1Hour ? "DIRECT_TO_BUYER" : "BMK_OFFICE_TO_BUYER";

  const commitWithdraw = (addrToUse) => {
    const ord = createAutoDeliveryOrder(item, addrToUse, routeType);
    item.lockedAction = "withdraw";
    item.serviceable = ord.serviceable;
    item.status = !ord.serviceable
      ? "Delivery Unavailable"
      : routeType === "BMK_OFFICE_TO_BUYER"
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

  if (addrReady && !forceEdit) {
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    document.getElementById("modalTitle").textContent = "ထုတ်ယူရန် · လိပ်စာအတည်ပြု";
    document.getElementById("modalBody").innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(item.title)}</strong></div>
        <div class="checkout-row"><span class="muted">Pickup</span><span>${escapeHtml(routeType === "BMK_OFFICE_TO_BUYER" ? BMK_OFFICE_ORIGIN.hub : item.seller)}</span></div>
        <div class="checkout-row"><span class="muted">Dropoff</span><strong>${escapeHtml(formatAddressLine(savedAddr))}</strong></div>
        <div class="checkout-row"><span class="muted">Serviceable</span><span>${isDeliveryServiceable(savedAddr) ? "✅ Available" : "⚠️ Unavailable"}</span></div>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" id="editWithdrawAddrBtn" class="btn btn-outline" style="flex:1">✏️ Edit Address</button>
        <button type="button" id="confirmAutoDispatchBtn" class="btn btn-accent" style="flex:1">🚚 Auto Delivery အပ်မည်</button>
      </div>
    `;
    modal.classList.remove("hidden");
    document.getElementById("editWithdrawAddrBtn").onclick = () => openWithdrawWithAddressModal(itemId, true);
    document.getElementById("confirmAutoDispatchBtn").onclick = () => commitWithdraw(savedAddr);
    return;
  }

  openAddressModal("buyer", (nextAddr) => commitWithdraw(nextAddr));
}

function openWarehousePickupModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  if (item.lockedAction && item.lockedAction !== "withdraw") return;

  openSellerHandoverChoiceModal({ title: item.title }, (choice) => {
    if (choice.mode !== "pickup" || !choice.address) return;
    const ord = createAutoDeliveryOrder(item, choice.address, "DELIVERY_PICKUP");
    item.lockedAction = "withdraw";
    item.serviceable = ord.serviceable;
    item.status = ord.serviceable ? "Pickup Scheduled" : "Delivery Unavailable";
    item.deliveryAddress = { ...choice.address };
    item.trackingCode = ord.trackingCode;
    state.warehouse[idx] = item;
    saveState();
    state.tab = "delivery";
    render();
  });
}

function openUtilityModal(kind) {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  const title = document.getElementById("modalTitle");
  const body = document.getElementById("modalBody");
  const disputeOrders = state.escrowOrders.filter((o) => o.status === "Dispute Review");

  if (kind === "notifications") {
    title.textContent = "Notifications & Disputes";
    const disputeHtml = disputeOrders.length
      ? `<div class="card" style="border-color:#dc2626"><strong>⚠️ Dispute Review (${disputeOrders.length})</strong>${disputeOrders.map((o) => `<div class="muted" style="margin-top:6px">${escapeHtml(o.title)} · ${escapeHtml(o.complaintReason)}</div>`).join("")}</div>`
      : "";
    body.innerHTML =
      disputeHtml +
      (state.notifications.map((n) => `<div class="card"><div style="font-size:13px">${escapeHtml(n.text)}</div><div class="muted">${escapeHtml(n.time)}</div></div>`).join("") || `<p class="muted">Notification မရှိသေးပါ။</p>`);
  } else if (kind === "wallet") {
    title.textContent = "Wallet & Escrow Summary";
    body.innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">Seller Earnings</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
        <div class="checkout-total"><span>BMK 0.1% Fees</span><span>${formatMMK(state.bmkPlatformFeeMMK)}</span></div>
      </div>
    `;
  } else if (kind === "settings") {
    title.textContent = "Settings";
    body.innerHTML = `
      <button type="button" id="toggleLangBtn" class="btn btn-outline" style="width:100%;margin-bottom:8px">Language: ${state.lang === "my" ? "မြန်မာ (MY)" : "English (EN)"}</button>
      <button type="button" id="toggleDarkBtn" class="btn btn-outline" style="width:100%">Theme: ${state.dark ? "Dark" : "Light"}</button>
    `;
    document.getElementById("toggleLangBtn").onclick = () => {
      state.lang = state.lang === "my" ? "en" : "my";
      saveState();
      render();
      openUtilityModal("settings");
    };
    document.getElementById("toggleDarkBtn").onclick = () => {
      state.dark = !state.dark;
      saveState();
      render();
      openUtilityModal("settings");
    };
  }
  modal.classList.remove("hidden");
}

function bindScreenEvents() {
  document.querySelectorAll("[data-wh-withdraw]").forEach((btn) => {
    btn.onclick = () => openWithdrawWithAddressModal(btn.dataset.whWithdraw, false);
  });
  document.querySelectorAll("[data-wh-pickup]").forEach((btn) => {
    btn.onclick = () => openWarehousePickupModal(btn.dataset.whPickup);
  });

  const editAddrBtn = document.getElementById("editAccountAddressBtn");
  if (editAddrBtn) editAddrBtn.onclick = () => openAddressModal("buyer");

  const editSellerAddrBtn = document.getElementById("editSellerPickupAddressBtn");
  if (editSellerAddrBtn) editSellerAddrBtn.onclick = () => openAddressModal("seller");

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.onclick = () => openUtilityModal(btn.dataset.openModal);
  });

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
  if (openReactionPostId && !e.target.closest(".reaction-picker-wrap")) {
    openReactionPostId = null;
    render();
  }
});

const notifBtn = document.getElementById("notifBtn");
if (notifBtn) notifBtn.onclick = () => openUtilityModal("notifications");
const closeModalBtn = document.getElementById("closeModalBtn");
if (closeModalBtn) {
  closeModalBtn.onclick = () => {
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    modal.classList.add("hidden");
  };
}

setInterval(() => {
  applyExpiredStorageFees(true);
  processAutoReleases(true);
  processExpiredAuctions(true);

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
}, 1000);

render();
