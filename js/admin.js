/* Admin & Analytics View: FR-B16 through FR-B20 + Google Sheets sync config + NFR-B4 retry test. */
(function () {
  let stopwatchTimer = null;
  let elapsedSec = 0;
  let running = false;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function computeLiveMetrics(state) {
    const orders = state.orders;
    const uniqueUsers = new Set(orders.map((o) => o.user_id)).size;
    const counts = {};
    orders.forEach((o) => { counts[o.user_id] = (counts[o.user_id] || 0) + 1; });
    const repeatUsers = Object.values(counts).filter((c) => c >= 2).length;
    const repeatRate = uniqueUsers ? ((100 * repeatUsers) / uniqueUsers).toFixed(1) : "0.0";
    const noShows = orders.filter((o) => o.status === "No-Show").length;
    const noShowRate = orders.length ? ((100 * noShows) / orders.length).toFixed(1) : "0.0";
    const avgRating = state.feedback.length
      ? (state.feedback.reduce((s, f) => s + Number(f.rating), 0) / state.feedback.length).toFixed(2)
      : "N/A";
    const base = state.waitTimes.filter((w) => w.phase === "baseline");
    const pilot = state.waitTimes.filter((w) => w.phase === "pilot_preorder");
    const baseAvg = base.length ? base.reduce((s, w) => s + w.wait_minutes, 0) / base.length : 0;
    const pilotAvg = pilot.length ? pilot.reduce((s, w) => s + w.wait_minutes, 0) / pilot.length : 0;
    const reduction = baseAvg > 0 ? ((100 * (baseAvg - pilotAvg)) / baseAvg).toFixed(1) : "0.0";

    return {
      uniqueUsers,
      totalOrders: orders.length,
      repeatRate,
      noShowRate,
      avgRating,
      baseCount: base.length,
      pilotCount: pilot.length,
      baseAvg: baseAvg.toFixed(1),
      pilotAvg: pilotAvg.toFixed(1),
      reduction
    };
  }

  window.AdminView = {
    render: (container) => {
      const state = window.CanteenStore.getState();
      const m = computeLiveMetrics(state);

      container.innerHTML = `
        <div class="card-header" style="margin-bottom: 14px;">
          <div>
            <h2 style="margin: 0; font-size: 20px;">Admin &amp; Pilot Monitoring</h2>
            <p class="card-sub">Live browser session metrics. For full 2-week simulated dataset evaluation, open the <a href="dashboard/index.html">Analytics Dashboard</a>.</p>
          </div>
          <a class="btn btn-primary btn-sm" href="dashboard/index.html">Open Full Pilot Dashboard</a>
        </div>

        <div class="grid-4" style="margin-bottom: 16px;">
          <div class="stat-card">
            <div class="stat-label">Active Session Orders</div>
            <div class="stat-value">${m.totalOrders}</div>
            <div class="stat-target">${m.uniqueUsers} unique users</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Avg Wait Time (Live Log)</div>
            <div class="stat-value">${m.baseAvg} &rarr; ${m.pilotAvg}m</div>
            <div class="stat-target">${m.reduction}% reduction</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">No-Show Rate</div>
            <div class="stat-value">${m.noShowRate}%</div>
            <div class="stat-target">Target: &lt; 10%</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Avg Rating</div>
            <div class="stat-value">${esc(m.avgRating)}</div>
            <div class="stat-target">${state.feedback.length} feedback ratings</div>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom: 16px;">
          <section class="card">
            <h3 class="card-title">Wait-Time Stopwatch Logger (FR-B17 / FR-B18)</h3>
            <p class="card-sub">Target: at least 30 baseline samples and 30 pilot pickup samples.</p>
            <div class="help-text" style="margin: 8px 0 10px;">
              Logged so far: <strong>${m.baseCount}</strong> baseline · <strong>${m.pilotCount}</strong> pilot pre-order
            </div>
            <div class="stopwatch-display" id="swDisplay">${formatTimer(elapsedSec)}</div>
            <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: 14px;">
              <button type="button" class="btn btn-primary btn-sm" id="swToggleBtn">${running ? "Stop" : "Start"}</button>
              <button type="button" class="btn btn-outline btn-sm" id="swUseBtn">Use Reading</button>
              <button type="button" class="btn btn-outline btn-sm" id="swResetBtn">Reset</button>
            </div>
            <form id="waitLogForm">
              <div class="grid-2">
                <div class="field">
                  <label>Measurement Phase</label>
                  <select name="phase">
                    <option value="baseline">Baseline queue</option>
                    <option value="pilot_preorder">Pilot pre-order</option>
                  </select>
                </div>
                <div class="field">
                  <label>Slot</label>
                  <select name="slotId">
                    ${state.slots.map((s) => `<option value="${esc(s.slot_id)}">${esc(s.start_time)} (${esc(s.label)})</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Wait Time (minutes)</label>
                  <input class="input" id="waitMinInput" name="waitMinutes" type="number" step="0.1" min="0.1" max="120" placeholder="e.g., 4.2" required />
                </div>
                <div class="field">
                  <label>Notes</label>
                  <input class="input" name="notes" placeholder="e.g., Rainy rush day" />
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Log Sample</button>
            </form>
          </section>

          <section class="card">
            <h3 class="card-title">Exports &amp; Backend Sync (FR-B19)</h3>
            <p class="card-sub">Download CSVs ready for Python, Power BI, or Tableau. User export is anonymized automatically.</p>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 18px;">
              <button type="button" class="btn btn-outline btn-sm" data-exp="orders">orders.csv</button>
              <button type="button" class="btn btn-outline btn-sm" data-exp="order_items">order_items.csv</button>
              <button type="button" class="btn btn-outline btn-sm" data-exp="users_anonymized">users_anonymized.csv</button>
              <button type="button" class="btn btn-outline btn-sm" data-exp="wait_times">wait_times.csv</button>
              <button type="button" class="btn btn-outline btn-sm" data-exp="feedback">feedback.csv</button>
              <button type="button" class="btn btn-outline btn-sm" data-exp="survey">survey_responses.csv</button>
              <button type="button" class="btn btn-primary btn-sm" data-exp="json_snapshot">Full JSON Snapshot</button>
            </div>

            <form id="sheetsConfigForm" style="padding-top: 12px; border-top: 1px solid var(--border);">
              <div class="field">
                <label for="sheetsUrl">Google Apps Script Web App URL (Optional)</label>
                <input class="input" id="sheetsUrl" name="endpoint" value="${esc(state.config.sheetsEndpoint || "")}" placeholder="https://script.google.com/macros/s/.../exec" />
                <span class="help-text">Deploy <code>backend/Code.gs</code> to sync live orders to Google Sheets.</span>
              </div>
              <button type="submit" class="btn btn-outline btn-sm">Save Endpoint</button>
            </form>

            <div style="margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
              <label style="font-size: 12.5px; display: flex; align-items: center; gap: 6px; cursor: pointer;">
                <input type="checkbox" id="simFailToggle" ${window.CanteenStore.isSimulatingFailure() ? "checked" : ""} />
                Test write-failure retry banner (NFR-B4)
              </label>
              <button type="button" class="btn btn-danger btn-sm" id="resetDemoBtn" style="margin-left: auto;">Reset Demo Data</button>
            </div>
          </section>
        </div>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Complete Order Log (FR-B16)</h3>
            <span class="badge badge-neutral">${state.orders.length} logged</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>User ID</th>
                  <th>Slot</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                ${state.orders
                  .map(
                    (o) => `
                      <tr>
                        <td><strong>${esc(o.order_id)}</strong></td>
                        <td>${esc(o.user_id)}</td>
                        <td>${esc(o.slot_id)}</td>
                        <td>${(o.items || []).map((i) => `${i.quantity}x ${esc(i.name)}`).join(", ")}</td>
                        <td>&#8377;${o.total}</td>
                        <td>${esc(o.status)}</td>
                        <td>${esc(new Date(o.created_at).toLocaleString())}</td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>
      `;

      // Stopwatch handlers
      const swDisplay = document.getElementById("swDisplay");
      document.getElementById("swToggleBtn").addEventListener("click", (e) => {
        if (!running) {
          running = true;
          e.target.textContent = "Stop";
          stopwatchTimer = setInterval(() => {
            elapsedSec += 1;
            const el = document.getElementById("swDisplay");
            if (el) el.textContent = formatTimer(elapsedSec);
          }, 1000);
        } else {
          running = false;
          clearInterval(stopwatchTimer);
          e.target.textContent = "Start";
        }
      });

      document.getElementById("swUseBtn").addEventListener("click", () => {
        const mins = Math.max(0.1, Math.round((elapsedSec / 60) * 10) / 10);
        document.getElementById("waitMinInput").value = mins;
        window.AppUI.toast(`Copied ${mins} min into form.`, "success");
      });

      document.getElementById("swResetBtn").addEventListener("click", () => {
        running = false;
        clearInterval(stopwatchTimer);
        elapsedSec = 0;
        swDisplay.textContent = formatTimer(0);
        document.getElementById("swToggleBtn").textContent = "Start";
      });

      // Log sample
      document.getElementById("waitLogForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          window.CanteenStore.addWaitSample({
            phase: fd.get("phase"),
            slotId: fd.get("slotId"),
            waitMinutes: fd.get("waitMinutes"),
            notes: fd.get("notes")
          });
          window.AppUI.toast("Wait-time sample saved.", "success");
        } catch (err) {
          window.AppUI.toast(err.message, "error");
        }
      });

      // Exports
      container.querySelectorAll("[data-exp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.CanteenStore.exportCsv(btn.dataset.exp);
          window.AppUI.toast(`Exported ${btn.dataset.exp}.`, "success");
        });
      });

      // Sheets config
      document.getElementById("sheetsConfigForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          window.CanteenStore.updateConfig({ sheetsEndpoint: (fd.get("endpoint") || "").trim() });
          window.AppUI.toast("Google Sheets endpoint saved.", "success");
        } catch (err) {
          window.AppUI.toast(err.message, "error");
        }
      });

      // Failure simulation toggle
      document.getElementById("simFailToggle").addEventListener("change", (e) => {
        window.CanteenStore.setSimulateFailure(e.target.checked);
        window.AppUI.toast(
          e.target.checked ? "Write failures simulated — test retry flow in Student view." : "Normal saving restored.",
          e.target.checked ? "error" : "success"
        );
      });

      // Reset demo
      document.getElementById("resetDemoBtn").addEventListener("click", () => {
        if (confirm("Reset all demo data back to initial seed state?")) {
          window.CanteenStore.resetDemo();
          window.AppUI.toast("Demo data reset.", "success");
        }
      });
    }
  };
})();
