/* Seed data matching the B6 Data Model & data/*.csv (simulated, zero PII). */
window.CANTEEN_SEED = {
  config: {
    canteenName: "Main Campus Canteen",
    cancelCutoffMinutes: 10,
    operatorPin: "1234",
    adminPin: "2468",
    sheetsEndpoint: ""
  },
  menu: [
    { item_id: "M01", name: "Masala Chai", category: "Beverages", price: 15, available: true },
    { item_id: "M02", name: "Cold Coffee", category: "Beverages", price: 45, available: true },
    { item_id: "M03", name: "Veg Puff", category: "Snacks", price: 20, available: true },
    { item_id: "M04", name: "Samosa Plate (2 pcs)", category: "Snacks", price: 25, available: true },
    { item_id: "M05", name: "Bread Pakora", category: "Snacks", price: 30, available: true },
    { item_id: "M06", name: "Grilled Cheese Sandwich", category: "Snacks", price: 55, available: true },
    { item_id: "M07", name: "Veg Maggi", category: "Quick Bites", price: 40, available: true },
    { item_id: "M08", name: "Paneer Roll", category: "Quick Bites", price: 65, available: true },
    { item_id: "M09", name: "Chole Bhature", category: "Meals", price: 70, available: true },
    { item_id: "M10", name: "Rajma Chawal Bowl", category: "Meals", price: 65, available: true },
    { item_id: "M11", name: "Masala Dosa", category: "Meals", price: 60, available: true },
    { item_id: "M12", name: "Lemon Soda", category: "Beverages", price: 25, available: false }
  ],
  slots: [
    { slot_id: "S01", start_time: "10:15", end_time: "10:25", capacity: 10, label: "Morning Break" },
    { slot_id: "S02", start_time: "11:20", end_time: "11:30", capacity: 12, label: "Mid-Morning Break" },
    { slot_id: "S03", start_time: "12:10", end_time: "12:20", capacity: 15, label: "Lunch Slot 1" },
    { slot_id: "S04", start_time: "12:20", end_time: "12:30", capacity: 15, label: "Lunch Slot 2" },
    { slot_id: "S05", start_time: "13:15", end_time: "13:25", capacity: 15, label: "Lunch Slot 3" },
    { slot_id: "S06", start_time: "15:20", end_time: "15:30", capacity: 10, label: "Afternoon Break" }
  ],
  users: [
    { user_id: "U001", name: "Student 01", contact: "anon-u001", created_at: "2026-11-02T09:15:00" },
    { user_id: "U002", name: "Student 02", contact: "anon-u002", created_at: "2026-11-02T10:02:00" },
    { user_id: "U003", name: "Student 03", contact: "anon-u003", created_at: "2026-11-03T11:10:00" },
    { user_id: "U004", name: "Student 04", contact: "anon-u004", created_at: "2026-11-03T11:45:00" }
  ],
  orders: [
    {
      order_id: "ORD-101",
      user_id: "U001",
      slot_id: "S03",
      status: "Ready",
      payment_mode: "UPI",
      total: 80,
      created_at: new Date(Date.now() - 42 * 60000).toISOString(),
      items: [
        { item_id: "M08", name: "Paneer Roll", quantity: 1, unit_price: 65 },
        { item_id: "M01", name: "Masala Chai", quantity: 1, unit_price: 15 }
      ]
    },
    {
      order_id: "ORD-102",
      user_id: "U002",
      slot_id: "S03",
      status: "Preparing",
      payment_mode: "Cash",
      total: 65,
      created_at: new Date(Date.now() - 31 * 60000).toISOString(),
      items: [
        { item_id: "M07", name: "Veg Maggi", quantity: 1, unit_price: 40 },
        { item_id: "M04", name: "Samosa Plate (2 pcs)", quantity: 1, unit_price: 25 }
      ]
    },
    {
      order_id: "ORD-103",
      user_id: "U003",
      slot_id: "S04",
      status: "Placed",
      payment_mode: "UPI",
      total: 105,
      created_at: new Date(Date.now() - 18 * 60000).toISOString(),
      items: [
        { item_id: "M10", name: "Rajma Chawal Bowl", quantity: 1, unit_price: 65 },
        { item_id: "M03", name: "Veg Puff", quantity: 2, unit_price: 20 }
      ]
    },
    {
      order_id: "ORD-104",
      user_id: "U004",
      slot_id: "S02",
      status: "Collected",
      payment_mode: "UPI",
      total: 60,
      created_at: new Date(Date.now() - 120 * 60000).toISOString(),
      items: [
        { item_id: "M11", name: "Masala Dosa", quantity: 1, unit_price: 60 }
      ]
    }
  ],
  feedback: [
    {
      order_id: "ORD-104",
      rating: 5,
      comment: "Picked up right between classes with almost zero wait.",
      submitted_at: new Date(Date.now() - 95 * 60000).toISOString()
    }
  ],
  waitTimes: [
    { sample_id: "WT-001", phase: "baseline", slot_id: "S03", wait_minutes: 11.4, sample_date: "2026-10-27", notes: "Walk-in lunch rush" },
    { sample_id: "WT-002", phase: "baseline", slot_id: "S04", wait_minutes: 10.2, sample_date: "2026-10-28", notes: "Walk-in lunch rush" },
    { sample_id: "WT-003", phase: "baseline", slot_id: "S02", wait_minutes: 8.1, sample_date: "2026-10-29", notes: "Morning break queue" },
    { sample_id: "WT-004", phase: "pilot_preorder", slot_id: "S03", wait_minutes: 3.8, sample_date: "2026-11-03", notes: "Dedicated pickup counter" },
    { sample_id: "WT-005", phase: "pilot_preorder", slot_id: "S04", wait_minutes: 4.2, sample_date: "2026-11-04", notes: "Peak handover" },
    { sample_id: "WT-006", phase: "pilot_preorder", slot_id: "S02", wait_minutes: 2.9, sample_date: "2026-11-05", notes: "Ready on arrival" }
  ],
  survey: [
    {
      response_id: "SR-001",
      year_group: "2nd Year",
      peak_break: "12:10-12:30",
      typical_wait_min: 11,
      would_use_preorder: "Yes",
      top_pain_point: "Standing in long queue between lectures",
      submitted_at: "2026-10-28T14:20:00"
    }
  ]
};
