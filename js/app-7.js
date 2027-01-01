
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

function openMoveFolderModal(itemId) {
  const idx = state.warehouse.findIndex((x) => x.id === itemId);
  if (idx < 0) return;
  const current = normalizeWarehouseItem(state.warehouse[idx], idx);

  const modal = document.getElementById("utilityModal");
  modal.querySelector(".modal-card").classList.remove("lightbox-card");
  document.getElementById("modalTitle").textContent = "Folder သတ်မှတ် / ပြောင်းရန်";
  document.getElementById("modalBody").innerHTML = `
    <div class="chips" style="margin-bottom:10px">
      ${["", "Personal", "Resell", "Gift"].map((f) => `<button type="button" class="chip" data-pick-folder="${escapeHtml(f)}">${f || "Auto Category"}</button>`).join("")}
    </div>
    <input id="customFolderInput" class="input" value="${escapeHtml(current.folder)}" placeholder="Folder name..." />
    <button type="button" id="saveFolderBtn" class="btn btn-accent" style="width:100%">Save Folder</button>
  `;
  modal.classList.remove("hidden");

  document.querySelectorAll("[data-pick-folder]").forEach((btn) => {
    btn.onclick = () => {
      document.getElementById("customFolderInput").value = btn.dataset.pickFolder;
    };
  });

  document.getElementById("saveFolderBtn").onclick = () => {
    const nextFolder = document.getElementById("customFolderInput").value.trim();
    state.warehouse[idx] = { ...current, folder: nextFolder };
    saveState();
    modal.classList.add("hidden");
    render();
  };
}

function bindScreenEvents() {
  const coverTrigger = document.getElementById("coverPhotoTrigger");
  if (coverTrigger) coverTrigger.onclick = () => openMediaActionModal("cover");

  const avatarTrigger = document.getElementById("avatarPhotoTrigger");
  if (avatarTrigger) avatarTrigger.onclick = () => openMediaActionModal("avatar");

  const saveBioBtn = document.getElementById("saveInlineBioBtn");
  if (saveBioBtn) {
    saveBioBtn.onclick = () => {
      const me = session.name || "Demo Member";
      const bioVal = (document.getElementById("inlineBioInput")?.value || "").trim();
      state.profileMeta = { ...(state.profileMeta || emptyProfileMeta()), bio: bioVal };
      state.sellers[me] = { ...(state.sellers[me] || getSellerInfo(me)), bio: bioVal };
      saveState();
      alert("Bio သိမ်းပြီးပါပြီ။");
      render();
    };
  }

  document.querySelectorAll("[data-open-privacy]").forEach((btn) => {
    btn.onclick = () => openPrivacyModal(btn.dataset.openPrivacy);
  });

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.oninput = (e) => {
      const val = e.target.value;
      state.search = looksLikePhone(val) ? "" : val;
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-ftype]").forEach((btn) => {
    btn.onclick = () => {
      state.filterType = btn.dataset.ftype;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-open-seller]").forEach((btn) => {
    btn.onclick = () => {
      activeSellerAccount = btn.dataset.openSeller;
      activePostThreadId = null;
      state.tab = "home";
      render();
    };
  });

  const backFromAcc = document.getElementById("backToFeedFromAccountBtn");
  if (backFromAcc) {
    backFromAcc.onclick = () => {
      activeSellerAccount = null;
      render();
    };
  }

  const backFromThread = document.getElementById("backToFeedBtn");
  if (backFromThread) {
    backFromThread.onclick = () => {
      activePostThreadId = null;
      render();
    };
  }

  const followBtn = document.getElementById("followSellerBtn");
  if (followBtn && activeSellerAccount) {
    followBtn.onclick = () => {
      const idx = state.followedSellers.indexOf(activeSellerAccount);
      if (idx >= 0) state.followedSellers.splice(idx, 1);
      else state.followedSellers.push(activeSellerAccount);
      saveState();
      render();
    };
  }

  const openCreateBtn = document.getElementById("openCreatePostBtn");
  if (openCreateBtn) openCreateBtn.onclick = openCreatePostModal;

  const accCreatePostBtn = document.getElementById("accountCreatePostBtn");
  if (accCreatePostBtn) accCreatePostBtn.onclick = openCreatePostModal;

  document.querySelectorAll(".clickable-photo").forEach((img) => {
    img.onclick = () => openPhotoLightbox(img.dataset.photoUrl, img.dataset.photoName);
  });

  document.querySelectorAll("[data-copy-video-link]").forEach((btn) => {
    btn.onclick = async () => {
      const url = btn.dataset.copyVideoLink;
      try {
        await navigator.clipboard.writeText(url);
        alert("Video link copy ပြီးပါပြီ။");
      } catch {
        prompt("Copy video link:", url);
      }
    };
  });

  document.querySelectorAll("[data-toggle-picker]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const pid = btn.dataset.togglePicker;
      openReactionPostId = openReactionPostId === pid ? null : pid;
      render();
    };
  });

  document.querySelectorAll("[data-react-post]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const pid = btn.dataset.reactPost;
      const key = btn.dataset.reactKey;
      const post = state.posts.find((x) => x.id === pid);
      if (!post) return;
      post.reactions = post.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.userReactions[pid];
      if (prev && post.reactions[prev] > 0) post.reactions[prev] -= 1;
      if (prev === key) {
        delete state.userReactions[pid];
      } else {
        post.reactions[key] = (post.reactions[key] || 0) + 1;
        state.userReactions[pid] = key;
      }
      openReactionPostId = null;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-comment-post]").forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.dataset.commentPost;
      activePostThreadId = activePostThreadId === pid ? null : pid;
      activeReplyCommentId = null;
      render();
    };
  });

  const addCommentBtn = document.getElementById("addCommentBtn");
  if (addCommentBtn && activePostThreadId) {
    addCommentBtn.onclick = () => {
      const inp = document.getElementById("commentInput");
      const text = inp?.value.trim();
      if (!text) return;
      const post = state.posts.find((x) => x.id === activePostThreadId);
      if (!post) return;
      post.comments = post.comments || [];
      post.comments.push({
        id: `c_${Date.now()}`,
        author: session.name || "Demo Member",
        text,
        time: formatDateTimeLabel(new Date().toISOString()),
        reactions: { like: 0, love: 0, haha: 0, angry: 0 },
        replies: []
      });
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-comment-react]").forEach((btn) => {
    btn.onclick = () => {
      const [cid, key] = btn.dataset.commentReact.split(":");
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      if (!c) return;
      c.reactions = c.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.commentReactions[cid];
      if (prev && c.reactions[prev] > 0) c.reactions[prev] -= 1;
      if (prev === key) delete state.commentReactions[cid];
      else {
        c.reactions[key] = (c.reactions[key] || 0) + 1;
        state.commentReactions[cid] = key;
      }
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-toggle-reply]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.toggleReply;
      activeReplyCommentId = activeReplyCommentId === cid ? null : cid;
      render();
    };
  });

  document.querySelectorAll("[data-send-reply]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.sendReply;
      const inp = document.getElementById(`replyInput-${cid}`);
      const text = inp?.value.trim();
      if (!text) return;
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      if (!c) return;
      c.replies = c.replies || [];
      c.replies.push({
        id: `r_${Date.now()}`,
        author: session.name || "Demo Member",
        text,
        time: formatDateTimeLabel(new Date().toISOString()),
        reactions: { like: 0, love: 0, haha: 0, angry: 0 }
      });
      activeReplyCommentId = null;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-reply-react]").forEach((btn) => {
    btn.onclick = () => {
      const [cid, rid, key] = btn.dataset.replyReact.split(":");
      const post = state.posts.find((x) => x.id === activePostThreadId);
      const c = post?.comments?.find((x) => x.id === cid);
      const rItem = c?.replies?.find((x) => x.id === rid);
      if (!rItem) return;
      rItem.reactions = rItem.reactions || { like: 0, love: 0, haha: 0, angry: 0 };
      const prev = state.replyReactions[rid];
      if (prev && rItem.reactions[prev] > 0) rItem.reactions[prev] -= 1;
      if (prev === key) delete state.replyReactions[rid];
      else {
        rItem.reactions[key] = (rItem.reactions[key] || 0) + 1;
        state.replyReactions[rid] = key;
      }
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.onclick = () => {
      const p = state.posts.find((x) => x.id === btn.dataset.sharePost);
      if (!p) return;
      p.shares = (p.shares || 0) + 1;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-save-post]").forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.dataset.savePost;
      const idx = state.savedIds.indexOf(pid);
      if (idx >= 0) state.savedIds.splice(idx, 1);
      else state.savedIds.push(pid);
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-buy-post]").forEach((btn) => {
    btn.onclick = () => openBuyConfirmModal(btn.dataset.buyPost);
  });

  document.querySelectorAll("[data-wh-tab]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseFilter = btn.dataset.whTab;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-wh-folder]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseFolder = btn.dataset.whFolder;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-wh-cat]").forEach((btn) => {
    btn.onclick = () => {
      state.warehouseCategory = btn.dataset.whCat;
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-wh-withdraw]").forEach((btn) => {
    btn.onclick = () => openWithdrawWithAddressModal(btn.dataset.whWithdraw, false, false);
  });
  document.querySelectorAll("[data-wh-resell]").forEach((btn) => {
    btn.onclick = () => openResellModal(btn.dataset.whResell);
  });
  document.querySelectorAll("[data-wh-auction]").forEach((btn) => {
    btn.onclick = () => openSingleAuctionModal(btn.dataset.whAuction);
  });
  document.querySelectorAll("[data-wh-folder-edit]").forEach((btn) => {
    btn.onclick = () => openMoveFolderModal(btn.dataset.whFolderEdit);
  });
  document.querySelectorAll("[data-wh-box-add]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.whBoxAdd;
      const idx = state.warehouse.findIndex((x) => x.id === id);
      if (idx < 0) return;
      const item = normalizeWarehouseItem(state.warehouse[idx], idx);
      if (item.lockedAction && item.lockedAction !== "box") return;
      const pos = state.boxDraftIds.indexOf(id);
      if (pos >= 0) {
        state.boxDraftIds.splice(pos, 1);
        item.lockedAction = null;
      } else {
        state.boxDraftIds.push(id);
        item.lockedAction = "box";
      }
      state.warehouse[idx] = item;
      saveState();
      render();
    };
  });

  const openBoxBtn = document.getElementById("openBoxAuctionBtn");
  if (openBoxBtn) openBoxBtn.onclick = openBoxAuctionModal;
  const clearBoxBtn = document.getElementById("clearBoxDraftBtn");
  if (clearBoxBtn) {
    clearBoxBtn.onclick = () => {
      const set = new Set(state.boxDraftIds);
      state.warehouse = state.warehouse.map((raw, i) => {
        const norm = normalizeWarehouseItem(raw, i);
        return set.has(norm.id) && norm.lockedAction === "box" ? { ...norm, lockedAction: null } : norm;
      });
      state.boxDraftIds = [];
      saveState();
      render();
    };
  }
