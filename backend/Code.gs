/**
 * Google Apps Script backend for Campus Canteen Pre-Order.
 *
 * Free-tier multi-device persistence backed by Google Sheets.
 * Setup:
 *   1. Create a Google Sheet with tabs: Users, Menu, Slots, Orders, Order_Items, Feedback, Wait_Times, Survey.
 *   2. Open Extensions -> Apps Script and paste this file.
 *   3. In Project Settings -> Script Properties, optionally set:
 *        OPERATOR_PIN = your_operator_pin
 *        ADMIN_PIN    = your_admin_pin
 *   4. Deploy -> New deployment -> Web app (Execute as: Me, Access: Anyone).
 *   5. Paste the Web App URL into the app's Admin -> Google Sheets Endpoint field.
 */

const TABS = ["Users", "Menu", "Slots", "Orders", "Order_Items", "Feedback", "Wait_Times", "Survey"];

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  TABS.forEach((name) => {
    if (!ss.getSheetByName(name)) {
      ss.insertSheet(name);
    }
  });
  return ss;
}

function writeTable_(sheet, headers, rows) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (rows.length > 0) {
    const values = rows.map((r) => headers.map((h) => (r[h] == null ? "" : r[h])));
    sheet.getRange(2, 1, values.length, headers.length).setValues(values);
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  const ss = ensureSheets_();
  const action = (e && e.parameter && e.parameter.action) || "health";
  if (action === "health") {
    return jsonOut_({ ok: true, service: "campus-canteen-preorder", tabs: TABS });
  }
  if (action === "readSummary") {
    const orders = ss.getSheetByName("Orders").getDataRange().getValues();
    return jsonOut_({ ok: true, orderRows: Math.max(0, orders.length - 1) });
  }
  return jsonOut_({ ok: false, error: "Unsupported GET action" });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const ss = ensureSheets_();

    if (body.action === "syncSnapshot" && body.payload) {
      const p = body.payload;

      // Uses a script lock to prevent concurrent sheet corruption during peak breaks.
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        writeTable_(ss.getSheetByName("Users"), ["user_id", "name", "contact", "created_at"], p.users || []);
        writeTable_(ss.getSheetByName("Menu"), ["item_id", "name", "category", "price", "available"], p.menu || []);
        writeTable_(ss.getSheetByName("Slots"), ["slot_id", "start_time", "end_time", "capacity", "label"], p.slots || []);

        const orderHeaders = ["order_id", "user_id", "slot_id", "status", "payment_mode", "total", "created_at"];
        const orderItems = [];
        (p.orders || []).forEach((o) => {
          (o.items || []).forEach((it) => {
            orderItems.push({
              order_id: o.order_id,
              item_id: it.item_id,
              quantity: it.quantity,
              unit_price: it.unit_price
            });
          });
        });

        writeTable_(ss.getSheetByName("Orders"), orderHeaders, p.orders || []);
        writeTable_(ss.getSheetByName("Order_Items"), ["order_id", "item_id", "quantity", "unit_price"], orderItems);
        writeTable_(ss.getSheetByName("Feedback"), ["order_id", "rating", "comment", "submitted_at"], p.feedback || []);
        writeTable_(ss.getSheetByName("Wait_Times"), ["sample_id", "phase", "sample_date", "slot_id", "wait_minutes", "notes"], p.waitTimes || []);
        writeTable_(ss.getSheetByName("Survey"), ["response_id", "year_group", "peak_break", "typical_wait_min", "would_use_preorder", "top_pain_point", "submitted_at"], p.survey || []);
      } finally {
        lock.releaseLock();
      }

      return jsonOut_({ ok: true, syncedAt: new Date().toISOString() });
    }

    return jsonOut_({ ok: false, error: "Unsupported POST action" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}
