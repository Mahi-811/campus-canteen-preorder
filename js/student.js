/* Student view: FR-B1 through FR-B10 + FR-B20 feedback form + NFR-B5 Delete My Data. */
(function () {
  let subTab = "order"; // order | orders | feedback
  let category = "All";
  let cart = {}; // item_id -> qty
  let selectedSlotId = null;
  let paymentMode = "UPI";
  let lastOrderError = null;
  let lastConfirmedOrder = null;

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

  function formatSlot(state, slotId) {
    const s = state.slots.find((x) => x.slot_id === slotId);
    return s ? `${s.start_time} - ${s.end_time} (${s.label})` : slotId;
  }

  function renderStepper(status) {
    if (status === "Cancelled" || status === "No-Show") {
      return `<div class="help-text" style="color: var(--red); font-weight: 600;">Status: ${esc(status)}</div>`;
    }
    const steps = ["Placed", "Preparing", "Ready", "Collected"];
    const idx = steps.indexOf(status);
    return `<div class="stepper">${steps
      .map((s, i) => `<div class="step-node ${i <= idx ? "done" : ""}">${s}</div>`)
      .join("")}</div>`;
  }

  function getCartItems(state) {
    const list = [];
    Object.keys(cart).forEach((itemId) => {
      const qty = cart[itemId];
      if (!qty || qty <= 0) return;
      const item = state.menu.find((m) => m.item_id === itemId);
      if (item && item.available) {
        list.push(Object.assign({}, item, { quantity: qty }));
      }
    });
    return list;
  }

  function renderSignInCard() {
    return `
      <div class="card" style="max-width: 480px; margin: 20px auto;">
        <h2 class="card-title" style="font-size: 20px;">Sign in to Pre-Order</h2>
        <p class="card-sub">Fast checkout in under 60 seconds. Pay Cash or UPI at the pickup counter.</p>
        <form id="studentSignInForm" style="margin-top: 16px;">
          <div class="field">
            <label for="stuName">Full Name</label>
            <input class="input" id="stuName" name="name" placeholder="e.g., Aarav Sharma" required />
          </div>
          <div class="field">
            <label for="stuContact">Phone Number or College Email</label>
            <input class="input" id="stuContact" name="contact" placeholder="e.g., aarav@college.edu or 9876543210" required />
          </div>
          <p class="help-text" style="margin-bottom: 14px;">
            <strong>Privacy notice:</strong> Only your name and contact are stored to identify your pickup order. No payment info is collected, and you can delete your data anytime from My Orders.
          </p>
          <button type="submit" class="btn btn-primary btn-block">Continue to Menu</button>
          <button type="button" id="demoQuickSignIn" class="btn btn-outline btn-block" style="margin-top: 8px;">Try with Demo Student Account</button>
        </form>
      </div>
    `;
  }

  function renderOrderConfirmation(state, order) {
    return `
      <div class="card" style="border: 2px solid var(--primary); margin-bottom: 16px;">
        <div class="card-header">
          <div>
            <span class="badge badge-ready">Order Confirmed</span>
            <h3 class="card-title" style="margin-top: 6px;">Order ${esc(order.order_id)}</h3>
          </div>
          <button class="btn btn-outline btn-sm" id="dismissConfirmBtn" type="button">New Order</button>
        </div>
        <p class="card-sub">Show this Order ID at the dedicated pre-order pickup counter.</p>
        <div style="margin: 12px 0; padding: 12px; background: var(--surface-subtle); border-radius: 10px; font-size: 13.5px;">
          <div><strong>Pickup Slot:</strong> ${esc(formatSlot(state, order.slot_id))}</div>
          <div><strong>Payment at Pickup:</strong> ${esc(order.payment_mode)} — <strong>&#8377;${order.total}</strong></div>
          <div style="margin-top: 6px;"><strong>Items:</strong> ${order.items.map((i) => `${i.quantity}x ${esc(i.name)}`).join(", ")}</div>
        </div>
        ${renderStepper(order.status)}
        <button class="btn btn-primary btn-sm" id="goToMyOrdersBtn" type="button">Track Order Status</button>
      </div>
    `;
  }

  function renderOrderTab(state, user) {
    const categories = ["All"].concat(Array.from(new Set(state.menu.map((m) => m.category))));
    const visibleMenu = category === "All" ? state.menu : state.menu.filter((m) => m.category === category);
    const cartItems = getCartItems(state);
    const total = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const totalQty = cartItems.reduce((s, i) => s + i.quantity, 0);

    if (!selectedSlotId) {
      const firstOpen = state.slots.find((s) => window.CanteenStore.getSlotUsedCount(s.slot_id) < s.capacity);
      if (firstOpen) selectedSlotId = firstOpen.slot_id;
    }

    return `
      ${lastConfirmedOrder ? renderOrderConfirmation(state, lastConfirmedOrder) : ""}
      <div class="student-layout">
        <section>
          <div class="sub-nav" style="margin-bottom: 12px;">
            ${categories
              .map(
                (cat) => `<button type="button" class="pill-btn ${cat === category ? "active" : ""}" data-cat="${esc(cat)}">${esc(cat)}</button>`
              )
              .join("")}
          </div>
          <div class="menu-grid">
            ${visibleMenu
              .map((item) => {
                const qty = cart[item.item_id] || 0;
                return `
                  <article class="menu-card ${item.available ? "" : "sold-out"}">
                    <div class="menu-top">
                      <div>
                        <h3 class="menu-name">${esc(item.name)}</h3>
                        <div class="menu-cat">${esc(item.category)}</div>
                      </div>
                      <span class="menu-price">&#8377;${item.price}</span>
                    </div>
                    <div class="menu-actions">
                      <span class="badge ${item.available ? "badge-available" : "badge-sold-out"}">
                        ${item.available ? "Available" : "Sold Out"}
                      </span>
                      ${
                        !item.available
                          ? ""
                          : qty > 0
                          ? `<div class="qty-control">
                               <button type="button" data-dec="${esc(item.item_id)}" aria-label="Decrease quantity">-</button>
                               <span>${qty}</span>
                               <button type="button" data-inc="${esc(item.item_id)}" aria-label="Increase quantity">+</button>
                             </div>`
                          : `<button type="button" class="btn btn-outline btn-sm" data-inc="${esc(item.item_id)}">+ Add</button>`
                      }
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </section>

        <aside class="cart-sticky" id="cartSection">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Your Order</h3>
              <span class="badge badge-neutral">${totalQty} ${totalQty === 1 ? "item" : "items"}</span>
            </div>

            ${
              lastOrderError
                ? `<div class="error-box">
                     <span>${esc(lastOrderError)}</span>
                     <button type="button" class="btn btn-danger btn-sm" id="retryOrderBtn">Retry</button>
                   </div>`
                : ""
            }

            ${
              cartItems.length === 0
                ? `<div class="empty-state" style="padding: 16px 8px;">Add items from the menu to start your pre-order.</div>`
                : `<ul class="cart-list">
                     ${cartItems
                       .map(
                         (ci) => `<li class="cart-row">
                           <span>${ci.quantity}x ${esc(ci.name)}</span>
                           <strong>&#8377;${ci.price * ci.quantity}</strong>
                         </li>`
                       )
                       .join("")}
                   </ul>
                   <div class="total-row">
                     <span>Total (Pay at Pickup)</span>
                     <span>&#8377;${total}</span>
                   </div>`
            }

            <div class="field" style="margin-top: 8px;">
              <label>Choose Pickup Slot</label>
              <div class="slot-grid">
                ${state.slots
                  .map((slot) => {
                    const used = window.CanteenStore.getSlotUsedCount(slot.slot_id);
                    const left = Math.max(0, slot.capacity - used);
                    const full = left === 0;
                    const isSel = selectedSlotId === slot.slot_id && !full;
                    return `
                      <button type="button" class="slot-btn ${isSel ? "selected" : ""}" data-slot="${esc(slot.slot_id)}" ${full ? "disabled" : ""}>
                        <div class="slot-time">${esc(slot.start_time)} - ${esc(slot.end_time)}</div>
                        <div class="slot-meta">${esc(slot.label)} · ${full ? "Full" : left + " left"}</div>
                      </button>
                    `;
                  })
                  .join("")}
              </div>
            </div>

            <div class="field">
              <label for="payModeSelect">Payment Method at Counter</label>
              <select id="payModeSelect">
                <option value="UPI" ${paymentMode === "UPI" ? "selected" : ""}>UPI at pickup</option>
                <option value="Cash" ${paymentMode === "Cash" ? "selected" : ""}>Cash at pickup</option>
              </select>
            </div>

            <button type="button" class="btn btn-primary btn-block" id="placeOrderBtn" ${cartItems.length === 0 ? "disabled" : ""}>
              Place Pre-Order${total > 0 ? " · ₹" + total : ""}
            </button>
            <p class="help-text" style="text-align: center;">Signed in as ${esc(user.name)}. Cancel allowed up to ${state.config.cancelCutoffMinutes} min before slot.</p>
          </div>
        </aside>
      </div>

      ${
        totalQty > 0
          ? `<button type="button" class="mobile-cart-bar" id="mobileCartJump">
               <span>${totalQty} ${totalQty === 1 ? "item" : "items"} in order</span>
               <span>&#8377;${total} · Choose Slot &rarr;</span>
             </button>`
          : ""
      }
    `;
  }

  function renderMyOrdersTab(state, user) {
    const myOrders = state.orders.filter((o) => o.user_id === user.user_id);
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">My Orders &amp; Status</h3>
            <p class="card-sub">Live status updates from the canteen operator counter.</p>
          </div>
          <button type="button" class="btn btn-danger btn-sm" id="deleteMyDataBtn">Delete My Data</button>
        </div>

        ${
          myOrders.length === 0
            ? `<div class="empty-state">You have not placed any orders yet.</div>`
            : myOrders
                .map((order) => {
                  const fb = state.feedback.find((f) => f.order_id === order.order_id);
                  const canCancel = order.status === "Placed";
                  return `
                    <article class="order-row">
                      <div class="order-row-top">
                        <div>
                          <strong>${esc(order.order_id)}</strong>
                          <span class="help-text" style="margin-left: 8px;">${esc(formatSlot(state, order.slot_id))}</span>
                        </div>
                        <span class="${statusBadgeClass(order.status)}">${esc(order.status)}</span>
                      </div>
                      <div class="order-items-line">
                        ${(order.items || []).map((i) => `${i.quantity}x ${esc(i.name)}`).join(", ")} · <strong>&#8377;${order.total}</strong> (${esc(order.payment_mode)})
                      </div>
                      ${renderStepper(order.status)}
                      <div class="order-actions">
                        ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${esc(order.order_id)}">Cancel Order</button>` : ""}
                        <button type="button" class="btn btn-outline btn-sm" data-reorder="${esc(order.order_id)}">Reorder Items</button>
                      </div>
                      ${
                        order.status === "Collected"
                          ? `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border);">
                               ${
                                 fb
                                   ? `<div style="font-size: 13px;"><strong>Your rating:</strong> ${fb.rating}/5 ${fb.comment ? "— " + esc(fb.comment) : ""}</div>`
                                   : `<form class="rating-form" data-rate-order="${esc(order.order_id)}">
                                        <div style="font-size: 12.5px; font-weight: 600; margin-bottom: 6px;">Rate your pickup experience (1-5):</div>
                                        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                                          <select name="rating" style="width: 110px;">
                                            <option value="5">5 - Great</option>
                                            <option value="4">4 - Good</option>
                                            <option value="3">3 - Okay</option>
                                            <option value="2">2 - Slow</option>
                                            <option value="1">1 - Issue</option>
                                          </select>
                                          <input class="input" name="comment" placeholder="Optional comment..." style="flex: 1; min-width: 160px;" />
                                          <button type="submit" class="btn btn-primary btn-sm">Submit Rating</button>
                                        </div>
                                      </form>`
                               }
                             </div>`
                          : ""
                      }
                    </article>
                  `;
                })
                .join("")
        }
      </div>
    `;
  }

  function renderFeedbackTab() {
    return `
      <div class="card" style="max-width: 560px;">
        <h3 class="card-title">Pilot User Feedback Survey</h3>
        <p class="card-sub">Share quick feedback on canteen queues and the pre-ordering MVP (anonymized in exports).</p>
        <form id="pilotSurveyForm" style="margin-top: 14px;">
          <div class="grid-2">
            <div class="field">
              <label for="svYear">Year of Study</label>
              <select id="svYear" name="yearGroup">
                <option>1st Year</option>
                <option selected>2nd Year</option>
                <option>3rd Year</option>
                <option>4th Year</option>
                <option>Postgraduate / Staff</option>
              </select>
            </div>
            <div class="field">
              <label for="svBreak">Usual Break Window</label>
              <select id="svBreak" name="peakBreak">
                <option>10:15-10:25</option>
                <option>11:20-11:30</option>
                <option selected>12:10-12:30</option>
                <option>13:15-13:25</option>
                <option>15:20-15:30</option>
              </select>
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="svWait">Typical Walk-in Wait (minutes)</label>
              <input class="input" id="svWait" name="typicalWaitMin" type="number" min="1" max="60" value="10" required />
            </div>
            <div class="field">
              <label for="svUse">Would you keep using pre-order?</label>
              <select id="svUse" name="wouldUse">
                <option value="Yes">Yes</option>
                <option value="Maybe">Maybe</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="svPain">Biggest pain point or suggestion</label>
            <textarea id="svPain" name="painPoint" placeholder="e.g., Clearer pickup counter sign or in-app UPI payment"></textarea>
          </div>
          <button type="submit" class="btn btn-primary">Submit Feedback</button>
        </form>
      </div>
    `;
  }

  window.StudentView = {
    render: (container) => {
      const state = window.CanteenStore.getState();
      const user = window.CanteenStore.getActiveUser();

      if (!user) {
        container.innerHTML = renderSignInCard();
        document.getElementById("studentSignInForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          try {
            window.CanteenStore.signInStudent(fd.get("name"), fd.get("contact"));
            window.AppUI.toast("Signed in. Ready to order!", "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
        document.getElementById("demoQuickSignIn").addEventListener("click", () => {
          try {
            window.CanteenStore.signInStudent("Student 01", "anon-u001");
            window.AppUI.toast("Signed in with demo student profile.", "success");
          } catch (err) {
            window.AppUI.toast(err.message, "error");
          }
        });
        return;
      }

      container.innerHTML = `
        <div class="hero-strip">
          <div>
            <h2>Skip the break queue.</h2>
            <p>Pick your items, lock a 10-minute pickup slot, and pay Cash or UPI at the counter.</p>
          </div>
          <div class="user-chip">
            <span>${esc(user.name)}</span>
            <button type="button" class="btn btn-sm" id="stuSignOutBtn" style="background: rgba(255,255,255,0.22); color: #fff;">Switch</button>
          </div>
        </div>

        <div class="sub-nav">
          <button type="button" class="pill-btn ${subTab === "order" ? "active" : ""}" data-subtab="order">Menu &amp; Order</button>
          <button type="button" class="pill-btn ${subTab === "orders" ? "active" : ""}" data-subtab="orders">My Orders (${state.orders.filter((o) => o.user_id === user.user_id).length})</button>
          <button type="button" class="pill-btn ${subTab === "feedback" ? "active" : ""}" data-subtab="feedback">Pilot Feedback</button>
        </div>

        ${subTab === "order" ? renderOrderTab(state, user) : subTab === "orders" ? renderMyOrdersTab(state, user) : renderFeedbackTab()}
      `;

      // Bind header / tab events
      document.getElementById("stuSignOutBtn").addEventListener("click", () => {
        window.CanteenStore.signOutStudent();
      });

      container.querySelectorAll("[data-subtab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          subTab = btn.dataset.subtab;
          window.StudentView.render(container);
        });
      });

      // Menu & order tab bindings
      if (subTab === "order") {
        container.querySelectorAll("[data-cat]").forEach((btn) => {
          btn.addEventListener("click", () => {
            category = btn.dataset.cat;
            window.StudentView.render(container);
          });
        });

        container.querySelectorAll("[data-inc]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.inc;
            cart[id] = (cart[id] || 0) + 1;
            lastConfirmedOrder = null;
            window.StudentView.render(container);
          });
        });

        container.querySelectorAll("[data-dec]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.dec;
            if (cart[id] > 1) cart[id] -= 1;
            else delete cart[id];
            window.StudentView.render(container);
          });
        });

        container.querySelectorAll("[data-slot]").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedSlotId = btn.dataset.slot;
            window.StudentView.render(container);
          });
        });

        const paySel = document.getElementById("payModeSelect");
        if (paySel) {
          paySel.addEventListener("change", (e) => {
            paymentMode = e.target.value;
          });
        }

        const placeFn = () => {
          try {
            lastOrderError = null;
            const order = window.CanteenStore.placeOrder({
              userId: user.user_id,
              slotId: selectedSlotId,
              paymentMode,
              cartItems: getCartItems(state)
            });
            cart = {};
            lastConfirmedOrder = order;
            window.AppUI.toast(`Order ${order.order_id} placed!`, "success");
          } catch (err) {
            lastOrderError = err.message;
            window.AppUI.toast(err.message, "error");
            window.StudentView.render(container);
          }
        };

        const placeBtn = document.getElementById("placeOrderBtn");
        if (placeBtn) placeBtn.addEventListener("click", placeFn);

        const retryBtn = document.getElementById("retryOrderBtn");
        if (retryBtn) retryBtn.addEventListener("click", placeFn);

        const dismissConfirm = document.getElementById("dismissConfirmBtn");
        if (dismissConfirm) {
          dismissConfirm.addEventListener("click", () => {
            lastConfirmedOrder = null;
            window.StudentView.render(container);
          });
        }

        const goOrders = document.getElementById("goToMyOrdersBtn");
        if (goOrders) {
          goOrders.addEventListener("click", () => {
            subTab = "orders";
            lastConfirmedOrder = null;
            window.StudentView.render(container);
          });
        }

        const jump = document.getElementById("mobileCartJump");
        if (jump) {
          jump.addEventListener("click", () => {
            document.getElementById("cartSection").scrollIntoView({ behavior: "smooth" });
          });
        }
      }

      // My orders tab bindings
      if (subTab === "orders") {
        container.querySelectorAll("[data-cancel]").forEach((btn) => {
          btn.addEventListener("click", () => {
            try {
              window.CanteenStore.updateOrderStatus(btn.dataset.cancel, "Cancelled");
              window.AppUI.toast("Order cancelled.", "success");
            } catch (err) {
              window.AppUI.toast(err.message, "error");
            }
          });
        });

        container.querySelectorAll("[data-reorder]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const ord = state.orders.find((o) => o.order_id === btn.dataset.reorder);
            if (!ord) return;
            cart = {};
            (ord.items || []).forEach((it) => {
              const menuItem = state.menu.find((m) => m.item_id === it.item_id && m.available);
              if (menuItem) cart[menuItem.item_id] = it.quantity;
            });
            subTab = "order";
            window.AppUI.toast("Available items added to your cart.", "success");
            window.StudentView.render(container);
          });
        });

        container.querySelectorAll(".rating-form").forEach((form) => {
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            try {
              window.CanteenStore.submitFeedback(form.dataset.rateOrder, fd.get("rating"), fd.get("comment"));
              window.AppUI.toast("Thank you for rating your order!", "success");
            } catch (err) {
              window.AppUI.toast(err.message, "error");
            }
          });
        });

        const delBtn = document.getElementById("deleteMyDataBtn");
        if (delBtn) {
          delBtn.addEventListener("click", () => {
            if (confirm("Delete your name and contact details from this browser? Past orders will be anonymized.")) {
              window.CanteenStore.deleteUserData(user.user_id);
              window.AppUI.toast("Your personal data has been deleted.", "success");
            }
          });
        }
      }

      // Survey form
      if (subTab === "feedback") {
        const form = document.getElementById("pilotSurveyForm");
        if (form) {
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            try {
              window.CanteenStore.addSurveyResponse({
                yearGroup: fd.get("yearGroup"),
                peakBreak: fd.get("peakBreak"),
                typicalWaitMin: fd.get("typicalWaitMin"),
                wouldUse: fd.get("wouldUse"),
                painPoint: fd.get("painPoint")
              });
              form.reset();
              window.AppUI.toast("Feedback recorded. Thank you!", "success");
            } catch (err) {
              window.AppUI.toast(err.message, "error");
            }
          });
        }
      }
    }
  };
})();
