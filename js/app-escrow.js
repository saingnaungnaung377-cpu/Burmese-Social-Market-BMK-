function releaseEscrowToSeller(ord, noteText) {
  if (!ord || ["Released", "Refunded", "Returned (24h Timeout)"].includes(ord.status)) return false;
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

  recordBankTx({ type: "escrow_release", amount: netToSeller, note: `Escrow release: ${ord.title}`, refId: ord.id, counterParty: ord.buyer });
  pushNotification(`💰 Escrow Released: ${ord.title} အတွက် ရောင်းသူထံ ${formatMMK(netToSeller)} လွှဲပြီး။`, "bank", ord.id, true);
  return true;
}

function finalizeSellerDeliveryHandover(ord, { auto = false, courier = "", tracking = "", proofUrl = "", mode = "self" } = {}) {
  if (!ord || ord.stage === "awaiting_buyer" || ["Released", "Refunded"].includes(ord.status)) return false;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  ord.stage = "awaiting_buyer";
  ord.handoverMode = mode || ord.handoverMode || "self";
  ord.courier = courier || ord.courier || "Exp Delivery";
  ord.trackingCode = tracking || ord.trackingCode || `BMK-${String(nowMs).slice(-6)}`;
  if (proofUrl) ord.handoverProofUrl = proofUrl;
  ord.courierDeliveredReported = true;
  ord.handoverAt = ord.handoverAt || nowIso;
  ord.deliveredAt = nowIso;
  ord.sellerAutoConfirmAt = null;
  ord.autoReleaseAt = new Date(nowMs + AUTO_RELEASE_MS).toISOString();
  ord.status = "Delivered Pending Auto-Release";
  ord.officialNote = auto
    ? "မိနစ် ၃၀ ပြည့်သဖြင့် အပ်ပြီးကြောင်း အလိုလျောက် အတည်ပြုပြီးပါပြီ။ ဝယ်သူမှ လက်ခံရရှိရန် စောင့်ဆိုင်းနေသည် (၁ နာရီအတွင်း အလိုလျောက် ငွေလွှဲမည်)။"
    : "အပ်ပြီးကြောင်း အတည်ပြုပြီးပါပြီ။ ဝယ်သူမှ လက်ခံရရှိရန် စောင့်ဆိုင်းနေသည် (၁ နာရီအတွင်း အလိုလျောက် ငွေလွှဲမည်)။";

  state.warehouse = (state.warehouse || []).filter(
    (w) => !(w.orderId === ord.id && (w.folder === "Soldout" || w.status === "Soldout (Pending Delivery)"))
  );

  pushNotification(`📦 "${ord.title}" အတွက် အပ်ပြီးကြောင်း အတည်ပြုပြီးပါပြီ။ ဝယ်သူမှ လက်ခံရရှိရန် စောင့်ဆိုင်းနေသည်။`, "delivery", ord.id, false);
  return true;
}

function recordAuctionHistory(lot, outcome, winner = "", finalAmount = 0) {
  state.auctionHistory.unshift({
    id: `ah_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    lotId: lot.id, title: lot.title || lot.item || "Auction Lot", mode: lot.mode || "single",
    seller: lot.seller || "BMK Seller", winner: winner || "—", finalAmount: Number(finalAmount || 0),
    outcome, settledAt: new Date().toISOString()
  });
}

function settleAuctionLot(lot, isFeatured = false) {
  if (!lot || ["Settled", "Ended (No Bids)"].includes(lot.status)) return false;
  const me = session.name || "Demo Member";
  const winner = lot.highestBidder || (lot.bids.length ? lot.bids[lot.bids.length - 1].user : "");
  const finalAmount = Number(lot.highestBid || 0);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const title = lot.title || lot.item || "Auction Item";

  if (!winner || !lot.bids.length) {
    lot.status = "Ended (No Bids)";
    lot.settledAt = nowIso;
    if (Array.isArray(lot.secretItems) && lot.secretItems.length) {
      lot.secretItems.forEach((src, idx) => {
        state.warehouse.unshift(normalizeWarehouseItem({ ...src, mediaUrl: src.mediaUrl || "", seller: lot.seller, lockedAction: null, status: "Returned (No Bids)", folder: src.folder === "Stock" ? "Stock" : "", purchasedAt: nowIso }, idx));
      });
    }
    recordAuctionHistory(lot, "No Bids (Returned to Seller)", "", 0);
    return true;
  }

  const withdrawDeadline = new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString();
  const orderId = `auc_esc_${nowMs}`;
  if (winner === me) {
    state.reservedMMK = Math.max(0, state.reservedMMK - finalAmount);
    state.escrowMMK = (state.escrowMMK || 0) + finalAmount;
    recordBankTx({ type: "escrow_hold", amount: finalAmount, note: `Auction escrow: ${title}`, refId: orderId, counterParty: lot.seller });
  }

  const buyerAddr = getNormalizedAddress("buyer");
  state.escrowOrders.unshift({
    id: orderId, postId: lot.id, buyer: winner, seller: lot.seller || "BMK Official", title, price: finalAmount,
    emoji: lot.mode === "box" ? "📦" : "🔨", mediaUrl: lot.secretItems?.[0]?.mediaUrl || "", category: "Auction",
    routeType: "BMK_OFFICE_TO_BUYER", serviceable: hasSavedDeliveryAddress(buyerAddr) ? isDeliveryServiceable(buyerAddr) : true,
    stage: "seller_pending", handoverMode: "pending", pickupConfirmed: false, pickupFeeMMK: 0,
    pickupLabel: `${lot.seller || "BMK Official"} → BMK Office`,
    dropoffLabel: hasSavedDeliveryAddress(buyerAddr) ? formatAddressLine(buyerAddr) : "Warehouse / Pending Address",
    deliveryAddress: hasSavedDeliveryAddress(buyerAddr) ? { ...buyerAddr } : null,
    deliveryRoute: "BMK Office", courier: "", trackingCode: "", handoverProofUrl: "",
    status: "Escrow Held", courierDeliveredReported: false,
    sellerAutoConfirmAt: new Date(nowMs + SELLER_AUTO_CONFIRM_MS).toISOString(),
    sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
    handoverAt: null, deliveredAt: null, autoReleaseAt: null, complaintReason: "",
    officialNote: "ရောင်းသူမှ delivery အပ်နေသည် — မိနစ် ၃၀ အတွင်း အတည်မပြုပါက အလိုလျောက် အတည်ပြုမည်။",
    createdAt: nowIso
  });

  if (lot.seller === me) {
    state.warehouse.unshift(normalizeWarehouseItem({ id: `auc_soldout_${nowMs}`, orderId, title, price: finalAmount, emoji: lot.mode === "box" ? "📦" : "🔨", mediaUrl: lot.secretItems?.[0]?.mediaUrl || "", seller: lot.seller, city: "Yangon", category: "Auction", folder: "Soldout", status: "Soldout (Pending Delivery)", purchasedAt: nowIso }, 0));
  }

  if (winner === me) {
    const itemsToAdd = lot.mode === "box" && Array.isArray(lot.secretItems) && lot.secretItems.length ? lot.secretItems : [{ title, price: finalAmount, emoji: "🔨", mediaUrl: "", seller: lot.seller || "BMK Official", category: "Auction" }];
    itemsToAdd.forEach((src, idx) => {
      state.warehouse.unshift(normalizeWarehouseItem({ orderId, title: src.title || title, price: idx === 0 ? finalAmount : Number(src.price || 0), emoji: src.emoji || "📦", mediaUrl: src.mediaUrl || "", seller: lot.seller || "BMK Official", city: src.city || "Yangon", category: src.category || "Auction", folder: "Auction Wins", lockedAction: null, status: "In Warehouse", purchasedAt: nowIso, withdrawDeadline }, idx));
    });
  }

  state.soldArchive.unshift({ id: `auc_sold_${nowMs}`, postId: lot.id, seller: lot.seller || "BMK Official", buyer: winner, title, price: finalAmount, emoji: lot.mode === "box" ? "📦" : "🔨", category: "Auction", soldAt: nowIso });
  lot.status = "Settled"; lot.winner = winner; lot.settledAt = nowIso;
  if (isFeatured) state.auction.status = "Settled";
  recordAuctionHistory(lot, winner === me ? "Won (အနိုင်ရ)" : lot.seller === me ? "Sold (ရောင်းထွက်)" : "Lost (ရှုံးနိမ့်)", winner, finalAmount);
  return true;
}

function placeBidOnLot(lot, amount, isFeatured = false) {
  const me = session.name || "Demo Member";
  if (!lot || ["Settled", "Ended (No Bids)"].includes(lot.status)) { alert("ဤလေလံ ပြီးဆုံးသွားပါပြီ။"); return false; }
  if (lot.seller === me) { alert("ကိုယ်တိုင်တင်ထားတဲ့ လေလံကို ကိုယ်တိုင် Bid တင်လို့မရပါ။"); return false; }
  if (!amount || amount <= Number(lot.highestBid || 0)) { alert(`လက်ရှိ လေလံဈေး (${formatMMK(lot.highestBid || 0)}) ထက် ပိုများတဲ့ ဈေးထည့်ပါ။`); return false; }

  const prevBidder = lot.highestBidder;
  const prevBid = Number(lot.highestBid || 0);
  if (prevBidder === me && prevBid > 0) { state.availableMMK += prevBid; state.reservedMMK = Math.max(0, state.reservedMMK - prevBid); }
  if (state.availableMMK < amount) {
    if (prevBidder === me && prevBid > 0) { state.availableMMK -= prevBid; state.reservedMMK += prevBid; }
    alert("Available balance မလုံလောက်ပါ။");
    return false;
  }

  state.availableMMK -= amount; state.reservedMMK += amount;
  lot.highestBid = amount; lot.highestBidder = me;
  lot.bids = lot.bids || [];
  lot.bids.push({ user: me, amount, time: new Date().toISOString() });
  if (isFeatured) { state.auction.highestBid = amount; state.auction.highestBidder = me; state.auction.bids = lot.bids.slice(); }

  recordBankTx({ type: "escrow_hold", amount, note: `Auction bid reserve: ${lot.title || lot.item}`, refId: lot.id, counterParty: lot.seller });
  saveState();
  return true;
}

function applyExpiredStorageFees(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.warehouse.forEach((raw, idx) => {
    const item = normalizeWarehouseItem(raw, idx);
    if (!["Stock", "Soldout"].includes(item.folder) && item.status === "In Warehouse" && !item.lockedAction && !item.storageFeeApplied && now >= new Date(item.withdrawDeadline).getTime()) {
      const fee = calcFee01Percent(item.price);
      state.availableMMK = Math.max(0, state.availableMMK - fee);
      state.bmkPlatformFeeMMK = (state.bmkPlatformFeeMMK || 0) + fee;
      item.storageFeeApplied = true; item.storageFeeMMK = fee; item.status = "Stored at BMK Office";
      state.warehouse[idx] = item;
      recordBankTx({ type: "fee", amount: fee, note: `0.1% storage fee: ${item.title}`, refId: item.id, counterParty: "BMK Office" });
      changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function processSellerAutoConfirm30m(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (ord.stage === "seller_pending" && ord.status === "Escrow Held" && ord.sellerAutoConfirmAt && now >= new Date(ord.sellerAutoConfirmAt).getTime()) {
      if (finalizeSellerDeliveryHandover(ord, { auto: true })) changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function processSellerHandoverTimeouts(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (ord.stage === "seller_pending" && ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt && now >= new Date(ord.sellerHandoverDeadlineAt).getTime()) {
      ord.status = "Returned (24h Timeout)";
      ord.officialNote = "ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် ငွေပြန်အမ်းလိုက်ပါပြီ။";
      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;
      recordBankTx({ type: "refund", amount: ord.price, note: `24h timeout refund: ${ord.title}`, refId: ord.id, counterParty: ord.seller });
      state.warehouse = state.warehouse.filter((w) => w.orderId !== ord.id);
      changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function processAutoReleases(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  state.escrowOrders.forEach((ord) => {
    if (ord.status === "Delivered Pending Auto-Release" && ord.autoReleaseAt && now >= new Date(ord.autoReleaseAt).getTime()) {
      if (releaseEscrowToSeller(ord, "၁ နာရီအတွင်း ဝယ်သူလက်ခံအတည်ပြုချက်/Complain မရှိသဖြင့် ရောင်းသူထံ အလိုလျောက် လွှဲပြီးပါပြီ။")) changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}

function processExpiredAuctions(shouldRender = false) {
  const now = Date.now();
  let changed = false;
  if (state.auction && state.auction.status === "Open" && state.auction.endsAt && now >= new Date(state.auction.endsAt).getTime()) {
    if (settleAuctionLot(state.auction, true)) changed = true;
  }
  state.auctionLots.forEach((lot) => {
    if (lot.status === "Open" && lot.endsAt && now >= new Date(lot.endsAt).getTime()) {
      if (settleAuctionLot(lot, false)) changed = true;
    }
  });
  if (changed) { saveState(); if (shouldRender) render(); }
}
