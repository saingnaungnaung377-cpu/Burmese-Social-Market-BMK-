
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
