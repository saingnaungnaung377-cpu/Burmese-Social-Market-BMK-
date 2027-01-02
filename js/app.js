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

  document.querySelectorAll("[data-seller-handover]").forEach((btn) => {
    btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerHandover, false);
  });
  document.querySelectorAll("[data-seller-pickup-direct]").forEach((btn) => {
    btn.onclick = () => openSellerHandoverModal(btn.dataset.sellerPickupDirect, true);
  });

  document.querySelectorAll("[data-mark-delivered]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.markDelivered);
      if (!ord) return;
      ord.courierDeliveredReported = true;
      ord.status = "Delivered Pending Auto-Release";
      ord.deliveredAt = new Date().toISOString();
      ord.autoReleaseAt = new Date(Date.now() + AUTO_RELEASE_MS).toISOString();
      pushNotification(
        `📦 "${ord.title}" ကို Delivery က ပို့ပြီးကြောင်း တင်ပြပါပြီ။ ၁ နာရီအတွင်း လက်ခံအတည်မပြုရင် ရောင်းသူထံ အလိုလျောက်ငွေလွှဲပါမည်။`,
        "delivery",
        ord.id,
        false
      );
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-bmk-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.bmkConfirm);
      if (!ord) return;
      releaseEscrowToSeller(ord, "BMK Official Office က Delivery အပ်နှံမှုကို အတည်ပြုပြီး Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-escrow-confirm]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.escrowConfirm);
      if (!ord || !ord.courierDeliveredReported) return;
      releaseEscrowToSeller(ord, "ဝယ်သူက လက်ခံရရှိကြောင်း အတည်ပြုပြီး Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-escrow-complain]").forEach((btn) => {
    btn.onclick = () => openComplaintModal(btn.dataset.escrowComplain);
  });

  document.querySelectorAll("[data-official-refund]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRefund);
      if (!ord || ord.status === "Released" || ord.status === "Refunded") return;
      state.escrowMMK = Math.max(0, state.escrowMMK - ord.price);
      state.availableMMK += ord.price;
      ord.status = "Refunded";
      ord.officialNote = "BMK Official Office က စစ်ဆေးပြီး ဝယ်သူထံ ငွေပြန်အမ်းလိုက်ပါပြီ။";
      pushNotification(
        `💸 Escrow Refunded: "${ord.title}" အတွက် ${formatMMK(ord.price)} ကို ပြန်အမ်းပြီးပါပြီ။`,
        "bank",
        ord.id,
        true
      );
      saveState();
      render();
    };
  });

  document.querySelectorAll("[data-official-release]").forEach((btn) => {
    btn.onclick = () => {
      const ord = state.escrowOrders.find((x) => x.id === btn.dataset.officialRelease);
      if (!ord) return;
      releaseEscrowToSeller(ord, "BMK Official Office က စစ်ဆေးပြီး ရောင်းသူထံ Escrow လွှဲပေးလိုက်ပါပြီ။");
      saveState();
      render();
    };
  });

  const bidBtn = document.getElementById("bidBtn");
  if (bidBtn) {
    bidBtn.onclick = () => {
      const amt = Number(document.getElementById("bidInput").value || 0);
      if (placeBidOnLot(state.auction, amt, true)) render();
    };
  }

  const settleFeaturedBtn = document.getElementById("settleFeaturedBtn");
  if (settleFeaturedBtn) {
    settleFeaturedBtn.onclick = () => {
      if (settleAuctionLot(state.auction, true)) {
        saveState();
        render();
      }
    };
  }

  document.querySelectorAll("[data-bid-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lotId = btn.dataset.bidLot;
      const lot = state.auctionLots.find((x) => x.id === lotId);
      const inp = document.querySelector(`.bid-lot-input[data-lot-id="${lotId}"]`);
      const amt = Number(inp?.value || 0);
      if (placeBidOnLot(lot, amt, false)) render();
    };
  });

  document.querySelectorAll("[data-settle-lot]").forEach((btn) => {
    btn.onclick = () => {
      const lot = state.auctionLots.find((x) => x.id === btn.dataset.settleLot);
      if (settleAuctionLot(lot, false)) {
        saveState();
        render();
      }
    };
  });

  document.querySelectorAll("[data-open-thread]").forEach((btn) => {
    btn.onclick = () => {
      state.activeChatThreadId = btn.dataset.openThread;
      saveState();
      render();
    };
  });
  const backChatBtn = document.getElementById("backToChatListBtn");
  if (backChatBtn) {
    backChatBtn.onclick = () => {
      state.activeChatThreadId = null;
      saveState();
      render();
    };
  }
  const activeThread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
  const audioCallBtn = document.getElementById("audioCallBtn");
  if (audioCallBtn && activeThread) {
    audioCallBtn.onclick = () => openCallModal(activeThread, "audio");
  }
  const videoCallBtn = document.getElementById("videoCallBtn");
  if (videoCallBtn && activeThread) {
    videoCallBtn.onclick = () => openCallModal(activeThread, "video");
  }

  const sendChatBtn = document.getElementById("sendChatBtn");
  if (sendChatBtn) {
    sendChatBtn.onclick = () => {
      const inp = document.getElementById("chatInput");
      const text = inp?.value.trim();
      const thread = state.chatThreads.find((t) => t.id === state.activeChatThreadId);
      if (!text || !thread) return;
      thread.messages.push({
        id: `m_${Date.now()}`,
        sender: session.name || "Me",
        text,
        me: true,
        time: formatDateTimeLabel(new Date().toISOString())
      });
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-open-notif]").forEach((btn) => {
    btn.onclick = () => {
      const n = state.notifications.find((x) => x.id === btn.dataset.openNotif);
      if (!n) return;
      n.unread = false;
      state.tab = n.targetTab || "home";
      activeSellerAccount = null;
      activePostThreadId = null;
      saveState();
      render();
    };
  });
  document.querySelectorAll("[data-delete-notif]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.deleteNotif;
      state.notifications = (state.notifications || []).filter((x) => x.id !== id);
      saveState();
      render();
    };
  });
  const clearNonFinanceBtn = document.getElementById("clearNonFinanceNotifBtn");
  if (clearNonFinanceBtn) {
    clearNonFinanceBtn.onclick = () => {
      state.notifications = (state.notifications || []).filter((x) => Boolean(x.isFinance));
      saveState();
      render();
    };
  }
  const markAllBtn = document.getElementById("markAllReadBtn");
  if (markAllBtn) {
    markAllBtn.onclick = () => {
      state.notifications.forEach((n) => (n.unread = false));
      saveState();
      render();
    };
  }

  const demoTopupBtn = document.getElementById("demoTopup50kBtn");
  if (demoTopupBtn) {
    demoTopupBtn.onclick = () => {
      const now = Date.now();
      const lastTopup = Number(state.lastDemoTopupAt || 0);
      if (lastTopup && now < lastTopup + DEMO_TOPUP_COOLDOWN_MS) {
        alert("၁ ရက်အတွက် ၅၀,၀၀၀ MMK ထည့်ပြီးပါပြီ။ ၂၄ နာရီပြန်စောင့်ပါ။");
        return;
      }
      state.availableMMK = (state.availableMMK || 0) + DEMO_TOPUP_LIMIT_MMK;
      state.lastDemoTopupAt = now;
      pushNotification(
        `🏦 Demo ငွေသွင်းခြင်း: ${formatMMK(DEMO_TOPUP_LIMIT_MMK)} ထည့်ပြီးပါပြီ (၂၄ နာရီအတွင်း ထပ်သွင်းမရပါ)။`,
        "bank",
        "",
        true
      );
      saveState();
      render();
    };
  }

  document.querySelectorAll("[data-acc-sub]").forEach((btn) => {
    btn.onclick = () => {
      accountSubTab = btn.dataset.accSub;
      render();
    };
  });
  const editFbBtn = document.getElementById("editFbProfileBtn");
  if (editFbBtn) editFbBtn.onclick = openFbProfileModal;

  const openSettingsBtn = document.getElementById("openSettingsPageBtn");
  if (openSettingsBtn) {
    openSettingsBtn.onclick = () => {
      state.tab = "settings";
      saveState();
      render();
    };
  }
  const backAccBtn = document.getElementById("backToAccountFromSettings");
  if (backAccBtn) {
    backAccBtn.onclick = () => {
      state.tab = "account";
      saveState();
      render();
    };
  }

  const editAddrBtn = document.getElementById("editAccountAddressBtn");
  if (editAddrBtn) editAddrBtn.onclick = () => openAddressModal("buyer");

  const editSellerAddrBtn = document.getElementById("editSellerPickupAddressBtn");
  if (editSellerAddrBtn) editSellerAddrBtn.onclick = () => openAddressModal("seller");

  const toggleDarkBtn = document.getElementById("toggleDarkBtn");
  if (toggleDarkBtn) {
    toggleDarkBtn.onclick = () => {
      state.dark = !state.dark;
      saveState();
      render();
    };
  }
  const toggleLangBtn = document.getElementById("toggleLangBtn");
  if (toggleLangBtn) {
    toggleLangBtn.onclick = () => {
      state.lang = state.lang === "my" ? "en" : "my";
      saveState();
      render();
    };
  }

  const sendOtpBtn = document.getElementById("sendOtpBtn");
  if (sendOtpBtn) {
    sendOtpBtn.onclick = () => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      state.pendingOtpCode = code;
      state.pendingOtpExpiresAt = Date.now() + 5 * 60 * 1000;
      pushNotification(`🔐 OTP Code: ${code} (5 minutes valid) — Password ပြောင်းရန် အသုံးပြုပါ။`, "settings", "", false);
      saveState();
      render();
    };
  }

  const changePassBtn = document.getElementById("changePassBtn");
  if (changePassBtn) {
    changePassBtn.onclick = () => {
      const oldP = document.getElementById("oldPassInput").value;
      const newP = document.getElementById("newPassInput").value;
      const otp = (document.getElementById("otpInput")?.value || "").trim();
      const otpValid =
        state.pendingOtpCode &&
        otp === state.pendingOtpCode &&
        Date.now() < Number(state.pendingOtpExpiresAt || 0);

      if (!otpValid) {
        alert("OTP မှားနေသည် သို့မဟုတ် သက်တမ်းကုန်သွားပါပြီ။ OTP အသစ်တောင်းပါ။");
        return;
      }
      if (oldP !== state.userPassword || newP.length < 6) {
        alert("လက်ရှိ Password မှားနေသည် သို့မဟုတ် အသစ်သည် ၆ လုံးအောက် ဖြစ်နေသည်။");
        return;
      }
      state.userPassword = newP;
      state.pendingOtpCode = "";
      state.pendingOtpExpiresAt = 0;
      saveState();
      alert("OTP အတည်ပြုပြီး Password ပြောင်းပြီးပါပြီ။");
      render();
    };
  }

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
  const topTabBtn = e.target.closest("[data-open-tab]");
  if (topTabBtn) {
    state.tab = topTabBtn.dataset.openTab;
    activeSellerAccount = null;
    activePostThreadId = null;
    openReactionPostId = null;
    saveState();
    render();
    return;
  }
  const nBtn = e.target.closest("#notifBtn");
  if (nBtn) {
    state.tab = "notifications";
    activeSellerAccount = null;
    activePostThreadId = null;
    openReactionPostId = null;
    saveState();
    render();
    return;
  }
  if (openReactionPostId && !e.target.closest(".reaction-picker-wrap")) {
    openReactionPostId = null;
    render();
  }
});

const closeModalBtn = document.getElementById("closeModalBtn");
if (closeModalBtn) {
  closeModalBtn.onclick = () => {
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      callTimerInterval = null;
    }
    const modal = document.getElementById("utilityModal");
    modal.querySelector(".modal-card").classList.remove("lightbox-card");
    modal.classList.add("hidden");
  };
}

window.addEventListener(
  "scroll",
  () => {
    const y = window.scrollY;
    if (y <= 24) {
      searchBarVisible = true;
    } else if (y > lastScrollY + 10) {
      searchBarVisible = false;
    } else if (y < lastScrollY - 10) {
      searchBarVisible = true;
    }
    lastScrollY = y;
    const sticky = document.getElementById("searchSticky");
    if (sticky) sticky.classList.toggle("search-hidden", !searchBarVisible);
  },
  { passive: true }
);

function syncLiveTimers() {
  pruneExpiredNotifications(false);
  applyExpiredStorageFees(false);
  processSellerHandoverTimeouts(false);
  processAutoReleases(false);
  processExpiredAuctions(false);

  document.querySelectorAll("[data-handover-timer]").forEach((el) => {
    const ord = state.escrowOrders.find((x) => x.id === el.dataset.handoverTimer);
    if (ord?.sellerHandoverDeadlineAt) el.textContent = formatCountdown(ord.sellerHandoverDeadlineAt);
  });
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
  applyShellPrefs();
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    state = loadState();
    syncLiveTimers();
    render();
  }
});

window.addEventListener("pageshow", () => {
  state = loadState();
  syncLiveTimers();
  render();
});

setInterval(syncLiveTimers, 1000);

render();
