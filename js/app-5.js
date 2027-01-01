
function renderSettingsPage() {
  const otpActive = state.pendingOtpCode && Date.now() < Number(state.pendingOtpExpiresAt || 0);
  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <button type="button" id="backToAccountFromSettings" class="btn btn-outline">←</button>
        <h3 style="margin:0">⚙️ Settings & Privacy</h3>
      </div>
      <div class="muted">Account & App Preferences</div>
    </div>

    <div class="card">
      <strong>Preferences</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <button type="button" id="toggleDarkBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌓 Dark Mode / Light Mode</span><strong>${state.dark ? "Dark (အမဲ)" : "Light (အဖြူ)"}</strong>
        </button>
        <button type="button" id="toggleLangBtn" class="btn btn-outline" style="justify-content:space-between;display:flex">
          <span>🌐 Language</span><strong>${state.lang === "my" ? "မြန်မာ (MY)" : "English (EN)"}</strong>
        </button>
      </div>
    </div>

    <div class="card">
      <strong>Password & Security (OTP)</strong>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
        <input id="oldPassInput" type="password" class="input" placeholder="လက်ရှိ Password" style="margin-bottom:0" />
        <input id="newPassInput" type="password" class="input" placeholder="Password အသစ် (၆ လုံးနှင့်အထက်)" style="margin-bottom:0" />
        <div style="display:flex;gap:8px">
          <button type="button" id="sendOtpBtn" class="btn btn-outline" style="flex:1">📩 OTP တောင်းမည်</button>
          <span class="muted" style="align-self:center;font-size:12px">${otpActive ? `Demo OTP: <strong>${escapeHtml(state.pendingOtpCode)}</strong>` : "OTP မတောင်းရသေး"}</span>
        </div>
        <input id="otpInput" class="input" placeholder="OTP ၆ လုံး ထည့်ပါ" style="margin-bottom:0" />
        <button type="button" id="changePassBtn" class="btn btn-accent">OTP ဖြင့် Password ပြောင်းမည်</button>
      </div>
    </div>

    <div class="card">
      <strong>Session</strong>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button type="button" id="logoutBtn" class="btn btn-primary" style="flex:1">Log out</button>
      </div>
    </div>
  `;
}

function renderAccount() {
  const me = session.name || "Demo Member";
  const myPosts = state.posts.filter((p) => p.seller === me && !p.sold);
  const mySold = state.soldArchive.filter((s) => s.seller === me);
  const savedPosts = state.posts.filter((p) => state.savedIds.includes(p.id));
  const myFriends = state.friendsList || [];
  const myInfo = getSellerInfo(me);
  const pm = state.profileMeta || emptyProfileMeta();
  const ps = state.privacySettings || emptyPrivacySettings();
  const savedAddr = getNormalizedAddress("buyer");
  const sellerAddr = getNormalizedAddress("seller");

  const coverUrl = resolveMediaUrl(pm.coverUrl);
  const avatarUrl = resolveMediaUrl(myInfo.avatarUrl);

  const coverHtml = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="Cover" style="width:100%;height:100%;object-fit:cover;display:block" />`
    : `<div style="width:100%;height:100%;background:linear-gradient(135deg,#1877f2,#42b72a)"></div>`;

  return `
    <div class="card" style="padding:0;overflow:visible;position:relative">
      <div
        id="coverPhotoTrigger"
        role="button"
        tabindex="0"
        title="Cover ပုံကို နှိပ်၍ စီမံရန်"
        style="position:relative;z-index:1;height:132px;overflow:hidden;border-radius:12px 12px 0 0;cursor:pointer"
      >
        ${coverHtml}
        <span style="position:absolute;right:10px;bottom:10px;z-index:2;background:rgba(0,0,0,0.62);color:#fff;font-size:11px;padding:4px 8px;border-radius:999px">
          🖼️ Cover
        </span>
      </div>

      <div style="padding:0 16px 16px;position:relative;z-index:2">
        <div style="display:flex;align-items:center;gap:12px;margin-top:-42px;position:relative;z-index:4">
          <div
            id="avatarPhotoTrigger"
            role="button"
            tabindex="0"
            title="Profile ပုံကို နှိပ်၍ စီမံရန်"
            style="position:relative;z-index:5;width:84px;height:84px;border-radius:50%;border:3px solid #fff;overflow:hidden;background:#e5e7eb;cursor:pointer;flex-shrink:0"
          >
            <img src="${escapeHtml(avatarUrl)}" alt="Profile" style="width:100%;height:100%;object-fit:cover;display:block" />
            <span style="position:absolute;right:2px;bottom:2px;background:rgba(0,0,0,0.72);color:#fff;font-size:10px;padding:2px 5px;border-radius:999px">📷</span>
          </div>
          <div style="padding-top:42px;position:relative;z-index:4">
            <h3 style="margin:0">${escapeHtml(me)}</h3>
          </div>
        </div>

        <div style="margin-top:12px">
          <textarea id="inlineBioInput" class="input" rows="2" style="margin-bottom:6px" placeholder="Bio ကို ကိုယ်တိုင်စိတ်ကြိုက် ရေးသားပါ...">${escapeHtml(pm.bio || "")}</textarea>
          <div style="display:flex;justify-content:flex-end">
            <button type="button" id="saveInlineBioBtn" class="btn btn-outline" style="padding:6px 12px">💾 Bio သိမ်းမည်</button>
          </div>
        </div>

        <div class="muted" style="font-size:12px;line-height:1.6;margin-top:6px">
          ${pm.work ? `💼 ${escapeHtml(pm.work)}<br>` : ""}
          ${pm.education ? `🎓 ${escapeHtml(pm.education)}<br>` : ""}
          ${pm.livesIn ? `🏠 Lives in ${escapeHtml(pm.livesIn)}<br>` : ""}
          ${pm.relationship ? `❤️ ${escapeHtml(pm.relationship)}<br>` : ""}
          ${pm.birthday ? `🎂 ${escapeHtml(pm.birthday)}` : ""}
        </div>

        <div class="checkout-summary" style="margin-top:10px">
          <div class="checkout-row">
            <span class="muted">ဝင်ငွေ / လက်ကျန်ငွေ Privacy</span>
            <button type="button" class="mini-react-btn" data-open-privacy="earningsAndBalance">${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
          </div>
          <div class="checkout-row">
            <span class="muted">Friend List Privacy</span>
            <button type="button" class="mini-react-btn" data-open-privacy="friendsList">${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
          </div>
        </div>

        <div class="price" style="margin-top:8px">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div>
        <div class="muted">Available Balance: ${formatMMK(state.availableMMK)} · BMK Fees & Delivery: ${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</div>
        <div class="muted" style="margin-top:8px">📍 Buyer Delivery Address: ${escapeHtml(hasSavedDeliveryAddress(savedAddr) ? formatAddressLine(savedAddr) : "မထည့်ရသေးပါ")}</div>
        <div class="muted" style="margin-top:4px">📦 Seller Pickup Address: ${escapeHtml(hasSavedDeliveryAddress(sellerAddr) ? formatAddressLine(sellerAddr) : "မထည့်ရသေးပါ")}</div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" id="accountCreatePostBtn" class="btn btn-primary">+ Post တင်ရန်</button>
          <button type="button" id="editFbProfileBtn" class="btn btn-outline">✏️ Edit Profile</button>
          <button type="button" id="openSettingsPageBtn" class="btn btn-outline">⚙️ Settings</button>
          <button type="button" id="editAccountAddressBtn" class="btn btn-outline">Edit Buyer Address</button>
          <button type="button" id="editSellerPickupAddressBtn" class="btn btn-outline">Edit Seller Pickup</button>
        </div>
      </div>
    </div>

    <div class="chips">
      <button type="button" class="chip ${accountSubTab === "posts" ? "active" : ""}" data-acc-sub="posts">Posts (${myPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "friends" ? "active" : ""}" data-acc-sub="friends">Friends (${myFriends.length}) · ${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
      <button type="button" class="chip ${accountSubTab === "sold" ? "active" : ""}" data-acc-sub="sold">Sold (${mySold.length})</button>
      <button type="button" class="chip ${accountSubTab === "saved" ? "active" : ""}" data-acc-sub="saved">Saved (${savedPosts.length})</button>
      <button type="button" class="chip ${accountSubTab === "wallet" ? "active" : ""}" data-acc-sub="wallet">Wallet · ${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
    </div>

    ${
      accountSubTab === "wallet"
        ? `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong>ဝင်ငွေ & လက်ကျန်ငွေ</strong>
              <button type="button" class="mini-react-btn" data-open-privacy="earningsAndBalance">${escapeHtml(formatPrivacyBadge(ps.earningsAndBalance, ps.customFriends))}</button>
            </div>
            <div class="checkout-row"><span class="muted">Available</span><strong>${formatMMK(state.availableMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Reserved Bid</span><strong>${formatMMK(state.reservedMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
            <div class="checkout-row"><span class="muted">Seller Earnings</span><strong>${formatMMK(state.sellerWalletMMK)}</strong></div>
            <div class="checkout-total"><span>BMK Fees & Delivery</span><span>${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</span></div>
          </div>
        `
        : accountSubTab === "friends"
          ? `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>👥 Friend List (${myFriends.length})</strong>
                <button type="button" class="mini-react-btn" data-open-privacy="friendsList">${escapeHtml(formatPrivacyBadge(ps.friendsList, ps.customFriends))}</button>
              </div>
              ${
                myFriends
                  .map((fname) => {
                    const finfo = getSellerInfo(fname);
                    return `
                      <div class="card-row" style="margin-top:10px;padding-bottom:8px;border-bottom:1px solid #e5e7eb">
                        <button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(fname)}" style="padding:0">
                          <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(finfo.avatarUrl))}" alt="${escapeHtml(fname)}" />
                          <div>
                            <strong>${escapeHtml(fname)}</strong>
                            <div class="muted">${escapeHtml(finfo.city)}</div>
                          </div>
                        </button>
                        <span class="status-badge done">Friend</span>
                      </div>
                    `;
                  })
                  .join("") || `<div class="muted" style="margin-top:6px">Friend မရှိသေးပါ။</div>`
              }
            </div>
          `
          : accountSubTab === "sold"
            ? `<div class="card"><strong>Sold Items (${mySold.length})</strong>${mySold.map((s) => `<div class="sold-archive-row"><div><strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong><div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateTimeLabel(s.soldAt))}</div></div><span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span></div>`).join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`}</div>`
            : accountSubTab === "saved"
              ? `<div>${savedPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: true })).join("") || `<div class="card muted">Save နှိပ်ထားတဲ့ Post မရှိသေးပါ။</div>`}</div>`
              : `<div>${myPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: false })).join("") || `<div class="card muted">တင်ထားတဲ့ Post မရှိသေးပါ။</div>`}</div>`
    }
  `;
}

function render() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);
  applyShellPrefs();
  const container = document.getElementById("screenContainer");
  if (!container) return;
  const views = {
    home: renderHome,
    warehouse: renderWarehouse,
    delivery: renderDeliveryPage,
    auction: renderAuction,
    chat: renderChat,
    notifications: renderNotificationsPage,
    bank: renderBankPage,
    settings: renderSettingsPage,
    account: renderAccount
  };
  container.innerHTML = (views[state.tab] || renderHome)();
  bindScreenEvents();
}

function openPrivacyModal(fieldKey) {
  const ps = state.privacySettings || emptyPrivacySettings();
  const currentMode = ps[fieldKey] || "onlyme";
  const currentCustom = new Set(ps.customFriends || []);
  const candidates = [...new Set([...(state.friendsList || []), ...(state.followedSellers || []), "BMK Official", "Ko Kyaw Shop"])];

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent =
    fieldKey === "earningsAndBalance" ? "ဝင်ငွေ / လက်ကျန်ငွေ Privacy ရွေးရန်" : "Friend List Privacy ရွေးရန်";

  document.getElementById("modalBody").innerHTML = `
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
      ${["onlyme", "public", "friend", "custom"]
        .map(
          (mode) => `
          <label class="card-row" style="padding:10px;border:1px solid #d1d5db;border-radius:10px;cursor:pointer">
            <span><strong>${escapeHtml(PRIVACY_LABELS[mode])}</strong></span>
            <input type="radio" name="privacyModeRadio" value="${mode}" ${currentMode === mode ? "checked" : ""} />
          </label>
        `
        )
        .join("")}
    </div>
    <div id="customFriendsBox" class="${currentMode === "custom" ? "" : "hidden"}" style="margin-bottom:12px">
      <div class="muted" style="margin-bottom:6px">Custom ကြည့်ခွင့်ရှိသူများ ရွေးပါ:</div>
      ${candidates
        .map(
          (name) => `
          <label class="card-row" style="padding:6px 4px;cursor:pointer">
            <span>${escapeHtml(name)}</span>
            <input type="checkbox" class="custom-friend-chk" value="${escapeHtml(name)}" ${currentCustom.has(name) ? "checked" : ""} />
          </label>
        `
        )
        .join("")}
    </div>
    <button type="button" id="savePrivacyBtn" class="btn btn-primary" style="width:100%">သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");

  const customBox = document.getElementById("customFriendsBox");
  document.querySelectorAll('input[name="privacyModeRadio"]').forEach((radio) => {
    radio.onchange = () => customBox.classList.toggle("hidden", radio.value !== "custom");
  });

  document.getElementById("savePrivacyBtn").onclick = () => {
    const selectedMode =
      document.querySelector('input[name="privacyModeRadio"]:checked')?.value || "onlyme";
    const selectedCustom = [...document.querySelectorAll(".custom-friend-chk:checked")].map((el) => el.value);
    state.privacySettings = {
      ...emptyPrivacySettings(),
      ...(state.privacySettings || {}),
      [fieldKey]: selectedMode,
      customFriends: selectedCustom
    };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openMediaActionModal(kind) {
  const me = session.name || "Demo Member";
  const info = getSellerInfo(me);
  const pm = state.profileMeta || emptyProfileMeta();
  const isAvatar = kind === "avatar";
  const currentUrl = resolveMediaUrl(isAvatar ? info.avatarUrl : pm.coverUrl);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isAvatar ? "Profile ပုံ စီမံရန်" : "Cover ပုံ စီမံရန်";
  document.getElementById("modalBody").innerHTML = `
    <div style="margin-bottom:12px;text-align:center">
      ${
        currentUrl
          ? `<img src="${escapeHtml(currentUrl)}" alt="Preview" style="max-height:190px;width:${isAvatar ? "130px" : "100%"};${isAvatar ? "border-radius:50%" : "border-radius:10px"};object-fit:cover;display:inline-block" />`
          : `<div class="muted" style="padding:24px">ပုံ မရှိသေးပါ။</div>`
      }
    </div>
    <input id="mediaPickerInput" type="file" accept="image/*" class="hidden" />
    <div id="mediaActionErr" class="error-text hidden" style="margin-bottom:8px"></div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" id="uploadNewMediaBtn" class="btn btn-primary">📤 အသစ်တင်မည် (ဖုန်းထဲမှ ပုံသာ)</button>
      <button type="button" id="saveMediaToDeviceBtn" class="btn btn-accent" ${currentUrl ? "" : "disabled"}>📥 ဖုန်းထဲကို သိမ်းမည်</button>
      <button type="button" id="deleteMediaBtn" class="btn btn-outline" ${currentUrl ? "" : "disabled"}>🗑️ ဖျက်မည်</button>
    </div>
  `;
  modal.classList.remove("hidden");

  const fileInput = document.getElementById("mediaPickerInput");
  const errEl = document.getElementById("mediaActionErr");

  document.getElementById("uploadNewMediaBtn").onclick = () => {
    errEl.classList.add("hidden");
    fileInput.value = "";
    fileInput.click();
  };

  fileInput.onchange = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (isVideoFile(file) || !isImageFile(file)) {
      errEl.textContent = "Profile နဲ့ Cover အတွက် Video တင်လို့မရပါ။ ဓာတ်ပုံ (Image) သာ ရွေးချယ်ပါ။";
      errEl.classList.remove("hidden");
      return;
    }
    const mediaKey = await prepareLocalMedia(file);
    if (isAvatar) {
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), avatarUrl: mediaKey };
    } else {
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), coverUrl: mediaKey };
    }
    saveState();
    modal.classList.add("hidden");
    render();
  };

  document.getElementById("saveMediaToDeviceBtn").onclick = async () => {
    if (!currentUrl) return;
    const filename = `${isAvatar ? "bmk-profile" : "bmk-cover"}.jpg`;
    try {
      const res = await fetch(currentUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(currentUrl, "_blank", "noopener");
    }
  };

  document.getElementById("deleteMediaBtn").onclick = () => {
    if (isAvatar) {
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), avatarUrl: DEFAULT_AVATAR };
    } else {
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), coverUrl: "" };
    }
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openFbProfileModal() {
  const pm = state.profileMeta || emptyProfileMeta();
  const ps = state.privacySettings || emptyPrivacySettings();
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Edit Profile";
  document.getElementById("modalBody").innerHTML = `
    <textarea id="pfBio" class="input" rows="2" placeholder="Bio / အကြောင်းအရာ">${escapeHtml(pm.bio || "")}</textarea>
    <input id="pfWork" class="input" placeholder="အလုပ်အကိုင် (Work)" value="${escapeHtml(pm.work || "")}" />
    <input id="pfEdu" class="input" placeholder="ပညာရေး (Education)" value="${escapeHtml(pm.education || "")}" />
    <input id="pfCity" class="input" placeholder="နေထိုင်ရာမြို့ (Lives in)" value="${escapeHtml(pm.livesIn || "")}" />
    <input id="pfRel" class="input" placeholder="Relationship Status" value="${escapeHtml(pm.relationship || "")}" />
    <input id="pfBday" class="input" placeholder="Birthday" value="${escapeHtml(pm.birthday || "")}" />
    <label class="muted">ဝင်ငွေ / လက်ကျန်ငွေ Privacy</label>
    <select id="pfEarningsPrivacy" class="input">
      ${["onlyme", "public", "friend", "custom"].map((m) => `<option value="${m}" ${ps.earningsAndBalance === m ? "selected" : ""}>${PRIVACY_LABELS[m]}</option>`).join("")}
    </select>
    <label class="muted">Friend List Privacy</label>
    <select id="pfFriendsPrivacy" class="input">
      ${["onlyme", "public", "friend", "custom"].map((m) => `<option value="${m}" ${ps.friendsList === m ? "selected" : ""}>${PRIVACY_LABELS[m]}</option>`).join("")}
    </select>
    <button type="button" id="saveFbProfileBtn" class="btn btn-primary" style="width:100%">Profile သိမ်းမည်</button>
  `;
  modal.classList.remove("hidden");

  document.getElementById("saveFbProfileBtn").onclick = () => {
    const me = session.name || "Demo Member";
    state.profileMeta = {
      ...(state.profileMeta || emptyProfileMeta()),
      bio: document.getElementById("pfBio").value.trim(),
      work: document.getElementById("pfWork").value.trim(),
      education: document.getElementById("pfEdu").value.trim(),
      livesIn: document.getElementById("pfCity").value.trim() || "Yangon",
      relationship: document.getElementById("pfRel").value.trim(),
      birthday: document.getElementById("pfBday").value.trim()
    };
    state.privacySettings = {
      ...(state.privacySettings || emptyPrivacySettings()),
      earningsAndBalance: document.getElementById("pfEarningsPrivacy").value,
      friendsList: document.getElementById("pfFriendsPrivacy").value
    };
    state.sellers[me] = {
      ...(state.sellers[me] || getSellerInfo(me)),
      bio: state.profileMeta.bio,
      city: state.profileMeta.livesIn
    };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function openAddressModal(kind = "buyer", onSaved = null) {
  const isSeller = kind === "seller";
  const savedAddr = getNormalizedAddress(kind);
  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = isSeller
    ? "Delivery လာယူမည့် လိပ်စာ (တစ်ခါထည့် အမြဲသုံး · Edit)"
    : "Delivery လိပ်စာ (Account Saved)";
  document.getElementById("modalBody").innerHTML = `
    <input id="addrRecipient" class="input" placeholder="အမည်" value="${escapeHtml(savedAddr.recipientName)}" />
    <input id="addrPhone" class="input" placeholder="ဖုန်းနံပါတ်" value="${escapeHtml(savedAddr.phone)}" />
    <input id="addrCity" class="input" placeholder="မြို့ / ပြည်နယ်" value="${escapeHtml(savedAddr.city)}" />
    <input id="addrTownship" class="input" placeholder="မြို့နယ် / ရပ်ကွက်" value="${escapeHtml(savedAddr.township)}" />
    <textarea id="addrStreet" class="input" rows="2" placeholder="လမ်း၊ အိမ်အမှတ် အပြည့်အစုံ">${escapeHtml(savedAddr.streetAddress)}</textarea>
    <input id="addrNote" class="input" placeholder="မှတ်ချက် (optional)" value="${escapeHtml(savedAddr.note)}" />
    <div id="addrErr" class="error-text hidden"></div>
    <button type="button" id="saveAccountAddrBtn" class="btn btn-accent" style="width:100%">Confirm Address</button>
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

function openWithdrawWithAddressModal(itemId, forceEdit = false, pickupMode = false) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const item = normalizeWarehouseItem(state.warehouse[idx], idx);
  if (item.lockedAction && item.lockedAction !== "withdraw") return;

  const savedAddr = getNormalizedAddress("buyer");
  const addrReady = hasSavedDeliveryAddress(savedAddr);
  const within1Hour =
    Date.now() < new Date(item.withdrawDeadline).getTime() && item.status === "In Warehouse";
  const routeType = pickupMode
    ? "DELIVERY_PICKUP"
    : within1Hour
      ? "DIRECT_TO_BUYER"
      : "BMK_OFFICE_TO_BUYER";

  const commitWithdraw = (addrToUse) => {
    const serviceable = isDeliveryServiceable(addrToUse);
    createAutoDeliveryOrder(item, addrToUse, routeType);

    if (serviceable) {
      state.warehouse = state.warehouse.filter((w) => w.id !== itemId);
      state.boxDraftIds = state.boxDraftIds.filter((id) => id !== itemId);
    } else {
      item.serviceable = false;
      item.status = "Delivery Unavailable";
      item.deliveryAddress = { ...addrToUse };
      state.warehouse[idx] = item;
    }

    saveState();
    document.getElementById("utilityModal").classList.add("hidden");
    state.tab = "delivery";
    render();
  };

  if (addrReady && !forceEdit) {
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    document.getElementById("modalTitle").textContent = "ပစ္စည်းထုတ်ယူမည် · လိပ်စာအတည်ပြု";
    const ok = isDeliveryServiceable(savedAddr);
    document.getElementById("modalBody").innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-row"><span class="muted">ပစ္စည်း</span><strong>${escapeHtml(item.title)}</strong></div>
        <div class="checkout-row"><span class="muted">လိပ်စာ</span><strong>${escapeHtml(formatAddressLine(savedAddr))}</strong></div>
        <div class="checkout-row"><span class="muted">Delivery Coverage</span><span>${ok ? "✅ Delivery ရောက်ပါသည်" : "❌ Delivery မရောက်ပါ"}</span></div>
      </div>
      <div style="display:flex;gap:8px">
        <button type="button" id="editWithdrawAddrBtn" class="btn btn-outline" style="flex:1">✏️ Edit Address</button>
        <button type="button" id="confirmAutoDispatchBtn" class="btn btn-accent" style="flex:1" ${ok ? "" : "disabled"}>${ok ? "Confirm" : "မရောက်ပါ"}</button>
      </div>
    `;
    modal.classList.remove("hidden");
    document.getElementById("editWithdrawAddrBtn").onclick = () =>
      openWithdrawWithAddressModal(itemId, true, pickupMode);
    document.getElementById("confirmAutoDispatchBtn").onclick = () => commitWithdraw(savedAddr);
    return;
  }

  openAddressModal("buyer", (nextAddr) => commitWithdraw(nextAddr));
}

function checkVideoDuration(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.src = url;
    const timer = setTimeout(() => resolve({ ok: true, duration: 0 }), 6000);
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      const d = Number(v.duration || 0);
      resolve({ ok: d <= MAX_VIDEO_SECONDS, duration: d });
    };
    v.onerror = () => {
      clearTimeout(timer);
      resolve({ ok: false, duration: 0, error: true });
    };
  });
}
