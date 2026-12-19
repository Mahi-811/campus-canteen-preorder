/* Canteen Operator View: FR-B11 through FR-B15 — intentionally simple, high-contrast buttons. */
(function () {
  let opTab = "orders"; // orders | menu | slots

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function statusBadgeClass(status) {
    return "badge badge-" + String(status || "").toLowerCase().replace(/[^a-z]+/g, "-");
  }

  function computePrepTotals(orders) {
    const map = {};
    orders
      .filter((o) => ["Placed", "Preparing", "Ready"].includes(o.status))
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          map[it.name] = (map[it.name] || 0) + it.quantity;
        });
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }

  function renderOrdersBoard(state) {
    const activeOrders = state.orders.filter((o) => o.status !== "Cancelled");
    if (activeOrders.length === 0) {
      return `<div class="card empty-state">No active orders yet.</div>`;
    }

    return state.slots
      .map((slot) => {
        const slotOrders = state.orders.filter((o) => o.slot_id === slot.slot_id);
        if (slotOrders.length === 0) return "";
        const prep = computePrepTotals(slotOrders);
        const used = window.CanteenStore.getSlotUsedCount(slot.slot_id);

        return `
          <section class="card" style="margin-bottom: 14px;">
            <div class="card-header">
              <div>
                <h3 class="card-title">${esc(slot.start_time)} - ${esc(slot.end_time)} · ${esc(slot.label)}</h3>
                <p class="card-sub">${used} / ${slot.capacity} orders booked</p>
              </div>
              <span class="badge ${used >= slot.capacity ? "badge-sold-out" : "badge-available"}">
                ${used >= slot.capacity ? "Slot Full" : slot.capacity - used + " open"}
              </span>
            </div>

            ${
              prep.length > 0
                ? `<div style="font-size: 12px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Item Prep Totals (Active Orders)</div>
                   <div class="prep-chips">
                     ${prep.map(([name, qty]) => `<span class="prep-chip">${qty}x ${esc(name)}</span>`).join("")}
                   </div>`
                : `<p class="help-text">All orders in this slot are completed.</p>`
            }

            ${slotOrders
              .map(
                (o) => `
                  <article class="order-row">
                    <div class="order-row-top">
                      <div>
                        <strong>${esc(o.order_id)}</strong>
                        <span class="help-text" style="margin-left: 8px;">${esc(o.user_id)} · &#8377;${o.total} (${esc(o.payment_mode)})</span>
                      </div>
                      <span class="${statusBadgeClass(o.status)}">${esc(o.status)}</span>
                    </div>
                    <div class="order-items-line">${(o.items || []).map((i) => `<strong>${i.quantity}x</strong> ${esc(i.name)}`).join(", ")}</div>
                    <div class="order-actions">
                      ${o.status === "Placed" ? `<button type="button" class="btn btn-primary btn-sm" data-status="${esc(o.order_id)}|Preparing">Start Preparing</button>` : ""}
                      ${o.status === "Preparing" || o.status === "Placed" ? `<button type="button" class="btn btn-outline btn-sm" data-status="${esc(o.order_id)}|Ready">Mark Ready</button>` : ""}
                      ${o.status === "Ready" ? `<button type="button" class="btn btn-primary btn-sm" data-status="${esc(o.order_id)}|Collected">Mark Collected</button>` : ""}
                      ${["Placed", "Preparing", "Ready"].includes(o.status) ? `<button type="button" class="btn btn-danger btn-sm" data-status="${esc(o.order_id)}|No-Show">No-Show</button>` : ""}
                      ${["Placed", "Preparing"].includes(o.status) ? `<button type="button" class="btn btn-outline btn-sm" data-status="${esc(o.order_id)}|Cancelled">Cancel</button>` : ""}
                    </div>
                  </article>
                `
              )
              .join("")}
          </section>
        `;
      })
      .join("");
  }

  function renderMenuControl(state) {
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Live Menu Availability</h3>
            <p class="card-sub">Tap once to mark an item sold out or back in stock. Updates instantly for students.</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Price</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.menu
                .map(
                  (m) => `
                    <tr>
                      <td><strong>${esc(m.name)}</strong></td>
                      <td>${esc(m.category)}</td>
                      <td>&#8377;${m.price}</td>
                      <td><span class="badge ${m.available ? "badge-available" : "badge-sold-out"}">${m.available ? "Available" : "Sold Out"}</span></td>
                      <td>
                        <button type="button" class="btn ${m.available ? "btn-danger" : "btn-primary"} btn-sm" data-toggle-item="${esc(m.item_id)}">
                          ${m.available ? "Mark Sold Out" : "Mark Available"}
                        </button>
                      </td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <form id="addMenuItemForm" style="margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border);">
          <h4 style="margin: 0 0 10px; font-size: 14px;">Add New Menu Item</h4>
          <div class="grid-3">
            <input class="input" name="name" placeholder="Item name (e.g., Poha)" required />
            <select name="category">
              <option>Snacks</option>
              <option>Beverages</option>
              <option>Quick Bites</option>
              <option>Meals</option>
            </select>
            <div style="display: flex; gap: 8px;">
              <input class="input" name="price" type="number" min="1" placeholder="Price (INR)" required style="flex: 1;" />
              <button type="submit" class="btn btn-primary btn-sm">Add</button>
            </div>
          </div>
        </form>
      </div>
    `;
  }

  function renderSlotControl(state) {
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Pickup Slot Capacity</h3>
            <p class="card-sub">Adjust max orders per 10-minute break window to match kitchen throughput (no code needed).</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Slot</th>
                <th>Window</th>
                <th>Booked</th>
                <th>Max Capacity</th>
                <th>Adjust</th>
              </tr>
            </thead>
            <tbody>
              ${state.slots
                .map((s) => {
                  const used = window.CanteenStore.getSlotUsedCount(s.slot_id);
                  return `
                    <tr>
                      <td><strong>${esc(s.label)}</strong></td>
                      <td>${esc(s.start_time)} - ${esc(s.end_time)}</td>
                      <td>${used}</td>
                      <td><strong>${s.capacity}</strong></td>
                      <td style="display: flex; gap: 6px;">
                        <button type="button" class="btn btn-outline btn-sm" data-cap="${esc(s.slot_id)}|${Math.max(1, s.capacity - 1)}">-1</button>
                        <button type="button" class="btn btn-outline btn-sm" data-cap="${esc(s.slot_id)}|${s.capacity + 1}">+1</button>
                        <button type="button" class="btn btn-outline btn-sm" data-cap="${esc(s.slot_id)}|${s.capacity + 5}">+5</button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  window.OperatorView = {
    render: (container) => {
      const state = window.CanteenStore.getState();
      const pendingCount = state.orders.filter((o) => ["Placed", "Preparing", "Ready"].includes(o.status)).length;

      container.innerHTML = `
        <div class="card-header" style="margin-bottom: 14px;">
          <div>
            <h2 style="margin: 0; font-size: 20px;">Operator Kitchen Board</h2>
            <p class="card-sub">${pendingCount} active ${pendingCount === 1 ? "order" : "orders"} across break slots</p>
          </div>
          <div class="sub-nav" style="margin-bottom: 0;">
            <button type="button" class="pill-btn ${opTab === "orders" ? "active" : ""}" data-optab="orders">Orders by Slot</button>
            <button type="button" class="pill-btn ${opTab === "menu" ? "active" : ""}" data-optab="menu">Menu Stock</button>
            <button type="button" class="pill-btn ${opTab === "slots" ? "active" : ""}" data-optab="slots">Slot Limits</button>
          </div>
        </div>

        ${opTab === "orders" ? renderOrdersBoard(state) : opTab === "menu" ? renderMenuControl(state) : renderSlotControl(state)}
      `;

      container.querySelectorAll("[data-optab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          opTab = btn.dataset.optab;
          window.OperatorView.render(container);
        });
      });

      container.querySelectorAll("[data-status]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [orderId, newStatus] = btn.dataset.status.split("|");
          try {
            window.CanteenStore.updateOrderStatus(orderId, newStatus);
            window.AppUI.toast(`${orderId} updated to ${newStatus}.`, "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
      });

      container.querySelectorAll("[data-toggle-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          try {
            const item = window.CanteenStore.toggleMenuAvailability(btn.dataset.toggleItem);
            window.AppUI.toast(`${item.name} is now ${item.available ? "Available" : "Sold Out"}.`, "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
      });

      container.querySelectorAll("[data-cap]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [slotId, cap] = btn.dataset.cap.split("|");
          try {
            window.CanteenStore.updateSlotCapacity(slotId, cap);
            window.AppUI.toast("Slot capacity updated.", "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
      });

      const addForm = document.getElementById("addMenuItemForm");
      if (addForm) {
        addForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(addForm);
          try {
            window.CanteenStore.addMenuItem({
              name: fd.get("name"),
              category: fd.get("category"),
              price: fd.get("price")
            });
            window.AppUI.toast("Menu item added.", "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
      }
    }
  };
})();
