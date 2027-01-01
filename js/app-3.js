
function applyShellPrefs() {
  document.body.classList.toggle("dark", state.dark);
  const disputeCount = state.escrowOrders.filter((o) => o.status === "Dispute Review").length;
  const unread = (state.notifications || []).filter((n) => n.unread).length + disputeCount;
  const dot = document.getElementById("notifDot");
  if (dot) {
    dot.textContent = unread;
    dot.classList.toggle("hidden", unread === 0);
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.tab);
  });

  document.querySelectorAll("[data-open-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.openTab === state.tab);
  });

  const titles = {
    home: activeSellerAccount
      ? `${activeSellerAccount} · Account`
      : state.lang === "my"
        ? "BMK · ပင်မစာမျက်နှာ"
        : "BMK · Feed",
    warehouse: state.lang === "my" ? "သိုလှောင်ရုံ" : "Warehouse",
    delivery: "Delivery Services",
    auction: state.lang === "my" ? "လေလံဈေးကွက်" : "Auction",
    chat: "Messenger",
    notifications: state.lang === "my" ? "အသိပေးချက်များ" : "Notifications",
    bank: state.lang === "my" ? "ဘဏ်စာမျက်နှာ" : "Bank",
    settings: "Settings & Privacy",
    account: state.lang === "my" ? "အကောင့်" : "Account"
  };
  const headerTitle = document.getElementById("headerTitle");
  if (headerTitle) headerTitle.textContent = titles[state.tab] || "BMK";
}

function getTotalReactions(post) {
  const r = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  return (r.like || 0) + (r.love || 0) + (r.haha || 0) + (r.angry || 0);
}

function renderPostCard(p, options = {}) {
  const { withInlineComments = false, showAuthorLink = true } = options;
  const myReaction = state.userReactions[p.id];
  const activeMeta = myReaction ? REACTIONS[myReaction] : REACTIONS.like;
  const isSaved = state.savedIds.includes(p.id);
  const totalReact = getTotalReactions(p);
  const totalComments = countCommentsAndReplies(p);
  const sellerInfo = getSellerInfo(p.seller);
  const audienceTag = p.audience === "friend" ? "👥 Friend Only" : "🌐 Public";
  const r = p.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
  const postTime = p.createdAt ? formatDateTimeLabel(p.createdAt) : p.time;
  const mediaSrc = resolveMediaUrl(p.mediaUrl);

  const mediaHtml =
    p.type === "video"
      ? `
        <video
          class="fb-media"
          src="${escapeHtml(mediaSrc)}"
          poster="${escapeHtml(resolveMediaUrl(p.posterUrl || ""))}"
          controls
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          playsinline
          preload="metadata"
          oncontextmenu="return false;"
        ></video>
      `
      : mediaSrc
        ? `
          <img
            class="fb-media clickable-photo"
            src="${escapeHtml(mediaSrc)}"
            data-photo-url="${escapeHtml(mediaSrc)}"
            data-photo-name="bmk-${escapeHtml(p.id)}.jpg"
            alt="${escapeHtml(p.category)}"
            loading="lazy"
          />
        `
        : `<div style="padding:36px;color:#fff;font-size:48px">${escapeHtml(p.mediaEmoji || "📦")}</div>`;

  const videoLinkBarHtml =
    p.type === "video"
      ? `
        <div class="video-link-bar">
          <span class="muted">🎥 Video Link Only (No direct download)</span>
          <button type="button" class="mini-react-btn" data-copy-video-link="${escapeHtml(mediaSrc)}">🔗 Copy Link</button>
        </div>
      `
      : "";

  const authorInner = `
    <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(sellerInfo.avatarUrl))}" alt="${escapeHtml(p.seller)}" />
    <div>
      <strong>${escapeHtml(p.seller)}</strong>
      <div class="muted">${escapeHtml(postTime)} · ${escapeHtml(p.city)} · ${escapeHtml(audienceTag)}</div>
    </div>
  `;

  const authorHeadHtml = showAuthorLink
    ? `<button type="button" class="fb-author-wrap" data-open-seller="${escapeHtml(p.seller)}">${authorInner}</button>`
    : `<div class="fb-author-wrap" style="cursor:default">${authorInner}</div>`;

  const commentSectionHtml = withInlineComments
    ? `
      <div class="comment-section" id="inlineCommentSection">
        <div style="display:flex;gap:8px;margin-bottom:12px">
          <input id="commentInput" class="input" style="margin-bottom:0" placeholder="Comment ရေးရန်..." autocomplete="off" />
          <button type="button" id="addCommentBtn" class="btn btn-accent">Post</button>
        </div>
        <div id="commentList">
          ${
            (p.comments || [])
              .map((c) => {
                const cr = c.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
                const myCr = state.commentReactions[c.id];
                const repliesHtml = (c.replies || [])
                  .map((rItem) => {
                    const rr = rItem.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
                    const myRr = state.replyReactions[rItem.id];
                    return `
                      <div class="reply-item">
                        <div class="comment-head">
                          <strong>${escapeHtml(rItem.author)}</strong>
                          <span class="muted">${escapeHtml(rItem.time || "now")}</span>
                        </div>
                        <div class="comment-body">${escapeHtml(rItem.text)}</div>
                        <div class="comment-actions">
                          ${Object.entries(REACTIONS)
                            .map(
                              ([k, m]) => `
                            <button type="button" class="mini-react-btn ${myRr === k ? "active" : ""}" data-reply-react="${c.id}:${rItem.id}:${k}">
                              ${m.icon} ${rr[k] || 0}
                            </button>
                          `
                            )
                            .join("")}
                        </div>
                      </div>
                    `;
                  })
                  .join("");

                const replyBoxHtml =
                  activeReplyCommentId === c.id
                    ? `
                      <div style="display:flex;gap:6px;margin-top:8px">
                        <input id="replyInput-${c.id}" class="input" style="margin-bottom:0" placeholder="Reply ရေးရန်..." autocomplete="off" />
                        <button type="button" class="btn btn-accent" data-send-reply="${c.id}">Reply</button>
                      </div>
                    `
                    : "";

                return `
                  <div class="comment-item">
                    <div class="comment-head">
                      <strong>${escapeHtml(c.author)}</strong>
                      <span class="muted">${escapeHtml(c.time || "now")}</span>
                    </div>
                    <div class="comment-body">${escapeHtml(c.text)}</div>
                    <div class="comment-actions">
                      ${Object.entries(REACTIONS)
                        .map(
                          ([k, m]) => `
                        <button type="button" class="mini-react-btn ${myCr === k ? "active" : ""}" data-comment-react="${c.id}:${k}">
                          ${m.icon} ${cr[k] || 0}
                        </button>
                      `
                        )
                        .join("")}
                      <button type="button" class="mini-react-btn" data-toggle-reply="${c.id}">↩ Reply</button>
                    </div>
                    <div class="reply-list">${repliesHtml}</div>
                    ${replyBoxHtml}
                  </div>
                `;
              })
              .join("") || `<p class="muted">Comment မရှိသေးပါ။</p>`
          }
        </div>
      </div>
    `
    : "";

  return `
    <article class="card fb-post" data-post-id="${p.id}">
      <div class="fb-post-head">
        ${authorHeadHtml}
        <span class="type-pill">${p.type === "video" ? "🎥 Video" : "🖼️ Photo"}</span>
      </div>
      <div class="fb-caption">${escapeHtml(state.lang === "my" ? p.captionMy : p.captionEn)}</div>
      <div class="fb-price-bar">
        <span class="muted">${escapeHtml(p.category)}</span>
        <span class="price">${formatMMK(p.price)}</span>
      </div>
      <div class="fb-media-wrap">${mediaHtml}</div>
      ${videoLinkBarHtml}
      <div class="fb-stats">
        <span>👍 ${r.like || 0} · ❤️ ${r.love || 0} · 😂 ${r.haha || 0} · 😡 ${r.angry || 0} (${totalReact})</span>
        <span>${totalComments} comments · ${p.shares || 0} shares</span>
      </div>
      <div class="fb-actions">
        <div class="reaction-picker-wrap">
          <div class="reaction-picker ${openReactionPostId === p.id ? "open" : ""}">
            ${Object.entries(REACTIONS)
              .map(
                ([key, meta]) => `
              <button type="button" class="reaction-opt" data-react-post="${p.id}" data-react-key="${key}" title="${meta.labelEn}">${meta.icon}</button>
            `
              )
              .join("")}
          </div>
          <button type="button" class="fb-action-btn ${myReaction ? "active" : ""}" data-toggle-picker="${p.id}" style="width:100%">
            ${activeMeta.icon} ${myReaction ? (state.lang === "my" ? activeMeta.labelMy : activeMeta.labelEn) : "Like"}
          </button>
        </div>
        <button type="button" class="fb-action-btn ${withInlineComments ? "active" : ""}" data-comment-post="${p.id}">💬 Comment</button>
        <button type="button" class="fb-action-btn" data-share-post="${p.id}">↗️ Share</button>
        <button type="button" class="fb-action-btn ${isSaved ? "active" : ""}" data-save-post="${p.id}">🔖 ${isSaved ? "Saved" : "Save"}</button>
        <button type="button" class="fb-action-btn buy-btn" data-buy-post="${p.id}">🛒 ဝယ်</button>
      </div>
      ${commentSectionHtml}
    </article>
  `;
}

function renderSellerAccountPage(sellerName) {
  const info = getSellerInfo(sellerName);
  const sellerPosts = state.posts.filter((p) => p.seller === sellerName && !p.sold);
  const sellerSold = state.soldArchive.filter((s) => s.seller === sellerName);
  const isFollowed = state.followedSellers.includes(sellerName);
  const ps = state.privacySettings || emptyPrivacySettings();
  const canSeeEarnings = canViewerSeeSection(sellerName, ps.earningsAndBalance, ps.customFriends);
  const canSeeFriends = canViewerSeeSection(sellerName, ps.friendsList, ps.customFriends);

  return `
    <div class="thread-topbar">
      <button type="button" id="backToFeedFromAccountBtn" class="btn btn-outline">← Newsfeed သို့ ပြန်ရန်</button>
      <span class="muted">Account Profile</span>
    </div>
    <div class="card">
      <div class="fb-author-wrap" style="cursor:default;margin-bottom:10px">
        <img class="avatar-img lg" src="${escapeHtml(resolveMediaUrl(info.avatarUrl))}" alt="${escapeHtml(sellerName)}" />
        <div>
          <h3 style="margin:0">${escapeHtml(sellerName)}</h3>
          <div class="muted">${escapeHtml(info.city)} · ${escapeHtml(info.rating)} · Joined ${escapeHtml(info.joined)}</div>
          <div class="muted">${sellerPosts.length} Active Posts · ${sellerSold.length} Sold${canSeeFriends ? ` · ${(state.friendsList || []).length} Friends` : ""}</div>
        </div>
      </div>
      <p style="font-size:13px;margin:0 0 12px">${escapeHtml(info.bio)}</p>
      ${canSeeEarnings ? `<div class="price" style="margin-bottom:10px">Seller Earnings: ${formatMMK(state.sellerWalletMMK)}</div>` : `<div class="muted" style="margin-bottom:10px">🔒 Earnings & Balance hidden by privacy</div>`}
      <button type="button" id="followSellerBtn" class="btn ${isFollowed ? "btn-outline" : "btn-accent"}">
        ${isFollowed ? "Following ✓" : "+ Follow"}
      </button>
    </div>

    <div class="card">
      <strong>Sold Items (${sellerSold.length})</strong>
      ${
        sellerSold
          .map(
            (s) => `
          <div class="sold-archive-row">
            <div>
              <strong>${escapeHtml(s.emoji || "📦")} ${escapeHtml(s.title)}</strong>
              <div class="muted">Buyer: ${escapeHtml(s.buyer)} · ${escapeHtml(formatDateTimeLabel(s.soldAt))}</div>
            </div>
            <span class="status-badge done">ရောင်းထွက်ပြီး · ${formatMMK(s.price)}</span>
          </div>
        `
          )
          .join("") || `<div class="muted" style="margin-top:6px">ရောင်းထွက်သွားတဲ့ ပစ္စည်း မရှိသေးပါ။</div>`
      }
    </div>

    ${sellerPosts.map((p) => renderPostCard(p, { withInlineComments: activePostThreadId === p.id, showAuthorLink: false })).join("")}
  `;
}

function renderHome() {
  if (activeSellerAccount) return renderSellerAccountPage(activeSellerAccount);
  if (activePostThreadId) {
    const post = state.posts.find((p) => p.id === activePostThreadId && !p.sold);
    if (post) {
      return `
        <div class="thread-topbar">
          <button type="button" id="backToFeedBtn" class="btn btn-outline">← Newsfeed သို့ ပြန်ရန်</button>
          <span class="muted">Post & Comments</span>
        </div>
        ${renderPostCard(post, { withInlineComments: true, showAuthorLink: true })}
      `;
    }
    activePostThreadId = null;
  }

  if (looksLikePhone(state.search)) state.search = "";
  const q = state.search.trim().toLowerCase();
  const filtered = state.posts.filter((p) => {
    if (p.sold) return false;
    const matchType = state.filterType === "all" || p.type === state.filterType;
    const matchSearch =
      !q ||
      (p.captionMy || "").toLowerCase().includes(q) ||
      (p.captionEn || "").toLowerCase().includes(q) ||
      (p.seller || "").toLowerCase().includes(q) ||
      (p.city || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const filters = [
    { key: "all", label: state.lang === "my" ? "အားလုံး" : "All" },
    { key: "photo", label: state.lang === "my" ? "ပုံ (Photo)" : "Photo" },
    { key: "video", label: state.lang === "my" ? "ဗီဒီယို (Video)" : "Video" }
  ];
  const myInfo = getSellerInfo(session.name);

  return `
    <div id="searchSticky" class="search-sticky ${searchBarVisible ? "" : "search-hidden"}">
      <input
        id="searchInput"
        name="bmk_search_query"
        type="text"
        class="search-box"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-lpignore="true"
        placeholder="${state.lang === "my" ? "စိတ်ကြိုက်ရှာရန်..." : "Search anything..."}"
        value="${escapeHtml(state.search)}"
      />
    </div>
    <div class="card create-post-trigger">
      <img class="avatar-img" src="${escapeHtml(resolveMediaUrl(myInfo.avatarUrl))}" alt="Me" />
      <button type="button" id="openCreatePostBtn" class="create-post-btn">
        ${state.lang === "my" ? "ပုံ သို့မဟုတ် ဗီဒီယို (၃ မိနစ်အောက်) တင်ရန်..." : "Post photo or video (max 3 mins)..."}
      </button>
    </div>
    <div class="chips">
      ${filters.map((f) => `<button type="button" class="chip ${state.filterType === f.key ? "active" : ""}" data-ftype="${f.key}">${f.label}</button>`).join("")}
    </div>
    ${filtered.map((p) => renderPostCard(p, { withInlineComments: false, showAuthorLink: true })).join("") || `<div class="card muted">ရှာဖွေမှုနဲ့ ကိုက်ညီတဲ့ Post မတွေ့ပါ။</div>`}
  `;
}

function getWarehouseGroupLabel(item) {
  return item.folder && item.folder.trim()
    ? `📁 ${item.folder.trim()}`
    : `🏷️ ${item.category || "General"} (Auto)`;
}

function renderWarehouse() {
  const allItems = state.warehouse.map(normalizeWarehouseItem);
  const visibleItems = allItems.filter(
    (i) => !["Listed Resell", "In Auction", "In Box Auction"].includes(i.status)
  );

  const totalSpent = visibleItems.reduce((sum, i) => sum + Number(i.price || 0), 0);
  const boxDraftCount = state.boxDraftIds.filter((id) => visibleItems.some((i) => i.id === id)).length;
  const savedAddr = getNormalizedAddress("buyer");
  const addrReady = hasSavedDeliveryAddress(savedAddr);

  const filterTabs = [
    { key: "auto", label: "Auto / Folder" },
    { key: "folder", label: "My Folders" },
    { key: "category", label: "By Category" },
    { key: "date", label: "By Date" }
  ];

  const customFolders = [...new Set(visibleItems.map((i) => i.folder).filter(Boolean))];
  const categories = ["All", ...new Set(visibleItems.map((i) => i.category))];

  let subBar = "";
  let list = visibleItems.slice();

  if (state.warehouseFilter === "folder") {
    const folderOpts = ["All", ...customFolders];
    subBar = `<div class="chips">${folderOpts.map((f) => `<button type="button" class="chip ${state.warehouseFolder === f ? "active" : ""}" data-wh-folder="${escapeHtml(f)}">📁 ${escapeHtml(f)}</button>`).join("")}</div>`;
    if (state.warehouseFolder !== "All") list = list.filter((i) => i.folder === state.warehouseFolder);
  } else if (state.warehouseFilter === "category") {
    subBar = `<div class="chips">${categories.map((c) => `<button type="button" class="chip ${state.warehouseCategory === c ? "active" : ""}" data-wh-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}</div>`;
    if (state.warehouseCategory !== "All") list = list.filter((i) => i.category === state.warehouseCategory);
  } else if (state.warehouseFilter === "date") {
    list.sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));
  }

  const storageNoticeCardHtml = `
    <div class="card box-draft-banner" style="border-left:4px solid #d97706">
      <strong>📢 Warehouse အသိပေးစာ (0.1% ထိန်းသိမ်းခ & Delivery ဝန်ဆောင်ခ)</strong>
      <div class="muted" style="margin-top:4px;line-height:1.5">
        ဝယ်လို့ရလာတာ / လေလံအောင်လာတဲ့ ပစ္စည်းကို <strong>၁ နာရီအတွင်း မထုတ်ရင် BMK ရုံးက ပြန်ထုတ်ရပြီး ထိန်းသိမ်းခ 0.1%</strong> ပေးရပါမည်။ <strong>Delivery ဝန်ဆောင်ခတိုင်းကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်</strong>။
      </div>
    </div>
  `;

  const addressCardHtml = `
    <div class="card card-row">
      <div style="flex:1">
        <strong>📍 Delivery လိပ်စာ (Account Saved)</strong>
        <div class="muted" style="margin-top:4px">${escapeHtml(addrReady ? formatAddressLine(savedAddr) : "လိပ်စာ မထည့်ရသေးပါ — ထုတ်ယူမည် နှိပ်သည့်အခါ တစ်ခါတည်း ထည့်နိုင်ပါသည်။")}</div>
      </div>
      <button type="button" id="editAccountAddressBtn" class="btn btn-outline">${addrReady ? "Edit" : "Add"}</button>
    </div>
  `;

  const boxBannerHtml =
    boxDraftCount > 0
      ? `
        <div class="card box-draft-banner">
          <strong>📦 Box လေလံ Draft (${boxDraftCount} မျိုး)</strong>
          <div class="muted" style="margin-top:4px">
            ${boxDraftCount < 2 ? "၂ မျိုးနဲ့အထက် ရှိမှ Box လေလံတင်ခွင့်ရမယ်။" : "Box ဈေးကို စုစုပေါင်း 20% - 50% ကြား သတ်မှတ်ပြီး လေလံတင်နိုင်ပါပြီ။"}
          </div>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button type="button" id="openBoxAuctionBtn" class="btn btn-primary" style="flex:1">Box လေလံတင်မည်</button>
            <button type="button" id="clearBoxDraftBtn" class="btn btn-outline">Clear</button>
          </div>
        </div>
      `
      : "";

  const groups = new Map();
  list.forEach((item) => {
    const key = getWarehouseGroupLabel(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  const groupedHtml = groups.size
    ? [...groups.entries()]
        .map(
          ([groupName, groupItems]) => `
        <div class="warehouse-group-title">${escapeHtml(groupName)} (${groupItems.length})</div>
        ${groupItems
          .map((item) => {
            const isStock = item.folder === "Stock";
            const isSoldout = item.folder === "Soldout";
            const isBoughtOrWon = !isStock && !isSoldout;
            const inBox = state.boxDraftIds.includes(item.id);
            const lock = item.lockedAction || (inBox ? "box" : null);
            const isLockedByOther = (actionName) => lock !== null && lock !== actionName;
            const within1Hour =
              Date.now() < new Date(item.withdrawDeadline).getTime() && !lock;
            const withdrawLabel =
              item.status === "Stored at BMK Office"
                ? "1. BMK ရုံးမှ ပြန်ထုတ်မယ် (0.1% Fee)"
                : within1Hour
                  ? `1. ထုတ်ယူမယ် (${formatCountdown(item.withdrawDeadline)})`
                  : "1. BMK ရုံးမှ ပြန်ထုတ်မယ် (0.1% Fee)";

            let actionsHtml = "";
            if (isStock) {
              actionsHtml = `
                <div class="warehouse-action-grid" style="margin-top:8px">
                  <button type="button" class="wh-act-btn accent ${lock === "resell" ? "selected-lock" : ""}" data-wh-resell="${escapeHtml(item.id)}">ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${lock === "auction" ? "selected-lock" : ""}" data-wh-auction="${escapeHtml(item.id)}">လေလံတင်မယ်</button>
                </div>
                <div class="muted" style="margin-top:6px">🛒 အခြားသူ ဝယ်ယူခြင်း မရှိသေးပါ (Soldout ဖြစ်မှ Delivery ခလုတ် ပေါ်လာပါမည်)</div>
              `;
            } else if (isSoldout) {
              actionsHtml = `
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                  <button type="button" class="btn btn-outline" data-seller-handover="${escapeHtml(item.orderId)}">📤 Delivery အပ်မည်</button>
                  <button type="button" class="btn btn-accent" data-seller-pickup-direct="${escapeHtml(item.orderId)}">🚚 Delivery ကလာယူမည်</button>
                </div>
              `;
            } else {
              actionsHtml = `
                <div class="warehouse-action-grid">
                  <button type="button" class="wh-act-btn ${lock === "withdraw" ? "selected-lock" : ""} ${isLockedByOther("withdraw") ? "locked" : ""}" data-wh-withdraw="${escapeHtml(item.id)}" ${isLockedByOther("withdraw") ? "disabled" : ""}>${escapeHtml(withdrawLabel)}</button>
                  <button type="button" class="wh-act-btn accent ${lock === "resell" ? "selected-lock" : ""} ${isLockedByOther("resell") ? "locked" : ""}" data-wh-resell="${escapeHtml(item.id)}" ${isLockedByOther("resell") ? "disabled" : ""}>2. ပြန်ရောင်းမည်</button>
                  <button type="button" class="wh-act-btn primary ${lock === "auction" ? "selected-lock" : ""} ${isLockedByOther("auction") ? "locked" : ""}" data-wh-auction="${escapeHtml(item.id)}" ${isLockedByOther("auction") ? "disabled" : ""}>3. လေလံတင်မယ်</button>
                  <button type="button" class="wh-act-btn box ${lock === "box" ? "selected-lock" : ""} ${isLockedByOther("box") ? "locked" : ""}" data-wh-box-add="${escapeHtml(item.id)}" ${isLockedByOther("box") ? "disabled" : ""}>${inBox ? "4. Box ထဲမှာ ✓" : "4. Box ပုံစံနဲ့လေလံတင်မယ်"}</button>
                </div>
                <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="mini-react-btn" data-wh-folder-edit="${escapeHtml(item.id)}">📁 Folder သတ်မှတ်/ပြောင်း</button>
                </div>
              `;
            }

            return `
            <article class="card card-row">
              <div class="thumb">${escapeHtml(item.emoji)}</div>
              <div style="flex:1">
                <strong>${escapeHtml(item.title)}</strong>
                <div class="price">${isStock ? "ရောင်းဈေး" : "ဝယ်ရင်း"}: ${formatMMK(item.price)}</div>
                <div class="muted" style="font-size:11px;margin-top:2px">🕒 ${escapeHtml(formatDateTimeLabel(item.purchasedAt))}</div>
                ${isBoughtOrWon ? `<div class="muted" style="font-size:11px;margin-top:2px">⏳ 1h Withdraw Deadline: ${escapeHtml(formatDateTimeLabel(item.withdrawDeadline))}</div>` : ""}
                <div class="muted" style="font-size:12px;margin-top:4px;color:#d97706">📢 Delivery ဝန်ဆောင်ခတိုင်းကို BMK App သို့ တိုက်ရိုက်ပေးသွင်းရမည်။</div>
                <div class="warehouse-item-meta">
                  <span class="status-badge ${isSoldout ? "courier" : isStock ? "" : item.status === "Delivery Unavailable" ? "dispute" : ""}">${escapeHtml(item.status)}</span>
                  <span class="type-pill">${escapeHtml(item.category)}</span>
                  <span class="type-pill">${item.folder ? `📁 ${escapeHtml(item.folder)}` : "Auto Category"}</span>
                  ${item.trackingCode ? `<span class="type-pill">🔖 ${escapeHtml(item.trackingCode)}</span>` : ""}
                  ${item.storageFeeApplied ? `<span class="status-badge dispute">0.1% Fee: ${formatMMK(item.storageFeeMMK)}</span>` : ""}
                </div>
                ${actionsHtml}
              </div>
            </article>
          `;
          })
          .join("")}
      `
        )
        .join("")
    : `<div class="card"><p class="muted" style="margin:0">Warehouse ထဲမှာ ပစ္စည်းမရှိပါ။</p></div>`;

  return `
    <div class="card">
      <h3 style="margin:0">${state.lang === "my" ? "သိုလှောင်ရုံ (Warehouse)" : "Warehouse"}</h3>
      <div class="warehouse-stats">
        <div class="stat-box"><span class="muted">Items</span><strong>${visibleItems.length}</strong></div>
        <div class="stat-box"><span class="muted">Escrow Held</span><strong>${formatMMK(state.escrowMMK)}</strong></div>
        <div class="stat-box"><span class="muted">BMK Fee & Delivery</span><strong>${formatMMK((state.bmkPlatformFeeMMK || 0) + (state.deliveryFeeCollectedMMK || 0))}</strong></div>
      </div>
      <div class="muted" style="margin-top:6px">Total Warehouse Value: ${formatMMK(totalSpent)}</div>
    </div>
    ${storageNoticeCardHtml}
    ${addressCardHtml}
    <div class="chips">
      ${filterTabs.map((t) => `<button type="button" class="chip ${state.warehouseFilter === t.key ? "active" : ""}" data-wh-tab="${t.key}">${t.label}</button>`).join("")}
    </div>
    ${subBar}
    ${boxBannerHtml}
    ${groupedHtml}
  `;
}
