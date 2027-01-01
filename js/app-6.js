
function openCreatePostModal() {
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Post အသစ်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <label class="muted" style="display:block;margin-bottom:6px">ဖုန်းထဲမှ ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) ရွေးချယ်ပါ</label>
    <input id="newPostFile" type="file" accept="image/*,video/*" class="input" />
    <div id="newPostPreviewBox" class="hidden" style="margin-bottom:10px"></div>
    <input id="newPostCaption" class="input" placeholder="Caption / ပစ္စည်းအကြောင်းအရာ..." />
    <input id="newPostPrice" type="number" class="input" placeholder="ဈေးနှုန်း (MMK)" value="15000" />
    <input id="newPostCity" class="input" placeholder="မြို့ (ဥပမာ Yangon, Mandalay)" value="Yangon" />
    <div id="createPostError" class="error-text hidden"></div>
    <button type="button" id="submitPostBtn" class="btn btn-primary" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  const fileInput = document.getElementById("newPostFile");
  const previewBox = document.getElementById("newPostPreviewBox");
  const errEl = document.getElementById("createPostError");
  let tempPreviewUrl = "";

  fileInput.onchange = () => {
    errEl.classList.add("hidden");
    const file = fileInput.files && fileInput.files[0];
    if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
    tempPreviewUrl = "";
    previewBox.innerHTML = "";
    previewBox.classList.add("hidden");
    if (!file) return;

    tempPreviewUrl = URL.createObjectURL(file);
    previewBox.classList.remove("hidden");
    if (isVideoFile(file)) {
      previewBox.innerHTML = `<video src="${escapeHtml(tempPreviewUrl)}" controls playsinline style="width:100%;max-height:220px;border-radius:10px"></video>`;
    } else if (isImageFile(file)) {
      previewBox.innerHTML = `<img src="${escapeHtml(tempPreviewUrl)}" alt="Preview" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px" />`;
    }
  };

  document.getElementById("submitPostBtn").onclick = async () => {
    const file = fileInput.files && fileInput.files[0];
    const caption = document.getElementById("newPostCaption").value.trim();
    const price = Number(document.getElementById("newPostPrice").value || 0);
    const city = document.getElementById("newPostCity").value.trim() || "Myanmar";

    if (!caption || !file) {
      errEl.textContent = "Caption နဲ့ ဖုန်းထဲမှ ပုံ/ဗီဒီယို နှစ်ခုလုံး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const isVid = isVideoFile(file);
    const isImg = isImageFile(file);
    if (!isVid && !isImg) {
      errEl.textContent = "ပံ့ပိုးသော ပုံ သို့မဟုတ် ဗီဒီယို ဖိုင်ကိုသာ ရွေးချယ်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    let durationSec = 0;
    const blobCheckUrl = URL.createObjectURL(file);
    if (isVid) {
      const check = await checkVideoDuration(blobCheckUrl);
      URL.revokeObjectURL(blobCheckUrl);
      if (check.error) {
        errEl.textContent = "ဗီဒီယိုဖိုင်ကို စစ်ဆေးမရပါ။ အခြားဖိုင် ရွေးချယ်ပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      if (!check.ok) {
        errEl.textContent = "၃ မိနစ် (၁၈၀ စက္ကန့်) ထက် ပိုရှည်သော Video ကို လုံးဝတင်ခွင့်မပြုပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      durationSec = Math.round(check.duration);
    } else {
      URL.revokeObjectURL(blobCheckUrl);
    }

    const mediaKey = await prepareLocalMedia(file);
    const type = isVid ? "video" : "photo";
    const author = session.name || "Demo Member";
    const nowIso = new Date().toISOString();
    const postId = `p_${Date.now()}`;

    state.posts.unshift({
      id: postId,
      type,
      seller: author,
      time: formatDateTimeLabel(nowIso),
      createdAt: nowIso,
      privacy: "Public",
      audience: "public",
      city,
      category: "Stock",
      captionMy: caption,
      captionEn: caption,
      price,
      durationSec,
      mediaUrl: mediaKey,
      mediaEmoji: type === "video" ? "🎥" : "🖼️",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });

    state.warehouse.unshift(
      normalizeWarehouseItem(
        {
          id: `stk_${postId}`,
          postId,
          orderId: "",
          title: caption,
          price,
          emoji: type === "video" ? "🎥" : "📦",
          mediaUrl: mediaKey,
          seller: author,
          city,
          category: "Stock",
          folder: "Stock",
          lockedAction: null,
          status: "Stock (On Sale)",
          purchasedAt: nowIso
        },
        0
      )
    );

    if (tempPreviewUrl) URL.revokeObjectURL(tempPreviewUrl);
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
  document.getElementById("modalTitle").textContent = "Escrow ဖြင့် ဝယ်ယူမှု အတည်ပြုရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(titleText)}</strong></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ</span><span>${escapeHtml(post.seller)} (${escapeHtml(post.city)})</span></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ ဝန်ဆောင်ခ (0.1%)</span><span>${formatMMK(sellerFeePreview)}</span></div>
      <div class="checkout-row"><span class="muted">BMK ရုံး ထိန်းသိမ်းခ (0.1%)</span><span>${formatMMK(storageFeePreview)}</span></div>
      <div class="checkout-total"><span>ပေးချေရမည့် ဈေးနှုန်း</span><span>${formatMMK(post.price)}</span></div>
    </div>
    <label class="muted" for="bankPassInput" style="display:block;margin-bottom:6px">ဘဏ်အကောင့် Password (Demo default: 123456)</label>
    <input id="bankPassInput" type="password" class="input" placeholder="Enter bank account password" autocomplete="off" />
    <div id="buyErrorText" class="error-text hidden"></div>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button type="button" id="cancelBuyBtn" class="btn btn-outline" style="flex:1">Cancel</button>
      <button type="button" id="confirmBuyBtn" class="btn btn-primary" style="flex:1">Escrow ဖြင့် ရှင်းမည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  document.getElementById("cancelBuyBtn").onclick = () => modal.classList.add("hidden");
  document.getElementById("confirmBuyBtn").onclick = () => {
    const pass = document.getElementById("bankPassInput").value;
    const errEl = document.getElementById("buyErrorText");
    if (pass !== state.bankPin) {
      errEl.textContent = "ဘဏ်အကောင့် password မှားနေပါတယ်။";
      errEl.classList.remove("hidden");
      return;
    }
    if (state.availableMMK < post.price) {
      errEl.textContent = "Demo balance မလုံလောက်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const nowMs = Date.now();
    const purchasedAt = new Date(nowMs).toISOString();
    const withdrawDeadline = new Date(nowMs + WITHDRAW_WINDOW_MS).toISOString();
    const orderId = `esc_${nowMs}`;
    const buyer = session.name || "Demo Member";
    const addr = getNormalizedAddress("buyer");

    state.availableMMK -= post.price;
    state.escrowMMK += post.price;
    post.sold = true;

    const stkIdx = state.warehouse.findIndex(
      (w) => (w.postId === post.id || w.id === `stk_${post.id}`) && w.folder === "Stock"
    );
    if (stkIdx >= 0) {
      state.warehouse[stkIdx] = {
        ...normalizeWarehouseItem(state.warehouse[stkIdx], stkIdx),
        orderId,
        folder: "Soldout",
        status: "Soldout (Pending Delivery)"
      };
    }

    state.soldArchive.unshift({
      id: `sold_${nowMs}`,
      postId: post.id,
      seller: post.seller,
      buyer,
      title: titleText,
      price: post.price,
      emoji: post.mediaEmoji || "📦",
      category: post.category || "General",
      soldAt: purchasedAt
    });

    state.escrowOrders.unshift({
      id: orderId,
      postId: post.id,
      buyer,
      seller: post.seller,
      title: titleText,
      price: post.price,
      emoji: post.mediaEmoji || "📦",
      category: post.category || "General",
      serviceable: hasSavedDeliveryAddress(addr) ? isDeliveryServiceable(addr) : true,
      pickupConfirmed: false,
      pickupLabel: `${post.seller} Pickup (${post.city || "Myanmar"})`,
      dropoffLabel: hasSavedDeliveryAddress(addr) ? formatAddressLine(addr) : "Warehouse / Pending Address",
      deliveryAddress: hasSavedDeliveryAddress(addr) ? { ...addr } : null,
      deliveryRoute: "BMK Office",
      courier: "",
      trackingCode: "",
      handoverProofUrl: "",
      pickupFeeMMK: 0,
      status: "Escrow Held",
      courierDeliveredReported: false,
      sellerHandoverDeadlineAt: new Date(nowMs + SELLER_HANDOVER_DEADLINE_MS).toISOString(),
      handoverAt: null,
      deliveredAt: null,
      autoReleaseAt: null,
      complaintReason: "",
      officialNote: "ရောင်းသူသည် ၂၄ နာရီအတွင်း Delivery အပ်ရမည်။ Delivery ဝန်ဆောင်ခကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်။",
      createdAt: purchasedAt
    });

    if (post.seller === buyer) {
      state.warehouse.unshift(
        normalizeWarehouseItem(
          {
            orderId,
            title: titleText,
            price: post.price,
            emoji: post.mediaEmoji || "📦",
            mediaUrl: post.mediaUrl || "",
            seller: post.seller,
            city: post.city,
            category: post.category || "General",
            folder: "",
            lockedAction: null,
            status: "In Warehouse",
            purchasedAt,
            withdrawDeadline
          },
          0
        )
      );
    }

    pushNotification(
      `⏳ "${titleText}" ကို ဝယ်ပြီးပါပြီ (${formatMMK(post.price)} Escrow)။ ရောင်းသူက ၂၄ နာရီအတွင်း Delivery မအပ်ရင် ငွေပြန်အမ်းပေးပါမည်။`,
      "bank",
      orderId,
      true
    );
    pushNotification(
      `📦 "${titleText}" ရောင်းထွက်သွားပါပြီ။ Warehouse ရှိ Soldout folder ထဲတွင် Delivery အပ်နိုင်ပါပြီ။`,
      "warehouse",
      orderId,
      false
    );

    if (activePostThreadId === post.id) activePostThreadId = null;
    if (looksLikePhone(state.search)) state.search = "";
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openSellerHandoverModal(orderId, defaultPickup = false) {
  const ord = state.escrowOrders.find((x) => x.id === orderId);
  if (!ord) return;
  const savedSellerAddr = getNormalizedAddress("seller");
  const pickupConfirmed = Boolean(ord.handoverMode === "pickup" && ord.pickupConfirmed);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Delivery သို့ ပစ္စည်းအပ်နှံရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(ord.title)}</strong></div>
      <div class="checkout-row"><span class="muted">ပို့ဆောင်မည့်နေရာ</span><strong>${escapeHtml(ord.dropoffLabel || ord.deliveryRoute || "BMK Office")}</strong></div>
      <div class="checkout-row"><span class="muted">Delivery ဝန်ဆောင်ခ</span><strong>BMK App သို့ တိုက်ရိုက်</strong></div>
    </div>
    <select id="handoverModeSelect" class="input">
      <option value="self" ${!defaultPickup && !pickupConfirmed ? "selected" : ""}>ကိုယ်တိုင်သွားအပ်မည်</option>
      <option value="pickup" ${defaultPickup || pickupConfirmed ? "selected" : ""}>Delivery ကလာယူမည် (Pickup Fee ${formatMMK(SELLER_PICKUP_FEE_MMK)})</option>
    </select>

    <div id="sellerPickupAddressSection" class="${defaultPickup || pickupConfirmed ? "" : "hidden"}" style="margin-bottom:10px">
      <div class="muted" style="margin-bottom:6px">📍 Delivery လာယူမည့် လိပ်စာ (တစ်ခါထည့် အမြဲသုံး · Edit)</div>
      <input id="spName" class="input" placeholder="အမည်" value="${escapeHtml(savedSellerAddr.recipientName)}" />
      <input id="spPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedSellerAddr.phone)}" />
      <input id="spCity" class="input" placeholder="မြို့" value="${escapeHtml(savedSellerAddr.city)}" />
      <input id="spTownship" class="input" placeholder="မြို့နယ်" value="${escapeHtml(savedSellerAddr.township)}" />
      <textarea id="spStreet" class="input" rows="2" placeholder="လိပ်စာအပြည့်အစုံ">${escapeHtml(savedSellerAddr.streetAddress)}</textarea>
      <div id="pickupCoverageStatus" class="muted" style="margin-bottom:8px"></div>
      <button type="button" id="confirmPickupAddrBtn" class="btn btn-accent" style="width:100%">Confirm Address</button>
    </div>

    <div id="selfHandoverSection" class="${defaultPickup && !pickupConfirmed ? "hidden" : ""}">
      <div class="muted" style="margin-bottom:6px">
        ${pickupConfirmed ? "✅ လိပ်စာအတည်ပြုပြီးပါပြီ။ Delivery က လာယူပြီး Code နှင့် ပြေစာပုံ ပေးပြီးမှ အောက်တွင်ဖြည့်၍ အပ်ပြီးကြောင်း နှိပ်ပါ။" : "Delivery ကိုယ်တိုင်အပ်ပြီး ရရှိသော အချက်အလက်များကို ဖြည့်ပါ။"}
      </div>
      <select id="handoverCourier" class="input">
        <option value="Exp Delivery">Exp Delivery</option>
        <option value="KEX Express">KEX Express</option>
        <option value="Flash Express">Flash Express</option>
        <option value="Royal Express">Royal Express</option>
      </select>
      <input id="handoverTracking" class="input" placeholder="Tracking / Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး)" value="${escapeHtml(ord.trackingCode || "")}" />
      <input id="handoverProof" class="input" placeholder="ပြေစာဓာတ်ပုံ Link / Proof URL" value="${escapeHtml(ord.handoverProofUrl || "")}" />
      <button type="button" id="submitSelfHandoverBtn" class="btn btn-primary" style="width:100%">အပ်နှံပြီးကြောင်း တင်မည်</button>
    </div>

    <div id="handoverErr" class="error-text hidden"></div>
  `;
  modal.classList.remove("hidden");

  const modeSelect = document.getElementById("handoverModeSelect");
  const pickupSec = document.getElementById("sellerPickupAddressSection");
  const selfSec = document.getElementById("selfHandoverSection");
  const errEl = document.getElementById("handoverErr");

  const refreshCoverage = () => {
    const testAddr = {
      city: document.getElementById("spCity")?.value.trim() || "",
      township: document.getElementById("spTownship")?.value.trim() || ""
    };
    const ok = isDeliveryServiceable(testAddr);
    const el = document.getElementById("pickupCoverageStatus");
    const btn = document.getElementById("confirmPickupAddrBtn");
    if (el) {
      el.textContent = ok
        ? "✅ Delivery ရောက်သောနေရာ — Confirm နှိပ်ပြီး လာယူရန် ညွှန်ကြားနိုင်သည်။"
        : "❌ Delivery မရောက်သောနေရာ — Confirm နှိပ်မရပါ။";
      el.style.color = ok ? "#16a34a" : "#dc2626";
    }
    if (btn) btn.disabled = !ok;
  };

  modeSelect.onchange = () => {
    const isPick = modeSelect.value === "pickup";
    pickupSec.classList.toggle("hidden", !isPick);
    selfSec.classList.toggle("hidden", isPick && !ord.pickupConfirmed);
    errEl.classList.add("hidden");
    if (isPick) refreshCoverage();
  };

  ["spCity", "spTownship"].forEach((id) => {
    const inp = document.getElementById(id);
    if (inp) inp.oninput = refreshCoverage;
  });
  if (defaultPickup || pickupConfirmed) refreshCoverage();

  const confirmPickupBtn = document.getElementById("confirmPickupAddrBtn");
  if (confirmPickupBtn) {
    confirmPickupBtn.onclick = () => {
      const pickupAddr = {
        recipientName: document.getElementById("spName").value.trim(),
        phone: document.getElementById("spPhone").value.trim(),
        city: document.getElementById("spCity").value.trim() || "Yangon",
        township: document.getElementById("spTownship").value.trim(),
        streetAddress: document.getElementById("spStreet").value.trim(),
        note: savedSellerAddr.note || ""
      };
      if (!pickupAddr.recipientName || !pickupAddr.phone || !pickupAddr.streetAddress) {
        errEl.textContent = "အမည်၊ ဖုန်းနံပါတ်နှင့် လိပ်စာအပြည့်အစုံ ထည့်ပေးပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      if (!isDeliveryServiceable(pickupAddr)) {
        errEl.textContent = "ဤလိပ်စာသို့ Delivery မရောက်သဖြင့် Confirm နှိပ်မရပါ။";
        errEl.classList.remove("hidden");
        return;
      }

      state.sellerPickupAddress = pickupAddr;
      ord.handoverMode = "pickup";
      ord.pickupConfirmed = true;
      ord.pickupFeeMMK = SELLER_PICKUP_FEE_MMK;
      ord.serviceable = true;
      ord.courier = "Exp Delivery (Pickup Requested)";
      ord.handoverAt = new Date().toISOString();
      ord.status = "Pickup Requested (Pending Courier)";
      ord.pickupLabel = `Seller Pickup (${formatAddressLine(pickupAddr)})`;
      ord.officialNote = `Delivery ကို ${formatAddressLine(pickupAddr)} မှ လာယူရန် ညွှန်ကြားပြီးပါပြီ။ လာယူပြီး Code နှင့် ပြေစာပုံ ရရှိမှ ဖြည့်၍ အပ်ပြီးကြောင်း တင်ပါ။`;
      pushNotification(
        `🚚 Delivery Pickup Instruction: "${ord.title}" ကို ${formatAddressLine(pickupAddr)} မှ လာယူရန် ညွှန်ကြားပြီးပါပြီ။`,
        "delivery",
        ord.id,
        false
      );
      saveState();

      selfSec.classList.remove("hidden");
      errEl.classList.add("hidden");
    };
  }

  const selfBtn = document.getElementById("submitSelfHandoverBtn");
  if (selfBtn) {
    selfBtn.onclick = () => {
      const courier = document.getElementById("handoverCourier").value;
      const tracking = document.getElementById("handoverTracking").value.trim();
      const proof = document.getElementById("handoverProof").value.trim();
      if (!tracking || tracking.length < 6 || !proof) {
        errEl.textContent = "Waybill နံပါတ် (အနည်းဆုံး ၆ လုံး) နှင့် ပြေစာဓာတ်ပုံ Proof နှစ်ခုလုံး ထည့်ပေးပါ။";
        errEl.classList.remove("hidden");
        return;
      }
      ord.serviceable = true;
      ord.courier = courier;
      ord.trackingCode = tracking;
      ord.handoverProofUrl = proof;
      ord.handoverAt = new Date().toISOString();
      ord.status = "Pending Courier Verification";
      ord.officialNote = `ရောင်းသူက ${courier} (${tracking}) သို့ အပ်နှံပြီးကြောင်း တင်ပြပြီးပါပြီ။`;
      saveState();
      modal.classList.add("hidden");
      render();
    };
  }
}

function openResellModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "အရောင်း Post အဖြစ် ပြန်တင်ရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="checkout-summary">
      <div class="checkout-row"><span class="muted">ဝယ်ရင်းဈေး</span><span>${formatMMK(item.price)}</span></div>
      <div class="checkout-row"><span class="muted">ရောင်းသူ ဝန်ဆောင်ခ</span><span>0.1% + Delivery</span></div>
    </div>
    <label class="muted">Caption (စိတ်ကြိုက်ပြင်နိုင်သည်)</label>
    <textarea id="resellCaptionInput" class="input" rows="3" placeholder="Caption ရေးပါ...">${escapeHtml(item.title)}</textarea>
    <label class="muted">ရောင်းမည့် ဈေးနှုန်း (MMK)</label>
    <input id="resellPriceInput" type="number" class="input" value="${item.price}" min="1000" step="500" />
    <label class="muted">ရောင်းချမည့် အုပ်စု</label>
    <select id="resellAudienceSelect" class="input">
      <option value="public">Public (အများပြည်သူသို့ ရောင်းမည်)</option>
      <option value="friend">Friend (မိတ်ဆွေများကိုသာ ရောင်းမည်)</option>
    </select>
    <div id="resellErr" class="error-text hidden"></div>
    <button type="button" id="confirmResellBtn" class="btn btn-accent" style="width:100%">တင်မည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("confirmResellBtn").onclick = () => {
    const customCaption = document.getElementById("resellCaptionInput").value.trim();
    const price = Number(document.getElementById("resellPriceInput").value || 0);
    const audience = document.getElementById("resellAudienceSelect").value;
    const errEl = document.getElementById("resellErr");
    if (!customCaption || !price || price <= 0) {
      errEl.textContent = "Caption နှင့် မှန်ကန်သော ရောင်းဈေး ထည့်ပေးပါ။";
      errEl.classList.remove("hidden");
      return;
    }

    const me = session.name || "Demo Member";
    const nowIso = new Date().toISOString();
    state.warehouse[idx] = { ...item, lockedAction: "resell", status: "Listed Resell" };
    state.boxDraftIds = state.boxDraftIds.filter((id) => id !== item.id);

    state.posts.unshift({
      id: `p_sale_${Date.now()}`,
      type: "photo",
      seller: me,
      time: formatDateTimeLabel(nowIso),
      createdAt: nowIso,
      privacy: audience === "friend" ? "Friends" : "Public",
      audience,
      city: item.city || "Yangon",
      category: item.category || "General",
      captionMy: customCaption,
      captionEn: customCaption,
      price,
      mediaUrl: item.mediaUrl || "",
      mediaEmoji: item.emoji || "📦",
      reactions: { like: 0, love: 0, haha: 0, angry: 0 },
      comments: [],
      shares: 0
    });

    saveState();
    modal.classList.add("hidden");
    accountSubTab = "posts";
    state.tab = "account";
    render();
  };
}
