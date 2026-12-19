/* App bootstrap, routing, role PIN gate (NFR-B6), toast notifications, and service worker registration. */
(function () {
  let activeView = "student";
  const unlockedRoles = { operator: false, admin: false };

  function toast(message, type) {
    const root = document.getElementById("toastRoot");
    const el = document.createElement("div");
    el.className = "toast " + (type || "");
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function showPinModal(role, onSuccess) {
    const state = window.CanteenStore.getState();
    const expectedPin = role === "admin" ? state.config.adminPin : state.config.operatorPin;
    const modalRoot = document.getElementById("modalRoot");
    modalRoot.classList.remove("hidden");
    modalRoot.innerHTML = `
      <div class="modal-card">
        <h3 class="card-title" style="margin-bottom: 4px;">${role === "admin" ? "Admin" : "Operator"} Access</h3>
        <p class="card-sub">Protected view (NFR-B6). Demo PIN: <strong>${expectedPin}</strong> (change via Google Apps Script Properties for live campus use).</p>
        <form id="pinForm" style="margin-top: 14px;">
          <div class="field">
            <label for="pinInput">Enter 4-digit PIN</label>
            <input class="input" id="pinInput" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" autofocus required />
          </div>
          <div style="display: flex; gap: 8px; justify-content: flex-end;">
            <button type="button" class="btn btn-outline" id="pinCancelBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Unlock</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById("pinCancelBtn").addEventListener("click", () => {
      modalRoot.classList.add("hidden");
      syncTabButtons();
    });

    document.getElementById("pinForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("pinInput").value.trim();
      if (val === expectedPin) {
        unlockedRoles[role] = true;
        modalRoot.classList.add("hidden");
        onSuccess();
      } else {
        toast("Incorrect PIN. Please try again.", "error");
      }
    });
  }

  function syncTabButtons() {
    document.querySelectorAll(".role-tab[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === activeView);
    });
  }

  function render() {
    syncTabButtons();
    const root = document.getElementById("appRoot");
    if (activeView === "student") window.StudentView.render(root);
    else if (activeView === "operator") window.OperatorView.render(root);
    else if (activeView === "admin") window.AdminView.render(root);
  }

  function switchView(view) {
    if ((view === "operator" || view === "admin") && !unlockedRoles[view]) {
      showPinModal(view, () => {
        activeView = view;
        render();
      });
      return;
    }
    activeView = view;
    render();
  }

  window.AppUI = { toast, switchView };

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".role-tab[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    const dismiss = document.getElementById("dismissBannerBtn");
    if (dismiss) {
      dismiss.addEventListener("click", () => {
        document.getElementById("modeBanner").classList.add("hidden");
      });
    }

    window.CanteenStore.subscribe(() => render());
    render();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => null);
    }
  });
})();
