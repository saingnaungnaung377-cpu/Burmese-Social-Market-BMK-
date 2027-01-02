function normalizeWarehouseItem(item, index = 0) {
  const rawPrice = Number(item?.price || 0);
  const category = item?.category || inferCategory(item?.title || "", item?.folder || "");
  const folder = item?.folder || (category === "Auction" ? "Auction Wins" : "");
  const purchasedAt = item?.purchasedAt || new Date().toISOString();
  const storageFeeRate = Number(item?.storageFeeRate ?? WAREHOUSE_STORAGE_RATE);
  const storageCycleMs = Number(item?.storageCycleMs ?? WAREHOUSE_STORAGE_CYCLE_MS);
  const nextStorageFeeAt =
    item?.nextStorageFeeAt || new Date(new Date(purchasedAt).getTime() + storageCycleMs).toISOString();

  return {
    id: item?.id || `wh_${Date.now()}_${index}`,
    orderId: item?.orderId || "",
    title: item?.title || "Warehouse Item",
    price: rawPrice,
    emoji: item?.emoji || "📦",
    mediaUrl: item?.mediaUrl || "",
    seller: item?.seller || "BMK Official",
    city: item?.city || "Yangon",
    category,
    folder,
    lockedAction: item?.lockedAction || null,
    status: item?.status || "In Warehouse",
    purchasedAt,
    withdrawDeadline:
      item?.withdrawDeadline || new Date(Date.now() + WITHDRAW_WINDOW_MS).toISOString(),
    storageFeeRate,
    storageCycleMs,
    nextStorageFeeAt,
    storageFeeAccruedMMK: Number(item?.storageFeeAccruedMMK || 0)
  };
}

function applyExpiredStorageFees(shouldRender = false) {
  const now = Date.now();
  let changed = false;

  state.warehouse = (state.warehouse || []).map((raw, i) => {
    const item = normalizeWarehouseItem(raw, i);
    if (
      ["Soldout (Pending Delivery)", "Withdrawn", "Listed Resell", "In Auction", "In Box Auction"].includes(
        item.status
      )
    ) {
      return item;
    }

    let nextFeeMs = new Date(item.nextStorageFeeAt).getTime();
    if (!Number.isFinite(nextFeeMs)) {
      nextFeeMs = now + item.storageCycleMs;
    }

    let cycles = 0;
    while (now >= nextFeeMs && cycles < 30) {
      const fee = Math.max(100, Math.round(Number(item.price || 0) * item.storageFeeRate));
      item.storageFeeAccruedMMK = (item.storageFeeAccruedMMK || 0) + fee;
      nextFeeMs += item.storageCycleMs;
      cycles += 1;
      changed = true;
    }

    item.nextStorageFeeAt = new Date(nextFeeMs).toISOString();
    return item;
  });

  if (changed) {
    saveState();
    if (shouldRender && typeof render === "function") render();
  }
}

function getWarehouseDisplayStatus(item) {
  if (state.boxDraftIds.includes(item.id) || item.lockedAction === "box") {
    return "Box Draft (Locked)";
  }
  return item.status || "In Warehouse";
}

function renderWarehouse() {
  state.warehouse = (state.warehouse || []).map(normalizeWarehouseItem);
  const activeTab = state.warehouseFilter || "all";
  const activeFolder = state.warehouseFolder || "all";
  const activeCat = state.warehouseCategory || "all";

  const visibleItems = state.warehouse.filter((item) => {
    const isSoldout = item.status === "Soldout (Pending Delivery)";
    if (activeTab === "soldout" && !isSoldout) return false;
    if (activeTab === "active" && isSoldout) return false;
    if (activeFolder !== "all" && (item.folder || "Unsorted") !== activeFolder) return false;
    if (activeCat !== "all" && (item.category || "General") !== activeCat) return false;
    return true;
  });

  const folders = ["all", ...Array.from(new Set(state.warehouse.map((x) => x.folder || "Unsorted")))];
  const categories = ["all", ...Array.from(new Set(state.warehouse.map((x) => x.category || "General")))];
  const boxCount = state.boxDraftIds.length;

  const boxBarHtml = `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div>
        <strong>📦 Box Auction Draft: ${boxCount} items</strong>
        <div class="muted">ပစ္စည်း ၂ မျိုးနဲ့အထက် ရွေးပြီး Box လေလံတင်နိုင်သည်။</div>
      </div>
      <div style="display:flex;gap:8px">
        ${boxCount ? `<button type="button" id="clearBoxDraftBtn" class="btn btn-soft">Clear</button>` : ""}
        <button type="button" id="openBoxAuctionBtn" class="btn btn-primary" ${boxCount < 2 ? "disabled" : ""}>Create Box Lot</button>
      </div>
    </div>
  `;

  const filtersHtml = `
    <div class="card">
      <div class="chips" style="margin-bottom:8px">
        ${[
          ["all", "All"],
          ["active", "In Storage"],
          ["soldout", "Soldout"]
        ]
          .map(
            ([k, label]) =>
              `<button type="button" class="chip ${activeTab === k ? "active" : ""}" data-wh-tab="${k}">${label}</button>`
          )
          .join("")}
      </div>
      <div class="chips" style="margin-bottom:8px">
        ${folders
          .map(
            (f) =>
              `<button type="button" class="chip ${activeFolder === f ? "active" : ""}" data-wh-folder="${escapeHtml(f)}">${f === "all" ? "Folder: All" : escapeHtml(f)}</button>`
          )
          .join("")}
      </div>
      <div class="chips">
        ${categories
          .map(
            (c) =>
              `<button type="button" class="chip ${activeCat === c ? "active" : ""}" data-wh-cat="${escapeHtml(c)}">${c === "all" ? "Cat: All" : escapeHtml(c)}</button>`
          )
          .join("")}
      </div>
    </div>
  `;

  const itemsHtml = visibleItems.length
    ? visibleItems
        .map((item) => {
          const isSoldout = item.status === "Soldout (Pending Delivery)";
          const isLockedBox = state.boxDraftIds.includes(item.id) || item.lockedAction === "box";
          const canOperate =
            !isSoldout &&
            !["Withdrawn", "Listed Resell", "In Auction", "In Box Auction"].includes(item.status);

          return `
          <div class="card">
            <div class="card-row">
              <div>
                <strong>${escapeHtml(item.emoji)} ${escapeHtml(item.title)}</strong>
                <div class="muted">Value: <span class="price">${formatMMK(item.price)}</span> · Folder: ${escapeHtml(item.folder || "Unsorted")} · Cat: ${escapeHtml(item.category)}</div>
                <div class="muted" style="font-size:11px">🕒 ${escapeHtml(formatDateTimeLabel(item.purchasedAt))} · Storage Fee Accrued: ${formatMMK(item.storageFeeAccruedMMK || 0)}</div>
              </div>
              <span class="status-badge ${isSoldout ? "courier" : "done"}">${escapeHtml(getWarehouseDisplayStatus(item))}</span>
            </div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-soft" data-wh-folder-edit="${escapeHtml(item.id)}">Folder</button>
              ${
                canOperate
                  ? `
                    <button type="button" class="btn btn-soft" data-wh-withdraw="${escapeHtml(item.id)}" ${isLockedBox ? "disabled" : ""}>Withdraw</button>
                    <button type="button" class="btn btn-soft" data-wh-resell="${escapeHtml(item.id)}" ${isLockedBox ? "disabled" : ""}>Resell</button>
                    <button type="button" class="btn btn-soft" data-wh-auction="${escapeHtml(item.id)}" ${isLockedBox ? "disabled" : ""}>Auction</button>
                    <button type="button" class="btn ${isLockedBox ? "btn-accent" : "btn-primary"}" data-wh-box-add="${escapeHtml(item.id)}">${isLockedBox ? "In Box ✓" : "+ Box"}</button>
                  `
                  : ""
              }
            </div>
          </div>
        `;
        })
        .join("")
    : `<div class="card muted">Warehouse ထဲတွင် သက်ဆိုင်ရာ ပစ္စည်း မရှိသေးပါ။</div>`;

  return `${boxBarHtml}${filtersHtml}${itemsHtml}`;
}
