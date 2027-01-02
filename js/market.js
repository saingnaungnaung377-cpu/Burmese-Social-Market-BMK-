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
