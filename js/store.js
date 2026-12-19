/* State store with localStorage persistence, retry error handling (NFR-B4),
   CSV export (FR-B19), and optional Google Apps Script sync adapter. */
(function () {
  const STORAGE_KEY = "campus_canteen_preorder_v1";
  const USER_KEY = "campus_canteen_active_user_v1";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(window.CANTEEN_SEED);
      const parsed = JSON.parse(raw);
      return Object.assign(clone(window.CANTEEN_SEED), parsed);
    } catch (err) {
      console.error("Failed to parse saved state, falling back to seed:", err);
      return clone(window.CANTEEN_SEED);
    }
  }

  let state = loadState();
  let simulateFailure = false;
  const listeners = new Set();

  function notify() {
    listeners.forEach((fn) => fn(state));
  }

  function saveState() {
    if (simulateFailure) {
      throw new Error("Simulated connection error while saving order. Please retry.");
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      notify();
      syncToSheetsIfConfigured();
    } catch (err) {
      throw new Error("Storage write failed: " + (err.message || "Unknown error"));
    }
  }

  async function syncToSheetsIfConfigured() {
    const endpoint = state.config && state.config.sheetsEndpoint;
    if (!endpoint) return;
    try {
      await fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "syncSnapshot", payload: state })
      });
    } catch (err) {
      console.warn("Background Sheets sync skipped:", err.message);
    }
  }

  function escapeCsvCell(val) {
    const s = val == null ? "" : String(val);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toCsv(headers, rows) {
    const head = headers.map(escapeCsvCell).join(",");
    const body = rows.map((r) => headers.map((h) => escapeCsvCell(r[h])).join(",")).join("\n");
    return head + "\n" + body;
  }

  function nextId(prefix, existing, key) {
    let max = 0;
    existing.forEach((item) => {
      const m = String(item[key] || "").match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return prefix + String(max + 1).padStart(3, "0");
  }

  window.CanteenStore = {
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setSimulateFailure: (flag) => {
      simulateFailure = Boolean(flag);
    },
    isSimulatingFailure: () => simulateFailure,

    // Active student session (FR-B1)
    getActiveUser: () => {
      try {
        const uid = localStorage.getItem(USER_KEY);
        if (!uid) return null;
        return state.users.find((u) => u.user_id === uid) || null;
      } catch {
        return null;
      }
    },
    signInStudent: (name, contact) => {
      const cleanName = name.trim();
      const cleanContact = contact.trim().toLowerCase();
      if (!cleanName || !cleanContact) {
        throw new Error("Please enter your name and phone number or college email.");
      }
      let user = state.users.find((u) => u.contact.toLowerCase() === cleanContact);
      if (!user) {
        user = {
          user_id: nextId("U", state.users, "user_id"),
          name: cleanName,
          contact: cleanContact,
          created_at: new Date().toISOString()
        };
        state.users.push(user);
      } else {
        user.name = cleanName;
      }
      saveState();
      localStorage.setItem(USER_KEY, user.user_id);
      return user;
    },
    signOutStudent: () => {
      localStorage.removeItem(USER_KEY);
      notify();
    },
    // NFR-B5: Delete personal data on request
    deleteUserData: (userId) => {
      state.users = state.users.filter((u) => u.user_id !== userId);
      state.orders = state.orders.map((o) =>
        o.user_id === userId ? Object.assign({}, o, { user_id: "DELETED" }) : o
      );
      localStorage.removeItem(USER_KEY);
      saveState();
    },

    // Slot active order count (FR-B5)
    getSlotUsedCount: (slotId) => {
      return state.orders.filter(
        (o) => o.slot_id === slotId && o.status !== "Cancelled"
      ).length;
    },

    // Create order (FR-B3..B6, FR-B16)
    placeOrder: ({ userId, slotId, paymentMode, cartItems }) => {
      if (!userId) throw new Error("Please sign in before placing an order.");
      if (!cartItems || cartItems.length === 0) throw new Error("Add at least one item to your cart.");
      const slot = state.slots.find((s) => s.slot_id === slotId);
      if (!slot) throw new Error("Please select a valid pickup slot.");

      const used = window.CanteenStore.getSlotUsedCount(slotId);
      if (used >= slot.capacity) {
        throw new Error(`Slot ${slot.start_time}-${slot.end_time} is full. Please choose another slot.`);
      }

      // Re-verify live menu availability
      const lineItems = cartItems.map((ci) => {
        const menuItem = state.menu.find((m) => m.item_id === ci.item_id);
        if (!menuItem || !menuItem.available) {
          throw new Error(`${ci.name} is currently sold out. Please remove it from your cart.`);
        }
        return {
          item_id: menuItem.item_id,
          name: menuItem.name,
          quantity: ci.quantity,
          unit_price: menuItem.price
        };
      });

      const total = lineItems.reduce((sum, li) => sum + li.unit_price * li.quantity, 0);
      const order = {
        order_id: nextId("ORD-", state.orders, "order_id"),
        user_id: userId,
        slot_id: slotId,
        status: "Placed",
        payment_mode: paymentMode === "Cash" ? "Cash" : "UPI",
        total,
        created_at: new Date().toISOString(),
        items: lineItems
      };

      state.orders.unshift(order);
      try {
        saveState();
      } catch (err) {
        // Roll back in-memory mutation if persistence failed (NFR-B4)
        state.orders.shift();
        throw err;
      }
      return order;
    },

    // Status update (FR-B8, FR-B12)
    updateOrderStatus: (orderId, newStatus) => {
      const order = state.orders.find((o) => o.order_id === orderId);
      if (!order) throw new Error("Order not found.");
      const prev = order.status;
      order.status = newStatus;
      try {
        saveState();
      } catch (err) {
        order.status = prev;
        throw err;
      }
      return order;
    },

    // Feedback rating (FR-B10)
    submitFeedback: (orderId, rating, comment) => {
      const num = parseInt(rating, 10);
      if (Number.isNaN(num) || num < 1 || num > 5) {
        throw new Error("Please select a rating from 1 to 5.");
      }
      const existing = state.feedback.find((f) => f.order_id === orderId);
      const entry = {
        order_id: orderId,
        rating: num,
        comment: (comment || "").trim(),
        submitted_at: new Date().toISOString()
      };
      if (existing) {
        Object.assign(existing, entry);
      } else {
        state.feedback.push(entry);
      }
      saveState();
      return entry;
    },

    // Menu management (FR-B13, NFR-B8)
    toggleMenuAvailability: (itemId) => {
      const item = state.menu.find((m) => m.item_id === itemId);
      if (!item) return;
      item.available = !item.available;
      saveState();
      return item;
    },
    addMenuItem: ({ name, category, price }) => {
      const cleanName = name.trim();
      const numPrice = Number(price);
      if (!cleanName || Number.isNaN(numPrice) || numPrice <= 0) {
        throw new Error("Provide a valid item name and positive price.");
      }
      const item = {
        item_id: nextId("M", state.menu, "item_id"),
        name: cleanName,
        category: category || "Snacks",
        price: Math.round(numPrice),
        available: true
      };
      state.menu.push(item);
      saveState();
      return item;
    },

    // Slot capacity (FR-B14, NFR-B8)
    updateSlotCapacity: (slotId, capacity) => {
      const slot = state.slots.find((s) => s.slot_id === slotId);
      const val = parseInt(capacity, 10);
      if (!slot || Number.isNaN(val) || val < 1 || val > 200) {
        throw new Error("Capacity must be between 1 and 200.");
      }
      slot.capacity = val;
      saveState();
      return slot;
    },

    // Wait-time sampling (FR-B17, FR-B18)
    addWaitSample: ({ phase, slotId, waitMinutes, notes }) => {
      const mins = Number(waitMinutes);
      if (Number.isNaN(mins) || mins <= 0 || mins > 120) {
        throw new Error("Enter a valid wait time in minutes.");
      }
      const sample = {
        sample_id: nextId("WT-", state.waitTimes, "sample_id"),
        phase: phase === "pilot_preorder" ? "pilot_preorder" : "baseline",
        slot_id: slotId || "S03",
        wait_minutes: Math.round(mins * 10) / 10,
        sample_date: new Date().toISOString().slice(0, 10),
        notes: (notes || "").trim()
      };
      state.waitTimes.unshift(sample);
      saveState();
      return sample;
    },

    // Pilot survey feedback form (FR-B20)
    addSurveyResponse: ({ yearGroup, peakBreak, typicalWaitMin, wouldUse, painPoint }) => {
      const waitNum = Number(typicalWaitMin);
      if (Number.isNaN(waitNum) || waitNum <= 0) {
        throw new Error("Enter typical wait time in minutes.");
      }
      const resp = {
        response_id: nextId("SR-", state.survey, "response_id"),
        year_group: yearGroup || "2nd Year",
        peak_break: peakBreak || "12:10-12:30",
        typical_wait_min: waitNum,
        would_use_preorder: wouldUse || "Yes",
        top_pain_point: (painPoint || "").trim(),
        submitted_at: new Date().toISOString()
      };
      state.survey.unshift(resp);
      saveState();
      return resp;
    },

    // Config update (NFR-B8)
    updateConfig: (patch) => {
      state.config = Object.assign({}, state.config, patch);
      saveState();
    },

    // Reset demo data
    resetDemo: () => {
      state = clone(window.CANTEEN_SEED);
      simulateFailure = false;
      localStorage.removeItem(USER_KEY);
      saveState();
    },

    // Exports (FR-B19, anonymized users per NFR-B5)
    exportCsv: (tableName) => {
      if (tableName === "orders") {
        const rows = state.orders.map((o) => ({
          order_id: o.order_id,
          user_id: o.user_id,
          slot_id: o.slot_id,
          status: o.status,
          payment_mode: o.payment_mode,
          total: o.total,
          created_at: o.created_at
        }));
        downloadFile("orders.csv", toCsv(["order_id", "user_id", "slot_id", "status", "payment_mode", "total", "created_at"], rows), "text/csv;charset=utf-8");
      } else if (tableName === "order_items") {
        const rows = [];
        state.orders.forEach((o) => {
          (o.items || []).forEach((it) => {
            rows.push({ order_id: o.order_id, item_id: it.item_id, quantity: it.quantity, unit_price: it.unit_price });
          });
        });
        downloadFile("order_items.csv", toCsv(["order_id", "item_id", "quantity", "unit_price"], rows), "text/csv;charset=utf-8");
      } else if (tableName === "users_anonymized") {
        const rows = state.users.map((u, idx) => ({
          user_id: u.user_id,
          display_label: "Student " + String(idx + 1).padStart(2, "0"),
          contact_masked: "anon-" + u.user_id.toLowerCase(),
          created_at: u.created_at
        }));
        downloadFile("users_anonymized.csv", toCsv(["user_id", "display_label", "contact_masked", "created_at"], rows), "text/csv;charset=utf-8");
      } else if (tableName === "wait_times") {
        downloadFile("wait_times.csv", toCsv(["sample_id", "phase", "sample_date", "slot_id", "wait_minutes", "notes"], state.waitTimes), "text/csv;charset=utf-8");
      } else if (tableName === "feedback") {
        downloadFile("feedback.csv", toCsv(["order_id", "rating", "comment", "submitted_at"], state.feedback), "text/csv;charset=utf-8");
      } else if (tableName === "survey") {
        downloadFile("survey_responses.csv", toCsv(["response_id", "year_group", "peak_break", "typical_wait_min", "would_use_preorder", "top_pain_point", "submitted_at"], state.survey), "text/csv;charset=utf-8");
      } else if (tableName === "json_snapshot") {
        const sanitized = clone(state);
        sanitized.users = sanitized.users.map((u, i) => ({
          user_id: u.user_id,
          display_label: "Student " + String(i + 1).padStart(2, "0"),
          created_at: u.created_at
        }));
        downloadFile("canteen_pilot_anonymized.json", JSON.stringify(sanitized, null, 2), "application/json");
      }
    }
  };
})();
