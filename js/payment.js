function releaseEscrowToSeller(ord, noteText) {
  if (!ord || ord.status === "Released" || ord.status === "Refunded") return false;
  const me = session.name || "Demo Member";
  const amount = Number(ord.price || 0);

  state.escrowMMK = Math.max(0, (state.escrowMMK || 0) - amount);
  if (ord.seller === me) {
    state.availableMMK = (state.availableMMK || 0) + amount;
  }

  ord.status = "Released";
  ord.autoReleaseAt = null;
  ord.officialNote = noteText || "Escrow ငွေကို ရောင်းသူထံ လွှဲပြောင်းပြီးပါပြီ။";

  pushNotification(
    `✅ Escrow Released: "${ord.title}" အတွက် ${formatMMK(amount)} ကို ${ord.seller} ထံ လွှဲပြောင်းပြီးပါပြီ။`,
    "bank",
    ord.id,
    true
  );
  return true;
}

function processSellerHandoverTimeouts(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  (state.escrowOrders || []).forEach((ord) => {
    if (
      ord.status === "Escrow Held" &&
      !ord.handoverAt &&
      ord.sellerHandoverDeadlineAt &&
      now >= new Date(ord.sellerHandoverDeadlineAt).getTime()
    ) {
      ord.status = "Dispute Review";
      ord.officialNote = "ရောင်းသူ ၂၄ နာရီအတွင်း Delivery မအပ်သဖြင့် BMK Official Office က စစ်ဆေးနေပါသည်။";
      changed = true;
    }
  });

  if (changed) {
    saveState();
    if (shouldRender && typeof render === "function") render();
  }
}

function processAutoReleases(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  (state.escrowOrders || []).forEach((ord) => {
    if (
      ord.status === "Delivered Pending Auto-Release" &&
      ord.autoReleaseAt &&
      now >= new Date(ord.autoReleaseAt).getTime()
    ) {
      if (
        releaseEscrowToSeller(
          ord,
          "၁ နာရီအတွင်း ဝယ်သူက Complain မတက်သဖြင့် Escrow အလိုလျောက် လွှဲပြောင်းပြီးပါပြီ။"
        )
      ) {
        changed = true;
      }
    }
  });

  if (changed) {
    saveState();
    if (shouldRender && typeof render === "function") render();
  }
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

function renderDeliveryPage() {
  const me = session.name || "Demo Member";
  const orders = state.escrowOrders || [];

  const ordersHtml = orders.length
    ? orders
        .map((ord) => {
          const isSeller = ord.seller === me;
          const isBuyer = ord.buyer === me;
          const canReleaseOrRefund =
            ord.status !== "Released" && ord.status !== "Refunded";

          return `
          <div class="card">
            <div class="card-row">
              <div>
                <strong>${escapeHtml(ord.emoji || "📦")} ${escapeHtml(ord.title)}</strong>
                <div class="muted">Buyer: ${escapeHtml(ord.buyer)} · Seller: ${escapeHtml(ord.seller)} · <span class="price">${formatMMK(ord.price)}</span></div>
                <div class="muted" style="font-size:12px">Route: ${escapeHtml(ord.pickupLabel || "BMK Office")} → ${escapeHtml(ord.dropoffLabel || "Buyer")}</div>
                <div class="muted" style="font-size:12px">${escapeHtml(ord.officialNote || "")}</div>
                ${
                  ord.status === "Escrow Held" && ord.sellerHandoverDeadlineAt
                    ? `<div class="muted" style="font-size:11px">⏳ Seller Handover Timer: <span data-handover-timer="${escapeHtml(ord.id)}">${formatCountdown(ord.sellerHandoverDeadlineAt)}</span></div>`
                    : ""
                }
                ${
                  ord.status === "Delivered Pending Auto-Release" && ord.autoReleaseAt
                    ? `<div class="muted" style="font-size:11px">⏱️ Auto-Release Timer: <span data-countdown-id="${escapeHtml(ord.id)}">${formatCountdown(ord.autoReleaseAt)}</span></div>`
                    : ""
                }
              </div>
              <span class="status-badge ${ord.status === "Released" ? "done" : ord.status === "Dispute Review" || ord.status === "Refunded" ? "dispute" : "courier"}">${escapeHtml(ord.status)}</span>
            </div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              ${
                isSeller && ord.status === "Escrow Held"
                  ? `
                    <button type="button" class="btn btn-primary" data-seller-handover="${escapeHtml(ord.id)}">Handover Delivery</button>
                    <button type="button" class="btn btn-soft" data-seller-pickup-direct="${escapeHtml(ord.id)}">Direct Pickup</button>
                  `
                  : ""
              }
              ${
                ord.handoverAt && !ord.courierDeliveredReported && canReleaseOrRefund
                  ? `<button type="button" class="btn btn-soft" data-mark-delivered="${escapeHtml(ord.id)}">Mark Delivered</button>`
                  : ""
              }
              ${
                isBuyer && ord.courierDeliveredReported && canReleaseOrRefund
                  ? `<button type="button" class="btn btn-primary" data-escrow-confirm="${escapeHtml(ord.id)}">Confirm Received</button>`
                  : ""
              }
              ${
                isBuyer && canReleaseOrRefund
                  ? `<button type="button" class="btn btn-soft" data-escrow-complain="${escapeHtml(ord.id)}">Complain</button>`
                  : ""
              }
              ${
                canReleaseOrRefund
                  ? `
                    <button type="button" class="mini-react-btn active" data-bmk-confirm="${escapeHtml(ord.id)}">BMK Confirm</button>
                    <button type="button" class="mini-react-btn" data-official-release="${escapeHtml(ord.id)}">Official Release</button>
                    <button type="button" class="mini-react-btn" data-official-refund="${escapeHtml(ord.id)}">Official Refund</button>
                  `
                  : ""
              }
            </div>
          </div>
        `;
        })
        .join("")
    : `<div class="card muted">Escrow / Delivery order မရှိသေးပါ။</div>`;

  return ordersHtml;
}

function renderBankPage() {
  const now = Date.now();
  const lastTopup = Number(state.lastDemoTopupAt || 0);
  const cooldownActive = Boolean(lastTopup && now < lastTopup + DEMO_TOPUP_COOLDOWN_MS);

  return `
    <div class="card wallet-banner">
      <div class="stat-box"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
      <div class="stat-box"><span class="muted">Escrow</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
    </div>
    <div class="card">
      <strong>🏦 BMK Wallet & Demo Top-up</strong>
      <div class="muted" style="margin:6px 0">၂၄ နာရီလျှင် ၁ ကြိမ် 50,000 MMK ထည့်နိုင်သည်။</div>
      <button type="button" id="demoTopup50kBtn" class="btn btn-primary" ${cooldownActive ? "disabled" : ""}>
        ${cooldownActive ? "Top-up Cooldown (24h)" : "+ Demo Top-up 50,000 MMK"}
      </button>
    </div>
  `;
}
