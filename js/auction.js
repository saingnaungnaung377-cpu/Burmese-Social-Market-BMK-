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
    if (shouldRender && typeof render === "function") render();
  }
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
