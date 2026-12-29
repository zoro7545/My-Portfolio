/* Red Line - Static Portfolio Store (localStorage)
 * Used automatically when hosted on Vercel / GitHub Pages (no Python backend).
 * Pre-seeds the exact 12 stations, 14 menu items, settings, and sample sales
 * so portfolio visitors can test every tab, timer, chart, and modal live.
 */
(() => {
  "use strict";

  const KEY = "redline_portfolio_db_v1";
  const CATEGORIES = ["Snacks", "Drinks", "Smokes"];
  const PAYMENTS = ["Cash", "UPI", "Card"];
  const PS5_GTA6_RATE = 300;
  const PS5_OTHER_RATE = 250;
  const STATION_TYPES = { pool: "Pool Table", ps5: "PS5", pc: "PC", sim: "Car Simulator" };
  const GAMES = {
    pool: ["8-Ball Pool", "9-Ball", "Snooker"],
    ps5: ["EA Sports FC", "GTA V", "GTA 6", "Call of Duty", "Tekken 8", "God of War", "Spider-Man 2", "UFC", "Other"],
    pc: ["Valorant", "CS2", "BGMI / PUBG", "GTA V", "Fortnite", "Dota 2", "Other"],
    sim: ["Assetto Corsa", "F1 25", "Forza Horizon 5", "Gran Turismo 7", "iRacing", "BeamNG.drive", "Need for Speed", "Other"],
  };

  const isGta6 = (game) => /\bgta\s*-?\s*(6|vi)\b/i.test(game || "");
  const sessionRate = (type, rate, game) => (type === "ps5" ? (isGta6(game) ? PS5_GTA6_RATE : PS5_OTHER_RATE) : Number(rate));
  const calcTC = (rate, secs, roundMin) => {
    let mins = Math.max(0, secs / 60);
    if (roundMin > 1) mins = Math.ceil(mins / roundMin) * roundMin;
    return Math.round((Number(rate) * mins) / 60 * 100) / 100;
  };
  const fmtDur = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  const fmtDtShort = (ts) => {
    const d = new Date(ts * 1000);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + " " +
      d.toLocaleTimeString("en-IN", { hour12: false, hour: "2-digit", minute: "2-digit" });
  };
  const moneyFmt = (cur, v) => {
    const n = Number(v || 0);
    return cur + (Math.abs(n - Math.round(n)) < 0.005 ? Math.round(n) : n.toFixed(2));
  };
  const businessDateStr = (ts, dayStart) => {
    const d = new Date((ts - dayStart * 3600) * 1000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const dayWindow = (dateStr, dayStart) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const start = new Date(y, m - 1, d, dayStart, 0, 0, 0).getTime() / 1000;
    return [start, start + 86400];
  };

  function seedDB() {
    const now = Date.now() / 1000;
    const stations = [
      { id: 1, name: "Pool Table 1", type: "pool", rate: 250 },
      { id: 2, name: "Pool Table 2", type: "pool", rate: 250 },
      { id: 3, name: "PS5 1", type: "ps5", rate: 150 },
      { id: 4, name: "PS5 2", type: "ps5", rate: 150 },
      { id: 5, name: "PS5 3", type: "ps5", rate: 150 },
      { id: 6, name: "Car Simulator 1", type: "sim", rate: 300 },
      { id: 7, name: "PC 1", type: "pc", rate: 80 },
      { id: 8, name: "PC 2", type: "pc", rate: 80 },
      { id: 9, name: "PC 3", type: "pc", rate: 80 },
      { id: 10, name: "PC 4", type: "pc", rate: 80 },
      { id: 11, name: "PC 5", type: "pc", rate: 80 },
      { id: 12, name: "PC 6", type: "pc", rate: 80 },
    ];
    const menu = [
      { id: 1, category: "Snacks", name: "French Fries", price: 80 },
      { id: 2, category: "Snacks", name: "Nachos", price: 120 },
      { id: 3, category: "Snacks", name: "Veg Sandwich", price: 90 },
      { id: 4, category: "Snacks", name: "Maggi", price: 60 },
      { id: 5, category: "Snacks", name: "Burger", price: 110 },
      { id: 6, category: "Snacks", name: "Chips", price: 20 },
      { id: 7, category: "Drinks", name: "Water Bottle", price: 20 },
      { id: 8, category: "Drinks", name: "Tea", price: 20 },
      { id: 9, category: "Drinks", name: "Cold Coffee", price: 90 },
      { id: 10, category: "Drinks", name: "Coke", price: 40 },
      { id: 11, category: "Drinks", name: "Energy Drink", price: 110 },
      { id: 12, category: "Drinks", name: "Lemon Soda", price: 40 },
      { id: 13, category: "Smokes", name: "Cigarette (single)", price: 20 },
      { id: 14, category: "Smokes", name: "Lighter", price: 20 },
    ];

    const sessions = [
      // 2 active demo sessions so the board looks alive immediately
      {
        id: 1, station_id: 3, station_name: "PS5 1", station_type: "ps5",
        customer: "Aarav", phone: "", game: "GTA 6",
        start_ts: now - 2540, end_ts: null, rate: 300,
        time_charge: 0, food_total: 0, discount: 0, total: 0,
        payment: "", status: "active", paused_at: null, paused_total: 0,
      },
      {
        id: 2, station_id: 7, station_name: "PC 1", station_type: "pc",
        customer: "Rohan", phone: "", game: "Valorant",
        start_ts: now - 4920, end_ts: null, rate: 80,
        time_charge: 0, food_total: 0, discount: 0, total: 0,
        payment: "", status: "active", paused_at: null, paused_total: 0,
      },
    ];
    const orders = [
      { id: 1, session_id: 1, category: "Drinks", item_name: "Cold Coffee", price: 90, qty: 2 },
      { id: 2, session_id: 2, category: "Snacks", item_name: "French Fries", price: 80, qty: 1 },
    ];

    // Add a few realistic closed sessions across the last 7 days for Daily Report charts
    const dayStart = 5;
    let sid = 3;
    let oid = 3;
    const sampleNames = ["Kabir", "Vikram", "Neha", "Siddharth", "Ananya", "Dev", "Priya", "Karan"];
    for (let dAgo = 6; dAgo >= 0; dAgo--) {
      const count = dAgo === 0 ? 3 : 2 + (dAgo % 3);
      for (let i = 0; i < count; i++) {
        const st = stations[(sid + i) % stations.length];
        const gameList = GAMES[st.type];
        const game = gameList[(sid + i) % gameList.length];
        const rate = sessionRate(st.type, st.rate, game);
        const mins = 45 + ((sid * 17 + i * 25) % 95);
        const endTs = Math.min(now - 300, now - dAgo * 86400 - (count - i) * 3600);
        const startTs = endTs - mins * 60;
        const tc = calcTC(rate, mins * 60, 1);
        const mItem = menu[(sid + i * 3) % menu.length];
        const qty = 1 + (i % 2);
        const food = mItem.price * qty;
        sessions.push({
          id: sid, station_id: st.id, station_name: st.name, station_type: st.type,
          customer: sampleNames[(sid + i) % sampleNames.length], phone: "", game,
          start_ts: startTs, end_ts: endTs, rate,
          time_charge: tc, food_total: food, discount: 0, total: tc + food,
          payment: PAYMENTS[(sid + i) % PAYMENTS.length], status: "closed",
          paused_at: null, paused_total: 0,
        });
        orders.push({ id: oid++, session_id: sid, category: mItem.category, item_name: mItem.name, price: mItem.price, qty });
        sid++;
      }
    }

    return {
      settings: { currency: "₹", round_min: 1, day_start: dayStart },
      stations, menu, sessions, orders,
      nextIds: { station: 13, menu: 15, session: sid, order: oid },
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const db = seedDB();
    saveDB(db);
    return db;
  }
  function saveDB(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
  }

  function playSecs(s, now) {
    let paused = s.paused_total || 0;
    if (s.paused_at) paused += Math.max(0, now - s.paused_at);
    return Math.max(0, now - s.start_ts - paused);
  }

  function sessionDetail(db, sid) {
    const s = db.sessions.find((x) => x.id === Number(sid));
    if (!s) throw new Error("Session not found.");
    const now = Date.now() / 1000;
    const orders = db.orders.filter((o) => o.session_id === s.id);
    const secs = playSecs(s, s.end_ts || now);
    const food = Math.round(orders.reduce((sum, o) => sum + o.price * o.qty, 0) * 100) / 100;
    const tc = s.status === "closed" ? s.time_charge : calcTC(s.rate, secs, db.settings.round_min);
    return {
      ...s,
      elapsed: secs,
      paused: Boolean(s.paused_at),
      time_charge: tc,
      food,
      total: s.status === "closed" ? s.total : Math.round((tc + food) * 100) / 100,
      orders,
    };
  }

  function receiptText(db, sid) {
    const cur = db.settings.currency || "₹";
    const s = sessionDetail(db, sid);
    const line = "-".repeat(40);
    const pad = (l, r) => l.padEnd(28).slice(0, 28) + r.padStart(12);
    const out = [
      "RED LINE".padStart(24).padEnd(40),
      `RECEIPT #${s.id}`,
      line,
      `Station : ${s.station_name}`,
      `Customer: ${s.customer}`,
      `Game    : ${s.game}`,
      `Start   : ${fmtDtShort(s.start_ts)}`,
      `End     : ${fmtDtShort(s.end_ts || Date.now() / 1000)}`,
      `Played  : ${fmtDur(s.elapsed)}  @ ${moneyFmt(cur, s.rate)}/hr`,
    ];
    if ((s.paused_total || 0) > 0) out.push(`Break   : ${fmtDur(s.paused_total)} (not charged)`);
    out.push(line, pad("Time charge", moneyFmt(cur, s.time_charge)));
    s.orders.forEach((o) => out.push(pad(`${o.qty} x ${o.item_name}`, moneyFmt(cur, o.price * o.qty))));
    if (s.discount) out.push(pad("Discount", "-" + moneyFmt(cur, s.discount)));
    out.push(line, pad("TOTAL", moneyFmt(cur, s.total)), `Paid by: ${s.payment}`, line, "Thank you! Visit again.".padStart(31));
    return out.join("\n");
  }

  function buildReport(db, dateStr) {
    const cfg = db.settings;
    const now = Date.now() / 1000;
    const dStr = dateStr || businessDateStr(now, cfg.day_start);
    const [a, b] = dayWindow(dStr, cfg.day_start);
    const rows = db.sessions
      .filter((s) => s.status === "closed" && s.end_ts >= a && s.end_ts < b)
      .sort((x, y) => x.end_ts - y.end_ts);
    const by_category = { Snacks: 0, Drinks: 0, Smokes: 0 };
    const by_payment = { Cash: 0, UPI: 0, Card: 0 };
    const hours = Array(24).fill(0);
    let total = 0, tsum = 0, fsum = 0;

    const sessions = rows.map((r) => {
      const ords = db.orders.filter((o) => o.session_id === r.id);
      ords.forEach((o) => {
        by_category[o.category] = (by_category[o.category] || 0) + o.price * o.qty;
      });
      total += r.total;
      tsum += r.time_charge;
      fsum += r.food_total;
      by_payment[r.payment || "Cash"] = (by_payment[r.payment || "Cash"] || 0) + r.total;
      const hi = Math.min(23, Math.max(0, Math.floor((r.end_ts - a) / 3600)));
      hours[hi] += r.total;
      const dur = playSecs(r, r.end_ts);
      return {
        ...r,
        start_fmt: fmtDtShort(r.start_ts),
        end_fmt: fmtDtShort(r.end_ts),
        duration: fmtDur(dur),
        duration_min: Math.round(dur / 60),
        orders: ords,
      };
    });

    const maxH = Math.max(0, ...hours);
    const days_labels = [];
    const days_values = [];
    const [y, m, d] = dStr.split("-").map(Number);
    for (let k = 6; k >= 0; k--) {
      const dt = new Date(y, m - 1, d - k);
      const ds = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      const [wa, wb] = dayWindow(ds, cfg.day_start);
      const sum = db.sessions
        .filter((s) => s.status === "closed" && s.end_ts >= wa && s.end_ts < wb)
        .reduce((acc, s) => acc + s.total, 0);
      days_labels.push(dt.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit" }));
      days_values.push(Math.round(sum * 100) / 100);
    }

    return {
      date: dStr,
      currency: cfg.currency,
      total: Math.round(total * 100) / 100,
      time_charge: Math.round(tsum * 100) / 100,
      food_total: Math.round(fsum * 100) / 100,
      count: rows.length,
      avg: rows.length ? Math.round((total / rows.length) * 100) / 100 : 0,
      by_category,
      by_payment,
      hour_labels: Array.from({ length: 24 }, (_, i) => String((cfg.day_start + i) % 24)),
      hour_values: hours.map((v) => Math.round(v * 100) / 100),
      hour_peak: maxH > 0 ? hours.indexOf(maxH) : null,
      days_labels,
      days_values,
      sessions,
    };
  }

  function handle(path, body) {
    const [route, qsRaw] = path.split("?");
    const qs = Object.fromEntries(new URLSearchParams(qsRaw || ""));
    const db = loadDB();
    const now = Date.now() / 1000;

    if (route === "state") {
      const today_date = businessDateStr(now, db.settings.day_start);
      const [wa, wb] = dayWindow(today_date, db.settings.day_start);
      const today_total = db.sessions
        .filter((s) => s.status === "closed" && s.end_ts >= wa && s.end_ts < wb)
        .reduce((acc, s) => acc + s.total, 0);
      const ordered = [];
      let num = 0;
      for (const kind of ["pool", "ps5", "sim", "pc"]) {
        db.stations.filter((st) => st.type === kind).forEach((st) => {
          num++;
          const active = db.sessions.find((s) => s.station_id === st.id && s.status === "active");
          let sess = null;
          if (active) {
            const secs = playSecs(active, now);
            const food = db.orders.filter((o) => o.session_id === active.id).reduce((sum, o) => sum + o.price * o.qty, 0);
            const tc = calcTC(active.rate, secs, db.settings.round_min);
            sess = {
              id: active.id, customer: active.customer, phone: active.phone || "", game: active.game || "-",
              rate: active.rate, start_ts: active.start_ts, elapsed: secs, paused: Boolean(active.paused_at),
              paused_total: active.paused_total || 0, time_charge: tc, food, total: Math.round((tc + food) * 100) / 100,
            };
          }
          ordered.push({ ...st, num, session: sess });
        });
      }
      return {
        now, today_date, today_total: Math.round(today_total * 100) / 100,
        settings: {
          ...db.settings,
          db_mode: "browser",
          db_label: "Browser Storage (Portfolio Live Demo)",
          ps5_other_rate: PS5_OTHER_RATE,
          ps5_gta6_rate: PS5_GTA6_RATE,
        },
        games: GAMES,
        stations: ordered,
      };
    }

    if (route === "menu") return [...db.menu].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    if (route === "menu/save") {
      const cat = String(body.category || "").trim();
      const name = String(body.name || "").trim();
      const price = Number(body.price);
      if (!cat || !name || !(price >= 0)) throw new Error("Give a category, a name and a valid price.");
      if (body.id) {
        const it = db.menu.find((m) => m.id === Number(body.id));
        if (it) Object.assign(it, { category: cat, name, price });
      } else {
        db.menu.push({ id: db.nextIds.menu++, category: cat, name, price });
      }
      saveDB(db);
      return { ok: true };
    }
    if (route === "menu/delete") {
      db.menu = db.menu.filter((m) => m.id !== Number(body.id));
      saveDB(db);
      return { ok: true };
    }

    if (route === "session") return sessionDetail(db, qs.id);
    if (route === "session/start") {
      const customer = String(body.customer || "").trim();
      if (!customer) throw new Error("Please enter the customer's name.");
      const st = db.stations.find((x) => x.id === Number(body.station_id));
      if (!st) throw new Error("Station not found.");
      if (db.sessions.some((s) => s.station_id === st.id && s.status === "active")) throw new Error("That station is already running.");
      const game = String(body.game || "").trim() || "-";
      const id = db.nextIds.session++;
      db.sessions.push({
        id, station_id: st.id, station_name: st.name, station_type: st.type,
        customer, phone: String(body.phone || "").trim(), game,
        start_ts: now, end_ts: null, rate: sessionRate(st.type, st.rate, game),
        time_charge: 0, food_total: 0, discount: 0, total: 0, payment: "",
        status: "active", paused_at: null, paused_total: 0,
      });
      saveDB(db);
      return { id };
    }
    if (route === "session/game") {
      const s = db.sessions.find((x) => x.id === Number(body.session_id) && x.status === "active");
      if (!s) throw new Error("Active session not found.");
      s.game = String(body.game || "").trim() || "-";
      if (s.station_type === "ps5") s.rate = sessionRate("ps5", s.rate, s.game);
      saveDB(db);
      return { game: s.game, rate: s.rate };
    }
    if (route === "session/pause") {
      const s = db.sessions.find((x) => x.id === Number(body.session_id) && x.status === "active" && !x.paused_at);
      if (s) s.paused_at = now;
      saveDB(db);
      return { ok: true };
    }
    if (route === "session/resume") {
      const s = db.sessions.find((x) => x.id === Number(body.session_id) && x.status === "active" && x.paused_at);
      if (s) {
        s.paused_total = (s.paused_total || 0) + Math.max(0, now - s.paused_at);
        s.paused_at = null;
      }
      saveDB(db);
      return { ok: true };
    }
    if (route === "session/end") {
      const s = db.sessions.find((x) => x.id === Number(body.session_id) && x.status === "active");
      if (!s) throw new Error("That session was already ended.");
      const tc = calcTC(s.rate, playSecs(s, now), db.settings.round_min);
      const food = db.orders.filter((o) => o.session_id === s.id).reduce((sum, o) => sum + o.price * o.qty, 0);
      const gross = tc + food;
      const pct = Math.min(100, Math.max(0, Number(body.discount_pct || 0)));
      const disc = Math.round(gross * pct) / 100;
      s.end_ts = now;
      s.time_charge = tc;
      s.food_total = Math.round(food * 100) / 100;
      s.discount = disc;
      s.total = Math.round((gross - disc) * 100) / 100;
      s.payment = PAYMENTS.includes(body.payment) ? body.payment : "Cash";
      s.status = "closed";
      if (s.paused_at) {
        s.paused_total = (s.paused_total || 0) + Math.max(0, now - s.paused_at);
        s.paused_at = null;
      }
      saveDB(db);
      return { id: s.id, time_charge: s.time_charge, food: s.food_total, discount: s.discount, total: s.total, payment: s.payment, receipt: receiptText(db, s.id) };
    }
    if (route === "session/cancel") {
      db.orders = db.orders.filter((o) => o.session_id !== Number(body.session_id));
      db.sessions = db.sessions.filter((s) => !(s.id === Number(body.session_id) && s.status === "active"));
      saveDB(db);
      return { ok: true };
    }
    if (route === "order") {
      const s = db.sessions.find((x) => x.id === Number(body.session_id) && x.status === "active");
      const m = db.menu.find((x) => x.id === Number(body.item_id));
      if (!s) throw new Error("That session has already ended.");
      if (!m) throw new Error("That item is no longer on the menu.");
      const qty = Math.min(50, Math.max(1, Number(body.qty || 1)));
      const ex = db.orders.find((o) => o.session_id === s.id && o.item_name === m.name && o.price === m.price);
      if (ex) ex.qty += qty;
      else db.orders.push({ id: db.nextIds.order++, session_id: s.id, category: m.category, item_name: m.name, price: m.price, qty });
      saveDB(db);
      return sessionDetail(db, s.id);
    }
    if (route === "order/qty") {
      const o = db.orders.find((x) => x.id === Number(body.order_id));
      if (o) {
        o.qty += Number(body.delta || 0);
        if (o.qty <= 0) db.orders = db.orders.filter((x) => x.id !== o.id);
        saveDB(db);
      }
      return { ok: true };
    }
    if (route === "receipt") return { text: receiptText(db, qs.id) };
    if (route === "report") return buildReport(db, qs.date);
    if (route === "settings") {
      if (body === undefined) return db.settings;
      const cur = String(body.currency || "₹").trim() || "₹";
      const round_min = Number(body.round_min || 1);
      const day_start = Math.min(23, Math.max(0, Number(body.day_start ?? 5)));
      db.settings = { currency: cur, round_min, day_start };
      saveDB(db);
      return db.settings;
    }
    if (route === "station/save") {
      const name = String(body.name || "").trim();
      const type = String(body.type || "").trim();
      const rate = Number(body.rate);
      if (!name || !STATION_TYPES[type] || !(rate >= 0)) throw new Error("Give a valid name, type and hourly rate.");
      if (body.id) {
        const st = db.stations.find((x) => x.id === Number(body.id));
        if (st) Object.assign(st, { name, type, rate });
      } else {
        db.stations.push({ id: db.nextIds.station++, name, type, rate });
      }
      saveDB(db);
      return { ok: true };
    }
    if (route === "station/delete") {
      if (db.sessions.some((s) => s.station_id === Number(body.id) && s.status === "active")) {
        throw new Error("That station has a running session. End it first.");
      }
      db.stations = db.stations.filter((x) => x.id !== Number(body.id));
      saveDB(db);
      return { ok: true };
    }
    if (route === "setup/import") {
      if (!body || !Array.isArray(body.stations) || !Array.isArray(body.menu)) throw new Error("Invalid Red Line setup file.");
      if (body.settings) db.settings = { currency: body.settings.currency || "₹", round_min: Number(body.settings.round_min || 1), day_start: Number(body.settings.day_start ?? 5) };
      db.menu = body.menu.map((m, i) => ({ id: i + 1, category: String(m.category), name: String(m.name), price: Number(m.price) }));
      db.nextIds.menu = db.menu.length + 1;
      saveDB(db);
      return { ok: true };
    }
    throw new Error("Unknown action.");
  }

  function downloadFile(name, content, type = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  window.RL_DEMO = {
    handle,
    downloadReceipt(sid) {
      const db = loadDB();
      downloadFile(`bill_${sid}.txt`, "\ufeff" + receiptText(db, sid));
    },
    downloadAllBills(dateStr) {
      const db = loadDB();
      const rep = buildReport(db, dateStr);
      const sep = "\n\n" + "=".repeat(40) + "\n\n";
      downloadFile(`bills_${rep.date}.txt`, "\ufeff" + rep.sessions.map((s) => receiptText(db, s.id)).join(sep));
    },
    downloadCSV(dateStr) {
      const db = loadDB();
      const rep = buildReport(db, dateStr);
      const lines = ["Station,Customer,Phone,Game,Start,End,Minutes,Time charge,Food,Items,Discount,Total,Payment"];
      rep.sessions.forEach((s) => {
        const items = s.orders.map((o) => `${o.qty}x ${o.item_name}`).join("; ");
        const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        lines.push([s.station_name, s.customer, s.phone, s.game, s.start_fmt, s.end_fmt, s.duration_min, s.time_charge, s.food_total, items, s.discount, s.total, s.payment].map(q).join(","));
      });
      downloadFile(`sales_${rep.date}.csv`, "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
    },
    exportSetup() {
      const db = loadDB();
      downloadFile("redline_setup.json", JSON.stringify({ app: "Red Line", version: 1, settings: db.settings, stations: db.stations, menu: db.menu }, null, 2), "application/json");
    },
  };
})();
