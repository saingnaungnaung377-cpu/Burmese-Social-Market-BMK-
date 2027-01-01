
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
