
function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  const orders = state.escrowOrders || [];

  return `
    <div class="card">
      <h3 style="margin:0">🚚 Delivery Services (BMK Partner Hub)</h3>
      <div class="muted" style="margin-top:4px">
        Delivery ဝန်ဆောင်ခတိုင်းကို <strong>BMK App သို့ တိုက်ရိုက်</strong> ပေးသွင်းရမည်။ BMK ရုံးကပို့တဲ့ Delivery တိုင်းအတွက် ဝယ်သူအကောင့်မှာ <strong>ပစ္စည်းလက်ခံရရှိပြီ</strong> နှင့် <strong>Complain တက်မည်</strong> ခလုတ် ၂ ခုသာ ရှိပါမည် (Delivery က ပို့ပြီးကြောင်း မတင်ပြရသေးရင် နှိပ်မရပါ)။
      </div>
    </div>

    ${
      orders.length
        ? orders
            .map((ord) => {
              const isSeller = ord.seller === me;
              const isBuyer = ord.buyer === me;
              const isPendingAuto = ord.status === "Delivered Pending Auto-Release";
              const isDeliveredReported = Boolean(ord.courierDeliveredReported || isPendingAuto);
              const isAutoDispatched =
                ord.status === "Auto-Dispatched (Pending Courier)" ||
                ord.status === "Pickup Requested (Pending Courier)";
              const isUnavailable = ord.serviceable === false || ord.status === "Delivery Unavailable";
              const badgeClass =
                ord.status === "Released" || ord.status === "Refunded"
                  ? "done"
                  : ord.status === "Dispute Review" ||
                      isUnavailable ||
                      ord.status === "Returned (24h Timeout)"
                    ? "dispute"
                    : ord.status === "Pending Courier Verification" || isPendingAuto || isAutoDispatched
                      ? "courier"
                      : "";

              const feePreview = calcFee01Percent(ord.price);
              const pickupFee = Number(ord.pickupFeeMMK || 0);
              const pickupText =
                ord.pickupLabel ||
                (ord.deliveryRoute === "BMK Office -> Buyer" || ord.deliveryRoute === "BMK Office"
                  ? `${BMK_OFFICE_ORIGIN.hub} (${BMK_OFFICE_ORIGIN.address})`
                  : `${ord.seller} Pickup`);
              const dropoffText =
                ord.dropoffLabel ||
                (ord.deliveryAddress ? formatAddressLine(ord.deliveryAddress) : "လိပ်စာ မထည့်ရသေးပါ");

              const isBuyerViewOnly = isBuyer && !isSeller;

              return `
                <article class="card">
                  <div class="card-row">
                    <div>
                      <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                      <div class="muted">Seller: ${escapeHtml(ord.seller)} → Buyer: ${escapeHtml(ord.buyer)}</div>
                      <div class="price">${formatMMK(ord.price)} <span class="muted">(0.1% Fee: ${formatMMK(feePreview)}${pickupFee ? ` · Delivery Fee → BMK: ${formatMMK(pickupFee)}` : ""})</span></div>
                      <div class="muted" style="font-size:11px;margin-top:2px">🕒 အချိန်: ${escapeHtml(formatDateTimeLabel(ord.createdAt))}${ord.deliveredAt ? ` · ပို့ပြီးချိန်: ${escapeHtml(formatDateTimeLabel(ord.deliveredAt))}` : ""}</div>
                    </div>
                    <span class="status-badge ${badgeClass}">${escapeHtml(ord.status)}</span>
                  </div>

                  ${
                    isUnavailable
                      ? `<div class="error-text" style="margin-top:8px">⚠️ ဤလိပ်စာ/ဒေသသို့ Delivery ဘက်က ဝန်ဆောင်မှု မရနိုင်ပါ။</div>`
                      : ""
                  }

                  ${
                    ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt
                      ? `<div class="status-badge courier" style="display:inline-block;margin-top:8px">⏱️ 24h Handover Timer: <span data-handover-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerHandoverDeadlineAt)}</span></div>`
                      : ""
                  }

                  <div class="checkout-summary" style="margin-top:8px">
                    <div class="checkout-row"><span class="muted">📥 ယူမည့်နေရာ (Pickup)</span><strong>${escapeHtml(pickupText)}</strong></div>
                    <div class="checkout-row"><span class="muted">📤 ပို့မည့်နေရာ (Dropoff)</span><strong>${escapeHtml(dropoffText)}</strong></div>
                  </div>

                  <div class="warehouse-item-meta" style="margin-top:8px">
                    <span class="type-pill">📍 Route: ${escapeHtml(ord.deliveryRoute || "BMK Office")}</span>
                    <span class="type-pill">🚚 ${escapeHtml(ord.courier || "Not handed over")}</span>
                    <span class="type-pill">🔖 ${escapeHtml(ord.trackingCode || "Pending Courier Code")}</span>
                    ${ord.handoverProofUrl ? `<a class="mini-react-btn" href="${escapeHtml(ord.handoverProofUrl)}" target="_blank" rel="noopener">🧾 ပြေစာကြည့်ရန်</a>` : ""}
                  </div>

                  ${
                    isPendingAuto && ord.autoReleaseAt
                      ? `<div class="status-badge courier" style="display:inline-block;margin-top:8px">⏱️ 1h Auto-Release: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></div>`
                      : ""
                  }
                  ${ord.complaintReason ? `<div class="error-text">Complain: ${escapeHtml(ord.complaintReason)}</div>` : ""}
                  ${ord.officialNote ? `<div class="muted" style="margin-top:8px">${escapeHtml(ord.officialNote)}</div>` : ""}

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
                          ${
                            isSeller && ord.status === "Escrow Held"
                              ? `
                                <button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(ord.id)}">📤 ပစ္စည်းအပ်မည်</button>
                                <button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">🚚 Delivery ကလာယူမည်</button>
                              `
                              : ""
                          }
                          ${
                            isSeller && ord.status === "Pickup Requested (Pending Courier)"
                              ? `<button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(ord.id)}">🧾 Code / ပြေစာ ဖြည့်ပြီး အပ်ပြီးကြောင်း တင်မည်</button>`
                              : ""
                          }
                          ${
                            (ord.status === "Pending Courier Verification" || isAutoDispatched) && !isUnavailable
                              ? `
                                <button type="button" class="mini-react-btn" data-mark-delivered="${escapeHtml(ord.id)}">📦 Delivery ပို့ပြီးကြောင်း တင်ပြမည်</button>
                                <button type="button" class="mini-react-btn active" data-bmk-confirm="${escapeHtml(ord.id)}">🏛️ BMK Confirm & Release (0.1% Fee)</button>
                              `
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
                        `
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

function openCallModal(thread, mode) {
  if (callTimerInterval) {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
  }
  const isVideo = mode === "video";
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isVideo ? "📹 Video Call" : "📞 Audio Call";
  document.getElementById("modalBody").innerHTML = `
    <div style="text-align:center;padding:18px 8px">
      <div style="position:relative;display:inline-block;margin-bottom:12px">
        <img src="${escapeHtml(resolveMediaUrl(thread.avatar || DEFAULT_AVATAR))}" alt="${escapeHtml(thread.name)}" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid #1877f2" />
        ${isVideo ? `<span style="position:absolute;right:0;bottom:0;background:#1877f2;color:#fff;font-size:11px;padding:3px 7px;border-radius:999px">CAM</span>` : ""}
      </div>
      <h3 style="margin:0">${escapeHtml(thread.name)}</h3>
      <div id="callStatusLabel" class="muted" style="margin-top:4px">${isVideo ? "Video ခေါ်ဆိုနေသည်..." : "Audio ခေါ်ဆိုနေသည်..."}</div>
      <div id="callDurationLabel" style="font-size:18px;font-weight:700;margin-top:8px">00:00</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px">
        <button type="button" id="toggleMuteCallBtn" class="btn btn-outline">🎤 Mute</button>
        ${isVideo ? `<button type="button" id="toggleCamCallBtn" class="btn btn-outline">📷 Camera Off</button>` : ""}
        <button type="button" id="endCallBtn" class="btn btn-primary" style="background:#dc2626;border-color:#dc2626">📵 ဖုန်းချမည်</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  let sec = 0;
  let muted = false;
  let camOff = false;
  const statusEl = document.getElementById("callStatusLabel");
  const durEl = document.getElementById("callDurationLabel");

  const ringTimeout = setTimeout(() => {
    if (statusEl) statusEl.textContent = isVideo ? "Video Call ချိတ်ဆက်ပြီး" : "Audio Call ချိတ်ဆက်ပြီး";
  }, 1200);

  callTimerInterval = setInterval(() => {
    sec += 1;
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    if (durEl) durEl.textContent = `${mm}:${ss}`;
  }, 1000);

  const muteBtn = document.getElementById("toggleMuteCallBtn");
  if (muteBtn) {
    muteBtn.onclick = () => {
      muted = !muted;
      muteBtn.textContent = muted ? "🔇 Unmute" : "🎤 Mute";
    };
  }
  const camBtn = document.getElementById("toggleCamCallBtn");
  if (camBtn) {
    camBtn.onclick = () => {
      camOff = !camOff;
      camBtn.textContent = camOff ? "📷 Camera On" : "📷 Camera Off";
    };
  }

  const endCall = () => {
    clearTimeout(ringTimeout);
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
    thread.messages.push({
      id: `m_call_${Date.now()}`,
      sender: session.name || "Me",
      text: `${isVideo ? "📹 Video call" : "📞 Audio call"} (${durEl ? durEl.textContent : "00:00"})`,
      me: true,
      time: formatDateTimeLabel(new Date().toISOString())
    });
    saveState();
    modal.classList.add("hidden");
    render();
  };

  document.getElementById("endCallBtn").onclick = endCall;
}

function renderChat() {
  if (!state.activeChatThreadId) {
    return `
      <div class="card" style="padding:8px 12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong style="font-size:16px">Chats</strong>
          <span class="muted">Messenger · Audio & Video Call</span>
        </div>
        ${state.chatThreads
          .map((t) => {
            const last = t.messages[t.messages.length - 1];
            return `
              <button type="button" class="fb-author-wrap" data-open-thread="${escapeHtml(t.id)}" style="width:100%;padding:10px 6px;border-bottom:1px solid var(--border, #e5e7eb);text-align:left">
                <div style="position:relative">
                  <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(t.avatar))}" alt="${escapeHtml(t.name)}" />
                  ${t.online ? `<span style="position:absolute;right:0;bottom:0;width:10px;height:10px;border-radius:50%;background:#22c55e;border:2px solid #fff"></span>` : ""}
                </div>
                <div style="flex:1;min-width:0">
                  <strong>${escapeHtml(t.name)}</strong>
                  <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(last ? last.text : "No messages yet")}</div>
                </div>
                <span class="muted" style="font-size:11px">${escapeHtml(last ? last.time : "")}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId) || state.chatThreads[0];
  return `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid #e5e7eb">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <button type="button" id="backToChatListBtn" class="btn btn-outline" style="padding:4px 10px">←</button>
          <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(thread.avatar))}" alt="${escapeHtml(thread.name)}" style="width:34px;height:34px" />
          <div style="min-width:0">
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${escapeHtml(thread.name)}</strong>
            <div class="muted" style="font-size:11px">${thread.online ? "Active now" : "Offline"}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button type="button" id="audioCallBtn" class="btn btn-outline" style="padding:6px 10px" title="Audio Call">📞</button>
          <button type="button" id="videoCallBtn" class="btn btn-accent" style="padding:6px 10px" title="Video Call">📹</button>
        </div>
      </div>
      <div style="padding:12px;min-height:240px;max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
        ${thread.messages
          .map(
            (m) => `
          <div style="display:flex;justify-content:${m.me ? "flex-end" : "flex-start"}">
            <div style="max-width:78%;padding:8px 12px;border-radius:18px;background:${m.me ? "#0084ff" : "#e4e6eb"};color:${m.me ? "#fff" : "#050505"};font-size:14px">
              ${escapeHtml(m.text)}
              <div style="font-size:10px;opacity:0.75;margin-top:3px;text-align:right">${escapeHtml(m.time || "")}</div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
      <div style="display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb">
        <input id="chatInput" class="input" style="margin-bottom:0;border-radius:20px" placeholder="Message..." autocomplete="off" />
        <button type="button" id="sendChatBtn" class="btn btn-primary" style="border-radius:20px">Send</button>
      </div>
    </div>
  `;
}

function renderNotificationsPage() {
  pruneExpiredNotifications(false);
  const disputeOrders = state.escrowOrders.filter((o) => o.status === "Dispute Review");
  const list = state.notifications || [];

  return `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">🔔 Notifications</h3>
        <div style="display:flex;gap:6px">
          <button type="button" id="markAllReadBtn" class="mini-react-btn">အားလုံးဖတ်ပြီးမှတ်မည်</button>
          <button type="button" id="clearNonFinanceNotifBtn" class="mini-react-btn">ပုံမှန် Noti ရှင်းမည်</button>
        </div>
      </div>
      <div class="muted" style="margin-top:6px;font-size:12px">
        ပုံမှန် Notification များကို မဖျက်ဘဲထားလျှင် <strong>၁ လ (၃၀ ရက်) ကြာလျှင် အလိုလိုပျက်မည်</strong>။ <strong>ငွေစာရင်း Notification များ</strong>မှာမူ အမြဲရှိနေပြီး ကိုယ်တိုင်ဖျက်မှသာ ပျက်မည်။
      </div>
    </div>
    ${
      disputeOrders.length
        ? `<div class="card" style="border-color:#dc2626"><strong>⚠️ Dispute Review (${disputeOrders.length})</strong>${disputeOrders.map((o) => `<div class="muted" style="margin-top:6px">${escapeHtml(o.title)} · ${escapeHtml(o.complaintReason)}</div>`).join("")}</div>`
        : ""
    }
    ${
      list
        .map(
          (n) => `
        <div class="card" style="border-left:${n.isFinance ? "4px solid #16a34a" : n.unread ? "4px solid #1877f2" : "1px solid #e5e7eb"}">
          <div class="card-row" style="align-items:flex-start;gap:8px">
            <button type="button" data-open-notif="${escapeHtml(n.id)}" style="flex:1;background:none;border:none;padding:0;text-align:left;cursor:pointer;color:inherit">
              <div style="font-size:14px;font-weight:${n.unread ? "600" : "400"}">
                ${n.isFinance ? `<span class="status-badge done" style="margin-right:6px">💰 ငွေစာရင်း</span>` : ""}
                ${escapeHtml(n.text)}
              </div>
              <div class="muted" style="margin-top:4px">🕒 ${escapeHtml(n.time)} · နှိပ်၍ သက်ဆိုင်ရာ စာမျက်နှာသို့ သွားမည် →</div>
            </button>
            <button type="button" class="mini-react-btn" data-delete-notif="${escapeHtml(n.id)}" title="ဖျက်မည်">🗑️</button>
          </div>
        </div>
      `
        )
        .join("") || `<div class="card muted">Notification မရှိသေးပါ။</div>`
    }
  `;
}

function renderBankPage() {
  const now = Date.now();
  const lastTopup = Number(state.lastDemoTopupAt || 0);
  const remCooldownMs = Math.max(0, lastTopup + DEMO_TOPUP_COOLDOWN_MS - now);
  const canDemoTopup = remCooldownMs === 0;
  const appFee = Number(state.bmkPlatformFeeMMK || 0);
  const deliveryFee = Number(state.deliveryFeeCollectedMMK || 0);

  return `
    <div class="card" style="border-left:4px solid #d97706">
      <div style="font-size:13px;line-height:1.6;font-weight:600;color:#b45309">
        ⚠️ ငွေသားအစစ်ဖြင့် တရားဝင်သုံးစွဲနိုင်ရန် လျှောက်ထားဆဲဖြစ်သည်။ ယခုငွေများမှာ App အတွင်းသာ သုံးနိုင်သည်၊ ငွေသားအစစ်မဟုတ်ပါ။
      </div>
    </div>

    <div class="card">
      <h3 style="margin:0 0 10px">🏦 ဘဏ်စာမျက်နှာ (BMK Bank)</h3>
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">လက်ကျန်ငွေ (Available)</span><strong>${formatMMK(state.availableMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">ရောင်းရငွေ (Seller Earnings)</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
        <div class="checkout-row"><span class="muted">App ဝန်ဆောင်ခ (0.1% Fee)</span><strong>${formatMMK(appFee)}</strong></div>
        <div class="checkout-row"><span class="muted">Delivery ဝန်ဆောင်ခ</span><strong>${formatMMK(deliveryFee)}</strong></div>
      </div>
      <div class="muted" style="margin-top:8px;font-size:12px">
        Reserved Bid: ${formatMMK(state.reservedMMK)} · Escrow Held: ${formatMMK(state.escrowMMK)}
      </div>
    </div>

    <div class="card">
      <strong>📥 ငွေသွင်းရန် (Deposit)</strong>
      <div class="muted" style="margin-top:4px;font-size:12px">
        ယခု ငွေသားအစစ် အသုံးမပြုနိုင်သေးမီ <strong>၁ ရက်ကို ၅၀,၀၀၀ MMK (၁ ကြိမ်)</strong> သာ သွင်းနိုင်ပြီး ပြီးပါက <strong>၂၄ နာရီ</strong> ပြန်စောင့်ရမည်။
      </div>
      <div style="margin-top:10px">
        <button type="button" id="demoTopup50kBtn" class="btn btn-primary" style="width:100%" ${canDemoTopup ? "" : "disabled"}>
          ${canDemoTopup ? "➕ Demo ငွေသွင်းရန် (၅၀,၀၀၀ MMK · ၁ ရက် ၁ ကြိမ်)" : `⏳ ၂၄ နာရီ စောင့်ရန် (${formatCountdown(lastTopup + DEMO_TOPUP_COOLDOWN_MS)})`}
        </button>
      </div>

      <div style="margin-top:14px;padding-top:12px;border-top:1px dashed #d1d5db;opacity:0.65">
        <div class="muted" style="margin-bottom:8px;font-size:12px">🔒 KPay ဖြင့် ငွေသွင်းရန် (လက်ရှိတွင် သုံးမရနိုင်သေးပါ)</div>
        <input id="depositKpayPhone" class="input" placeholder="KPay ဘဏ်နံပါတ် / ဖုန်းနံပါတ်" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositKpayPass" type="password" class="input" placeholder="KPay Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositAmount" type="number" class="input" placeholder="ငွေသွင်းပမာဏ (MMK)" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <input id="depositBmkPass" type="password" class="input" placeholder="BMK App အကောင့် Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
        <button type="button" id="realDepositBtn" class="btn btn-outline" style="width:100%" disabled>KPay ဖြင့် ငွေသွင်းမည် (မရနိုင်သေးပါ)</button>
      </div>
    </div>

    <div class="card" style="opacity:0.65">
      <strong>📤 ငွေထုတ်ရန် (Withdraw)</strong>
      <div class="muted" style="margin-top:4px;margin-bottom:10px;font-size:12px">
        🔒 လက်ရှိတွင် ငွေထုတ်ယူမှုကို သုံးမရနိုင်သေးပါ။
      </div>
      <input id="withdrawKpayPhone" class="input" placeholder="KPay အကောင့်နံပါတ်" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawKpayPass" type="password" class="input" placeholder="KPay Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawAmount" type="number" class="input" placeholder="ထုတ်မည့် ပမာဏ (MMK)" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <input id="withdrawBmkPass" type="password" class="input" placeholder="BMK App အကောင့် Password" ${REAL_CASH_ENABLED ? "" : "disabled"} />
      <button type="button" id="realWithdrawBtn" class="btn btn-outline" style="width:100%" disabled>ငွေထုတ်မည် (လက်ရှိ သုံးမရနိုင်သေးပါ)</button>
    </div>
  `;
}
