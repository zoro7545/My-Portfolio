(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const GROUPS = [
    { type: "pool", label: "Pool Tables", color: "#22e58b" },
    { type: "ps5", label: "PS5 Consoles", color: "#38bdf8" },
    { type: "sim", label: "Car Simulators", color: "#ff4d4d" },
    { type: "pc", label: "Gaming PCs", color: "#a78bfa" },
  ];
  const TYPE_LABELS = { pool: "Pool Table", ps5: "PS5", pc: "PC", sim: "Car Simulator" };
  const ICON_FILES = {
    pool: { on: "assets/pool_table_on.png", off: "assets/pool_table_off.png" },
    ps5: { on: "assets/ps5_on.png", off: "assets/ps5_off.png" },
    pc: { on: "assets/gaming_pc_on.png", off: "assets/gaming_pc_off.png" },
    sim: { on: "assets/car_simulator_on.png", off: "assets/car_simulator_off.png" },
  };
  const CATEGORIES = ["Snacks", "Drinks", "Smokes"];

  const S = {
    tab: "stations",
    state: null,
    menu: [],
    report: null,
    reportDate: "",
    selectedSessionRow: null,
    expandedRows: new Set(),
    qtyMap: {},
    keyBuf: "",
    t0: Date.now(),
    modalKind: null,
    openSession: null,
    openSessionCat: "Snacks",
  };

  const cur = () => S.state?.settings?.currency || "₹";
  const money = (v) => {
    const n = Number(v || 0);
    const fmt = Math.abs(n - Math.round(n)) < 0.005
      ? Math.round(n).toLocaleString("en-IN")
      : n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return cur() + fmt;
  };
  const fmtDur = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  const isGta6 = (game) => /\bgta\s*-?\s*(6|vi)\b/i.test(game || "");
  const calcTimeCharge = (rate, secs, roundMin) => {
    let mins = Math.max(0, secs / 60);
    if (roundMin > 1) mins = Math.ceil(mins / roundMin) * roundMin;
    return Math.round((rate * mins / 60) * 100) / 100;
  };
  const shortNum = (v) => {
    if (v >= 100000) return (v / 100000).toFixed(1).replace(/\.0$/, "") + "L";
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(Math.round(v));
  };
  const niceMax = (v) => {
    if (v <= 0) return 100;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / p;
    if (f <= 1) return p;
    if (f <= 2) return 2 * p;
    if (f <= 5) return 5 * p;
    return 10 * p;
  };

  let useDemo = window.location.protocol === "file:" || !["localhost", "127.0.0.1"].includes(window.location.hostname);

  async function api(path, body) {
    if (useDemo && window.RL_DEMO) {
      return window.RL_DEMO.handle(path, body);
    }
    try {
      const res = await fetch("/api/" + path, {
        method: body !== undefined ? "POST" : "GET",
        headers: body !== undefined ? { "Content-Type": "application/json" } : {},
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed.");
      return data;
    } catch (e) {
      if (window.RL_DEMO && path === "state") {
        useDemo = true;
        return window.RL_DEMO.handle(path, body);
      }
      throw e;
    }
  }

  let toastTimer = null;
  function toast(msg, bad = false) {
    const t = $("#toast");
    t.textContent = msg;
    t.className = "toast" + (bad ? " bad" : "");
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }
  const fail = (e) => toast(e?.message || String(e), true);

  // ---------- Header Clock ----------
  function updateClock() {
    const now = new Date();
    const d = now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    const t = now.toLocaleTimeString("en-IN", { hour12: true, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    $("#hdr-clock").textContent = `${d}   ${t}`;
  }
  setInterval(updateClock, 1000);
  updateClock();

  // ---------- Live timer tick (1s) ----------
  setInterval(() => {
    const dtSec = (Date.now() - S.t0) / 1000;
    const roundMin = S.state?.settings?.round_min || 1;
    $$(".st-card[data-sid]").forEach((card) => {
      if (card.dataset.paused === "1") return;
      const base = Number(card.dataset.elapsed || 0);
      const rate = Number(card.dataset.rate || 0);
      const food = Number(card.dataset.food || 0);
      const secs = base + dtSec;
      const tEl = $(".st-timer", card);
      const bEl = $(".st-bill", card);
      if (tEl) tEl.textContent = fmtDur(secs);
      if (bEl) bEl.textContent = "Bill  " + money(calcTimeCharge(rate, secs, roundMin) + food);
    });
    if (S.modalKind === "session" && S.openSession && !S.openSession.paused) {
      const secs = S.openSession.elapsed + dtSec;
      const tc = calcTimeCharge(S.openSession.rate, secs, roundMin);
      const tEl = $("#sess-live-timer");
      const tcEl = $("#sess-live-tc");
      const totEl = $("#sess-live-total");
      if (tEl) tEl.textContent = fmtDur(secs);
      if (tcEl) tcEl.textContent = money(tc);
      if (totEl) totEl.textContent = money(tc + S.openSession.food);
    }
  }, 1000);

  // ---------- Tabs ----------
  function switchTab(tab) {
    S.tab = tab;
    $$(".rl-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    $$(".rl-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
    if (tab === "stations") renderStations();
    if (tab === "food") renderFoodTab();
    if (tab === "report") loadReport();
    if (tab === "settings") renderSettings();
  }
  $$(".rl-tab").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

  // ---------- Data refresh ----------
  async function refreshAll(silent = false) {
    try {
      const [st, menu] = await Promise.all([api("state"), api("menu")]);
      S.state = st;
      S.menu = menu;
      S.t0 = Date.now();
      if (!S.reportDate) {
        S.reportDate = st.today_date;
        $("#rep-date").value = S.reportDate;
      }
      const totalSt = st.stations.length;
      const occ = st.stations.filter((x) => x.session).length;
      $("#hdr-occ").textContent = `● ${occ}/${totalSt} in use`;
      $("#hdr-today").textContent = `${money(st.today_total)} today`;
      renderStations();
      if (S.tab === "food") renderFoodTab();
      if (S.tab === "settings") renderSettings();
      if (S.tab === "report" && !silent) await loadReport();
    } catch (e) {
      if (!silent) {
        fail(e);
        if (!S.state) {
          $("#stations-board").innerHTML = `
            <div style="background:var(--panel);border:1px solid var(--red);border-radius:8px;padding:22px 26px;max-width:560px;margin:20px auto;color:var(--text)">
              <h3 style="margin:0 0 8px;color:var(--red)">Cannot reach Red Line server</h3>
              <p style="margin:0;color:var(--muted);line-height:1.5">${esc(e?.message || e)}<br>Make sure <b>start_web.bat</b> / <code>python server.py</code> is running and refresh.</p>
            </div>`;
        }
      }
    }
  }
  setInterval(() => {
    if (!S.modalKind || S.modalKind === "shortcuts") refreshAll(true);
  }, 2500);

  // ---------- Stations Tab ----------
  function renderStations() {
    const board = $("#stations-board");
    const sts = S.state?.stations || [];
    if (!sts.length) {
      board.innerHTML = `<p style="color:var(--muted);padding:16px">No stations configured. Go to Settings to add stations.</p>`;
      return;
    }
    const cfg = S.state.settings;
    board.innerHTML = GROUPS.map((g) => {
      const items = sts.filter((s) => s.type === g.type);
      if (!items.length) return "";
      const cards = items.map((st) => {
        const s = st.session;
        const cls = s ? (s.paused ? "paused" : "occupied") : "free";
        const badge = s ? (s.paused ? "PAUSED" : "OCCUPIED") : "FREE";
        const iconUrl = (ICON_FILES[st.type] || ICON_FILES.pc)[s && !s.paused ? "on" : "off"];
        if (s) {
          return `
            <div class="st-card ${cls}" data-sid="${st.id}" data-num="${st.num}"
                 data-elapsed="${s.elapsed}" data-rate="${s.rate}" data-food="${s.food}" data-paused="${s.paused ? 1 : 0}">
              <span class="st-badge">${badge}</span>
              <span class="st-num">${st.num}</span>
              <div class="st-icon-wrap"><img src="${iconUrl}" alt="${esc(st.type)}"></div>
              <div class="st-name" title="${esc(st.name)}">${esc(st.name)}</div>
              <div class="st-customer" title="${esc(s.customer)}">${esc(s.customer)}</div>
              <div class="st-game" title="${esc(s.game)}">${esc(s.game)}</div>
              <div class="st-timer">${fmtDur(s.elapsed)}</div>
              <div class="st-bill">Bill  ${money(s.total)}</div>
            </div>`;
        }
        const rateTxt = st.type === "ps5"
          ? `${money(cfg.ps5_other_rate)} - ${money(cfg.ps5_gta6_rate)} / hr`
          : `${money(st.rate)} / hr`;
        return `
          <div class="st-card free" data-sid="${st.id}" data-num="${st.num}">
            <span class="st-badge">FREE</span>
            <span class="st-num">${st.num}</span>
            <div class="st-icon-wrap"><img src="${iconUrl}" alt="${esc(st.type)}"></div>
            <div class="st-name" title="${esc(st.name)}">${esc(st.name)}</div>
            <div class="st-rate">${rateTxt}</div>
            <div class="st-tap">Tap to start session</div>
          </div>`;
      }).join("");
      return `
        <div class="st-group">
          <div class="st-group-head">
            <span class="st-group-tick" style="background:${g.color}"></span>
            <span class="st-group-title">${g.label}</span>
            <span class="st-group-count">${items.length} units</span>
          </div>
          <div class="st-grid">${cards}</div>
        </div>`;
    }).join("");

    $$(".st-card", board).forEach((card) => {
      card.addEventListener("click", () => openStation(Number(card.dataset.sid)));
    });
  }

  function showKeyHint() {
    const el = $("#st-key-hint");
    if (!S.keyBuf) {
      el.className = "st-hint";
      el.textContent = "Type a station number then Enter to open it   ·   number + P to pause / resume   ·   Ctrl+1-4 switch tabs   ·   F1 all shortcuts";
      return;
    }
    const n = Number(S.keyBuf);
    const st = (S.state?.stations || []).find((x) => x.num === n);
    el.className = "st-hint active-buf";
    el.textContent = `Station ${S.keyBuf}  (${st ? st.name : "no such station"})     Enter = open     P = pause / resume     Esc = cancel`;
  }

  async function openStation(stationId) {
    const st = (S.state?.stations || []).find((x) => x.id === stationId);
    if (!st) return;
    if (st.session) {
      await openSessionModal(st.session.id);
    } else {
      openStartModal(st);
    }
  }

  async function togglePauseByStation(stationId) {
    const st = (S.state?.stations || []).find((x) => x.id === stationId);
    if (!st || !st.session) return;
    try {
      await api(st.session.paused ? "session/resume" : "session/pause", { session_id: st.session.id });
      toast(`${st.name} ${st.session.paused ? "resumed" : "paused"}`);
      await refreshAll(true);
    } catch (e) { fail(e); }
  }

  // ---------- Modal helpers ----------
  function showModal(html, kind, wide = false) {
    S.modalKind = kind;
    const box = $("#modal-box");
    box.className = "modal-box" + (wide ? " wide" : "");
    box.innerHTML = html;
    $("#modal-backdrop").hidden = false;
  }
  function closeModal() {
    S.modalKind = null;
    S.openSession = null;
    $("#modal-backdrop").hidden = true;
    $("#modal-box").innerHTML = "";
  }
  $("#modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });

  // ---------- Start Session Modal ----------
  function openStartModal(st) {
    const games = S.state?.games?.[st.type] || ["Other"];
    const cfg = S.state.settings;
    const initialRate = st.type === "ps5" ? (isGta6(games[0]) ? cfg.ps5_gta6_rate : cfg.ps5_other_rate) : st.rate;
    const datalist = games.map((g) => `<option value="${esc(g)}"></option>`).join("");
    showModal(`
      <h2 class="modal-title">${esc(st.name)}</h2>
      <div class="modal-sub">Start a new gaming session</div>
      <div class="modal-form-row">
        <label for="st-cust">Customer name *</label>
        <input id="st-cust" class="rl-input" placeholder="Required" autocomplete="off">
      </div>
      <div class="modal-form-row">
        <label for="st-phone">Phone (optional)</label>
        <input id="st-phone" class="rl-input" placeholder="Phone number" inputmode="tel">
      </div>
      <div class="modal-form-row">
        <label for="st-game">What are they playing?</label>
        <input id="st-game" class="rl-input" list="games-dl" value="${esc(games[0])}">
        <datalist id="games-dl">${datalist}</datalist>
      </div>
      <div class="modal-form-row">
        <label>Rate</label>
        <div id="st-rate-readout" style="font-size:15px;font-weight:800;color:var(--gold)">${money(initialRate)} / hour</div>
      </div>
      <div class="modal-err" id="st-err"></div>
      <div class="modal-actions">
        <button class="btn" id="st-cancel">Cancel</button>
        <button class="btn btn-go" id="st-go">Start session</button>
      </div>
    `, "start");

    const gameEl = $("#st-game");
    const rateEl = $("#st-rate-readout");
    const updateRate = () => {
      if (st.type === "ps5") {
        const r = isGta6(gameEl.value) ? cfg.ps5_gta6_rate : cfg.ps5_other_rate;
        rateEl.textContent = `${money(r)} / hour`;
      }
    };
    gameEl.addEventListener("input", updateRate);
    $("#st-cancel").addEventListener("click", closeModal);
    const submit = async () => {
      const customer = $("#st-cust").value.trim();
      if (!customer) {
        $("#st-err").textContent = "Please enter the customer's name.";
        $("#st-cust").focus();
        return;
      }
      try {
        await api("session/start", {
          station_id: st.id,
          customer,
          phone: $("#st-phone").value.trim(),
          game: gameEl.value.trim(),
        });
        closeModal();
        toast(`Started ${st.name} for ${customer}`);
        await refreshAll(true);
      } catch (e) {
        $("#st-err").textContent = e.message;
      }
    };
    $("#st-go").addEventListener("click", submit);
    $("#st-cust").focus();
    $$("input", $("#modal-box")).forEach((inp) =>
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); })
    );
  }

  // ---------- Active Session Modal ----------
  async function openSessionModal(sid) {
    try {
      const d = await api(`session?id=${sid}`);
      S.openSession = d;
      S.t0 = Date.now();
      renderSessionModal();
    } catch (e) { fail(e); }
  }

  function renderSessionModal() {
    const d = S.openSession;
    if (!d) return;
    const games = S.state?.games?.[d.station_type] || ["Other"];
    const menuCats = S.menu.filter((m) => m.category === S.openSessionCat);
    const orderRows = d.orders.length
      ? d.orders.map((o) => `
          <div class="sess-ord-row">
            <span style="flex:1">${esc(o.item_name)} <span style="color:var(--muted);font-size:11.5px">(${esc(o.category)})</span></span>
            <div class="qty-box">
              <button data-oq="${o.id}" data-d="-1">−</button>
              <span>${o.qty}</span>
              <button data-oq="${o.id}" data-d="1">+</button>
            </div>
            <span style="min-width:68px;text-align:right;font-weight:700">${money(o.price * o.qty)}</span>
            <button class="btn btn-sm btn-danger" data-odel="${o.id}" data-q="${o.qty}" title="Remove">×</button>
          </div>`).join("")
      : `<div style="color:var(--muted);padding:12px 4px;text-align:center">No food or drinks ordered yet.</div>`;

    const menuRows = menuCats.length
      ? menuCats.map((m) => `
          <div class="menu-item-row" data-madd="${m.id}">
            <div class="menu-item-info">
              <div class="menu-item-name">${esc(m.name)}</div>
              <div class="menu-item-price">${money(m.price)}</div>
            </div>
            <button class="btn btn-sm btn-accent" data-madd="${m.id}">+ Add</button>
          </div>`).join("")
      : `<div style="color:var(--muted);padding:12px">No items in ${esc(S.openSessionCat)}.</div>`;

    showModal(`
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <h2 class="modal-title">${esc(d.station_name)} — ${esc(d.customer)}</h2>
          <div class="modal-sub">${d.phone ? esc(d.phone) + " · " : ""}Rate: ${money(d.rate)}/hr ${d.paused ? "· PAUSED" : ""}</div>
        </div>
        <div class="sess-timer-big ${d.paused ? "paused" : ""}" id="sess-live-timer">${fmtDur(d.elapsed)}</div>
      </div>

      <div class="sess-meta">
        <label style="color:var(--muted);font-size:12.5px">Game:</label>
        <input id="sess-game-inp" class="rl-input" list="sess-games-dl" value="${esc(d.game)}" style="width:190px">
        <datalist id="sess-games-dl">${games.map((g) => `<option value="${esc(g)}"></option>`).join("")}</datalist>
        <button class="btn btn-sm" id="sess-game-save">Update game</button>
        <span class="flex-spacer"></span>
        <button class="btn ${d.paused ? "btn-go" : "btn-warn"}" id="sess-pause-btn">${d.paused ? "Resume (F2)" : "Pause session (F2)"}</button>
      </div>

      <div class="sess-split">
        <div>
          <div style="font-weight:700;margin-bottom:4px;color:var(--text)">Ordered items</div>
          <div class="sess-orders-box">${orderRows}</div>
          <div class="sess-totals">
            <div class="sess-tot-line"><span style="color:var(--muted)">Time charge</span><b id="sess-live-tc">${money(d.time_charge)}</b></div>
            <div class="sess-tot-line"><span style="color:var(--muted)">Food &amp; drinks</span><b>${money(d.food)}</b></div>
            <div class="sess-tot-line sess-tot-grand"><span>TOTAL</span><span id="sess-live-total">${money(d.total)}</span></div>
          </div>
        </div>
        <div>
          <div class="cat-tabs">
            ${CATEGORIES.map((c) => `<button class="cat-tab ${S.openSessionCat === c ? "active" : ""}" data-cat="${c}">${c}</button>`).join("")}
          </div>
          <div class="sess-menu-list">${menuRows}</div>
        </div>
      </div>

      <div class="modal-actions">
        <button class="btn btn-danger" id="sess-cancel-btn">Cancel session</button>
        <span class="flex-spacer"></span>
        <button class="btn" id="sess-close-btn">Back (Esc)</button>
        <button class="btn btn-go" id="sess-end-btn">End session &amp; bill (F4)</button>
      </div>
    `, "session", true);

    $("#sess-close-btn").addEventListener("click", () => { closeModal(); refreshAll(true); });
    $("#sess-pause-btn").addEventListener("click", async () => {
      try {
        await api(d.paused ? "session/resume" : "session/pause", { session_id: d.id });
        await openSessionModal(d.id);
        refreshAll(true);
      } catch (e) { fail(e); }
    });
    $("#sess-game-save").addEventListener("click", async () => {
      try {
        await api("session/game", { session_id: d.id, game: $("#sess-game-inp").value.trim() });
        toast("Game updated");
        await openSessionModal(d.id);
        refreshAll(true);
      } catch (e) { fail(e); }
    });
    $("#sess-end-btn").addEventListener("click", () => openCheckoutModal(d));
    $("#sess-cancel-btn").addEventListener("click", async () => {
      if (!confirm("Cancel and discard this session? Nothing will be charged.")) return;
      try {
        await api("session/cancel", { session_id: d.id });
        closeModal();
        toast("Session cancelled");
        await refreshAll(true);
      } catch (e) { fail(e); }
    });
    $$(".cat-tab", $("#modal-box")).forEach((b) =>
      b.addEventListener("click", () => { S.openSessionCat = b.dataset.cat; renderSessionModal(); })
    );
    $$("[data-madd]", $("#modal-box")).forEach((el) =>
      el.addEventListener("click", async (e) => {
        e.stopPropagation();
        const itemId = Number(el.dataset.madd);
        try {
          S.openSession = await api("order", { session_id: d.id, item_id: itemId, qty: 1 });
          S.t0 = Date.now();
          renderSessionModal();
        } catch (err) { fail(err); }
      })
    );
    $$("[data-oq]", $("#modal-box")).forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api("order/qty", { order_id: Number(b.dataset.oq), delta: Number(b.dataset.d) });
          await openSessionModal(d.id);
        } catch (e) { fail(e); }
      })
    );
    $$("[data-odel]", $("#modal-box")).forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api("order/qty", { order_id: Number(b.dataset.odel), delta: -Number(b.dataset.q) });
          await openSessionModal(d.id);
        } catch (e) { fail(e); }
      })
    );
  }

  // ---------- Checkout Modal (percentage discount matching .exe) ----------
  function openCheckoutModal(d) {
    const dtSec = d.paused ? 0 : (Date.now() - S.t0) / 1000;
    const roundMin = S.state?.settings?.round_min || 1;
    const tc = calcTimeCharge(d.rate, d.elapsed + dtSec, roundMin);
    const food = Number(d.food || 0);
    const gross = tc + food;
    let payMethod = "Cash";

    showModal(`
      <h2 class="modal-title">${esc(d.station_name)} — ${esc(d.customer)}</h2>
      <div class="modal-sub">Played ${fmtDur(d.elapsed + dtSec)} (${esc(d.game)})</div>

      <div class="modal-form-row"><label>Time charge</label><b style="text-align:right">${money(tc)}</b></div>
      <div class="modal-form-row"><label>Food &amp; drinks</label><b style="text-align:right">${money(food)}</b></div>
      <div class="modal-form-row">
        <label for="chk-disc">Discount (%)</label>
        <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px">
          <span id="chk-disc-amt" style="color:var(--muted);font-size:12.5px"></span>
          <input id="chk-disc" type="number" min="0" max="100" step="0.5" value="0" class="rl-input" style="width:90px;text-align:right">
          <span>%</span>
        </div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border);margin:14px 0">
      <div class="modal-form-row">
        <label style="font-size:15px;font-weight:700;color:var(--text)">TOTAL</label>
        <div id="chk-total" style="text-align:right;font-size:28px;font-weight:900;color:var(--gold)">${money(gross)}</div>
      </div>
      <div class="modal-form-row" style="margin-top:14px">
        <label>Payment</label>
        <div class="pay-pills" style="justify-content:flex-end">
          ${["Cash", "UPI", "Card"].map((p) => `<button type="button" class="pay-pill ${p === payMethod ? "active" : ""}" data-pay="${p}">${p}</button>`).join("")}
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn" id="chk-back">Back</button>
        <button class="btn btn-go" id="chk-confirm">Confirm &amp; close session</button>
      </div>
    `, "checkout");

    const upd = () => {
      const pct = Math.min(100, Math.max(0, Number($("#chk-disc").value || 0)));
      const disc = Math.round(gross * pct) / 100;
      $("#chk-disc-amt").textContent = disc > 0 ? `-${money(disc)}` : "";
      $("#chk-total").textContent = money(gross - disc);
    };
    $("#chk-disc").addEventListener("input", upd);
    $$(".pay-pill", $("#modal-box")).forEach((b) =>
      b.addEventListener("click", () => {
        payMethod = b.dataset.pay;
        $$(".pay-pill", $("#modal-box")).forEach((x) => x.classList.toggle("active", x.dataset.pay === payMethod));
      })
    );
    $("#chk-back").addEventListener("click", () => openSessionModal(d.id));
    $("#chk-confirm").addEventListener("click", async () => {
      const pct = Math.min(100, Math.max(0, Number($("#chk-disc").value || 0)));
      try {
        const res = await api("session/end", { session_id: d.id, discount_pct: pct, payment: payMethod });
        openReceiptModal(res.id, res.receipt);
        await refreshAll(true);
      } catch (e) { fail(e); }
    });
  }

  function openReceiptModal(sid, text) {
    showModal(`
      <h2 class="modal-title">Receipt #${sid}</h2>
      <pre class="receipt-pre">${esc(text)}</pre>
      <div class="modal-actions">
        <button class="btn" id="rcp-dl">Download .txt</button>
        <button class="btn" id="rcp-print">Print</button>
        <button class="btn btn-accent" id="rcp-close">Close (Enter)</button>
      </div>
    `, "receipt");
    $("#rcp-close").addEventListener("click", closeModal);
    $("#rcp-dl").addEventListener("click", () => {
      if (useDemo && window.RL_DEMO) window.RL_DEMO.downloadReceipt(sid);
      else window.location.href = `/api/receipt?id=${sid}&download=1`;
    });
    $("#rcp-print").addEventListener("click", () => {
      const w = window.open("", "_blank", "width=420,height=600");
      if (!w) return;
      w.document.write(`<pre style="font-family:'Courier New',monospace;font-size:13px">${esc(text)}</pre>`);
      w.document.close();
      w.print();
    });
  }

  // ---------- Food & Drinks Tab ----------
  function renderFoodTab() {
    const sel = $("#food-order-for");
    const prev = sel.value;
    const active = (S.state?.stations || []).filter((s) => s.session);
    sel.innerHTML = `<option value="">— Choose an occupied station —</option>` +
      active.map((s) => `<option value="${s.session.id}">${esc(s.name)} - ${esc(s.session.customer)}</option>`).join("");
    if (active.some((s) => String(s.session.id) === prev)) sel.value = prev;

    const wrap = $("#food-menu-wrap");
    const cats = [...new Set([...CATEGORIES, ...S.menu.map((m) => m.category)])];
    wrap.innerHTML = cats.map((cat) => {
      const items = S.menu.filter((m) => m.category === cat);
      const rows = items.length
        ? items.map((m) => {
            const q = S.qtyMap[m.id] || 1;
            return `
              <div class="menu-item-row" data-dbl-add="${m.id}">
                <div class="menu-item-info">
                  <div class="menu-item-name">${esc(m.name)}</div>
                  <div class="menu-item-price">${money(m.price)}</div>
                </div>
                <div class="qty-box">
                  <button data-fq="${m.id}" data-d="-1">−</button>
                  <span id="fq-${m.id}">${q}</span>
                  <button data-fq="${m.id}" data-d="1">+</button>
                </div>
                <button class="btn btn-sm btn-accent" data-fadd="${m.id}">Add</button>
                <button class="btn btn-sm" data-fedit="${m.id}" title="Edit item">Edit</button>
              </div>`;
          }).join("")
        : `<div style="padding:14px;color:var(--muted)">No items yet.</div>`;
      return `
        <div class="menu-col">
          <div class="menu-col-head"><span>${esc(cat)}</span><span style="color:var(--muted);font-size:12px">${items.length} items</span></div>
          <div>${rows}</div>
        </div>`;
    }).join("");

    $$("[data-fq]", wrap).forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = Number(b.dataset.fq);
        S.qtyMap[id] = Math.min(50, Math.max(1, (S.qtyMap[id] || 1) + Number(b.dataset.d)));
        $(`#fq-${id}`).textContent = S.qtyMap[id];
      })
    );
    const doAdd = async (id) => {
      const sid = Number(sel.value);
      if (!sid) return toast("Choose an occupied station in 'Order for' first.", true);
      const m = S.menu.find((x) => x.id === id);
      const qty = S.qtyMap[id] || 1;
      try {
        await api("order", { session_id: sid, item_id: id, qty });
        S.qtyMap[id] = 1;
        $(`#fq-${id}`).textContent = "1";
        const stTxt = sel.options[sel.selectedIndex]?.text || "";
        $("#food-msg").textContent = `Added ${qty} x ${m.name} to ${stTxt}`;
        toast(`Added ${qty} × ${m.name}`);
        await refreshAll(true);
      } catch (err) { fail(err); }
    };
    $$("[data-fadd]", wrap).forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); doAdd(Number(b.dataset.fadd)); }));
    $$("[data-dbl-add]", wrap).forEach((r) => r.addEventListener("dblclick", () => doAdd(Number(r.dataset.dblAdd))));
    $$("[data-fedit]", wrap).forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const m = S.menu.find((x) => x.id === Number(b.dataset.fedit));
        openMenuModal(m);
      })
    );
  }
  $("#btn-add-menu-item").addEventListener("click", () => openMenuModal(null));

  function openMenuModal(item) {
    const m = item || { id: 0, category: "Snacks", name: "", price: "" };
    showModal(`
      <h2 class="modal-title">${m.id ? "Edit menu item" : "Add menu item"}</h2>
      <div class="modal-form-row">
        <label for="mn-cat">Category</label>
        <input id="mn-cat" class="rl-input" list="cats-dl" value="${esc(m.category)}">
        <datalist id="cats-dl">${CATEGORIES.map((c) => `<option value="${c}"></option>`).join("")}</datalist>
      </div>
      <div class="modal-form-row">
        <label for="mn-name">Name</label>
        <input id="mn-name" class="rl-input" value="${esc(m.name)}" placeholder="Item name">
      </div>
      <div class="modal-form-row">
        <label for="mn-price">Price (${esc(cur())})</label>
        <input id="mn-price" type="number" step="1" min="0" class="rl-input" value="${m.price}">
      </div>
      <div class="modal-err" id="mn-err"></div>
      <div class="modal-actions">
        ${m.id ? `<button class="btn btn-danger" id="mn-del">Delete</button>` : ""}
        <span class="flex-spacer"></span>
        <button class="btn" id="mn-cancel">Cancel</button>
        <button class="btn btn-accent" id="mn-save">Save</button>
      </div>
    `, "menu");
    $("#mn-cancel").addEventListener("click", closeModal);
    $("#mn-save").addEventListener("click", async () => {
      try {
        await api("menu/save", {
          id: m.id,
          category: $("#mn-cat").value.trim(),
          name: $("#mn-name").value.trim(),
          price: Number($("#mn-price").value),
        });
        closeModal();
        toast("Menu item saved");
        await refreshAll(true);
      } catch (e) { $("#mn-err").textContent = e.message; }
    });
    if (m.id) {
      $("#mn-del").addEventListener("click", async () => {
        if (!confirm(`Delete '${m.name}'? Past bills are not affected.`)) return;
        try {
          await api("menu/delete", { id: m.id });
          closeModal();
          toast("Item deleted");
          await refreshAll(true);
        } catch (e) { fail(e); }
      });
    }
  }

  // ---------- Daily Report Tab ----------
  function drawBarChart(canvas, labels, values, highlightIdx) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || canvas.parentElement.clientWidth - 24);
    const h = 220;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const l = 48, r = 14, t = 18, b = 28;
    const ph = h - t - b;
    const mx = Math.max(0, ...values);
    const top = niceMax(mx);

    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const y = t + ph * (1 - i / 4);
      ctx.strokeStyle = "#232a45";
      ctx.setLineDash(i ? [2, 4] : []);
      ctx.beginPath();
      ctx.moveTo(l, y);
      ctx.lineTo(w - r, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#8a93b4";
      ctx.textAlign = "right";
      ctx.fillText(shortNum(top * i / 4), l - 6, y);
    }

    const n = Math.max(1, values.length);
    const slot = (w - l - r) / n;
    const bw = slot * 0.62;
    values.forEach((v, i) => {
      const x0 = l + slot * i + (slot - bw) / 2;
      const y1 = h - b;
      const y0 = y1 - (ph * v) / top;
      if (v > 0) {
        const grad = ctx.createLinearGradient(0, y0, 0, y1);
        if (i === highlightIdx) {
          grad.addColorStop(0, "#7df0ff");
          grad.addColorStop(1, "#0b7f99");
        } else {
          grad.addColorStop(0, "#b79cff");
          grad.addColorStop(1, "#5428d0");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x0, y0, bw, y1 - y0);
        if (slot > 28) {
          ctx.fillStyle = "#eef0fa";
          ctx.textAlign = "center";
          ctx.font = "bold 10px 'Segoe UI', sans-serif";
          ctx.fillText(shortNum(v), x0 + bw / 2, y0 - 8);
        }
      }
      ctx.fillStyle = "#8a93b4";
      ctx.textAlign = "center";
      ctx.font = "10.5px 'Segoe UI', sans-serif";
      ctx.fillText(labels[i], x0 + bw / 2, y1 + 14);
    });

    if (mx === 0) {
      ctx.fillStyle = "#8a93b4";
      ctx.textAlign = "center";
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.fillText("No sales recorded", w / 2, h / 2);
    }
  }

  async function loadReport() {
    const d = $("#rep-date").value || S.state?.today_date || "";
    try {
      const rep = await api("report" + (d ? `?date=${encodeURIComponent(d)}` : ""));
      S.report = rep;
      S.reportDate = rep.date;
      $("#rep-date").value = rep.date;
      $("#kpi-total").textContent = money(rep.total);
      $("#kpi-time").textContent = money(rep.time_charge);
      $("#kpi-food").textContent = money(rep.food_total);
      $("#kpi-count").textContent = String(rep.count);
      $("#kpi-avg").textContent = money(rep.avg);

      const catTxt = Object.entries(rep.by_category).map(([k, v]) => `${k} ${money(v)}`).join("   ");
      const payTxt = Object.entries(rep.by_payment).map(([k, v]) => `${k} ${money(v)}`).join("   ");
      $("#rep-breakdown").textContent = `Food: ${catTxt}      Payments: ${payTxt}`;

      drawBarChart($("#chart-hour"), rep.hour_labels, rep.hour_values, rep.hour_peak);
      drawBarChart($("#chart-days"), rep.days_labels, rep.days_values, 6);
      renderReportTable();
    } catch (e) { fail(e); }
  }

  function renderReportTable() {
    const tb = $("#rep-tbody");
    const rows = S.report?.sessions || [];
    if (!rows.length) {
      tb.innerHTML = `<tr><td colspan="12" style="text-align:center;color:var(--muted);padding:24px">No ended sessions on this day.</td></tr>`;
      return;
    }
    const html = [];
    rows.forEach((s) => {
      const open = S.expandedRows.has(s.id);
      const sel = S.selectedSessionRow === s.id;
      html.push(`
        <tr class="sess-row ${sel ? "selected" : ""}" data-rid="${s.id}">
          <td><button class="expand-btn" data-toggle="${s.id}">${s.orders.length ? (open ? "▾" : "▸") : ""}</button></td>
          <td>${esc(s.station_name)}</td>
          <td>${esc(s.customer)}</td>
          <td>${esc(s.game)}</td>
          <td>${esc(s.start_fmt)}</td>
          <td>${esc(s.end_fmt)}</td>
          <td>${esc(s.duration)}</td>
          <td class="num">${money(s.time_charge)}</td>
          <td class="num">${money(s.food_total)}</td>
          <td class="num">${money(s.discount)}</td>
          <td class="num"><b>${money(s.total)}</b></td>
          <td>${esc(s.payment)}</td>
        </tr>`);
      if (open && s.orders.length) {
        s.orders.forEach((o) => {
          html.push(`
            <tr class="order-child">
              <td></td><td></td>
              <td>${o.qty} x ${esc(o.item_name)}</td>
              <td>${esc(o.category)}</td>
              <td></td><td></td><td></td><td></td>
              <td class="num">${money(o.price * o.qty)}</td>
              <td></td><td></td><td></td>
            </tr>`);
        });
      }
    });
    tb.innerHTML = html.join("");

    $$("tr.sess-row", tb).forEach((tr) => {
      const id = Number(tr.dataset.rid);
      tr.addEventListener("click", () => { S.selectedSessionRow = id; renderReportTable(); });
      tr.addEventListener("dblclick", () => {
        if (S.expandedRows.has(id)) S.expandedRows.delete(id);
        else S.expandedRows.add(id);
        renderReportTable();
      });
    });
    $$("[data-toggle]", tb).forEach((btn) =>
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.toggle);
        if (S.expandedRows.has(id)) S.expandedRows.delete(id);
        else S.expandedRows.add(id);
        renderReportTable();
      })
    );
  }

  function shiftReportDay(delta) {
    const base = $("#rep-date").value || S.state?.today_date;
    const d = new Date(base + "T12:00:00");
    d.setDate(d.getDate() + delta);
    $("#rep-date").value = d.toISOString().slice(0, 10);
    loadReport();
  }
  $("#rep-prev").addEventListener("click", () => shiftReportDay(-1));
  $("#rep-next").addEventListener("click", () => shiftReportDay(1));
  $("#rep-today").addEventListener("click", () => { $("#rep-date").value = S.state?.today_date || ""; loadReport(); });
  $("#rep-date").addEventListener("change", loadReport);
  $("#rep-expand").addEventListener("click", () => { (S.report?.sessions || []).forEach((s) => S.expandedRows.add(s.id)); renderReportTable(); });
  $("#rep-collapse").addEventListener("click", () => { S.expandedRows.clear(); renderReportTable(); });
  $("#rep-csv").addEventListener("click", () => {
    if (useDemo && window.RL_DEMO) window.RL_DEMO.downloadCSV(S.reportDate);
    else window.location.href = `/api/report/csv?date=${encodeURIComponent(S.reportDate)}`;
  });
  $("#rep-dl-all").addEventListener("click", () => {
    if (!S.report?.sessions?.length) return toast("There are no ended sessions on this day.", true);
    if (useDemo && window.RL_DEMO) window.RL_DEMO.downloadAllBills(S.reportDate);
    else window.location.href = `/api/report/bills?date=${encodeURIComponent(S.reportDate)}`;
  });
  $("#rep-dl-bill").addEventListener("click", () => {
    if (!S.selectedSessionRow) return toast("Select a session in the list first.", true);
    if (useDemo && window.RL_DEMO) window.RL_DEMO.downloadReceipt(S.selectedSessionRow);
    else window.location.href = `/api/receipt?id=${S.selectedSessionRow}&download=1`;
  });
  $("#rep-details").addEventListener("click", async () => {
    if (!S.selectedSessionRow) return toast("Select a session in the list first.", true);
    try {
      const r = await api(`receipt?id=${S.selectedSessionRow}`);
      openReceiptModal(S.selectedSessionRow, r.text);
    } catch (e) { fail(e); }
  });
  window.addEventListener("resize", () => {
    if (S.tab === "report" && S.report) {
      drawBarChart($("#chart-hour"), S.report.hour_labels, S.report.hour_values, S.report.hour_peak);
      drawBarChart($("#chart-days"), S.report.days_labels, S.report.days_values, 6);
    }
  });

  // ---------- Settings Tab ----------
  function renderSettings() {
    const cfg = S.state?.settings;
    if (!cfg) return;
    if (document.activeElement !== $("#set-cur")) $("#set-cur").value = cfg.currency;
    if (document.activeElement !== $("#set-round")) $("#set-round").value = String(cfg.round_min);
    if (document.activeElement !== $("#set-day")) $("#set-day").value = String(cfg.day_start);
    $("#set-db-info").textContent = `Connected to: ${cfg.db_label}`;

    const tb = $("#set-stations-tbody");
    const sts = [...(S.state?.stations || [])].sort((a, b) => a.type.localeCompare(b.type) || a.id - b.id);
    tb.innerHTML = sts.map((s) => `
      <tr>
        <td><b>${esc(s.name)}</b></td>
        <td>${TYPE_LABELS[s.type] || s.type}</td>
        <td class="num">${money(s.rate)}</td>
        <td style="text-align:right">
          <button class="btn btn-sm" data-sedit="${s.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-sdel="${s.id}">Delete</button>
        </td>
      </tr>`).join("");

    $$("[data-sedit]", tb).forEach((b) =>
      b.addEventListener("click", () => {
        const st = S.state.stations.find((x) => x.id === Number(b.dataset.sedit));
        openStationModal(st);
      })
    );
    $$("[data-sdel]", tb).forEach((b) =>
      b.addEventListener("click", async () => {
        const st = S.state.stations.find((x) => x.id === Number(b.dataset.sdel));
        if (!st) return;
        if (!confirm(`Delete '${st.name}'? Past sales are kept in the reports.`)) return;
        try {
          await api("station/delete", { id: st.id });
          toast("Station deleted");
          await refreshAll(true);
        } catch (e) { fail(e); }
      })
    );
  }

  $("#btn-save-settings").addEventListener("click", async () => {
    try {
      await api("settings", {
        currency: $("#set-cur").value.trim() || "₹",
        round_min: Number($("#set-round").value),
        day_start: Number($("#set-day").value),
      });
      toast("Settings saved.");
      await refreshAll(true);
    } catch (e) { fail(e); }
  });
  $("#btn-add-station").addEventListener("click", () => openStationModal(null));
  $("#btn-export-setup").addEventListener("click", () => {
    if (useDemo && window.RL_DEMO) window.RL_DEMO.exportSetup();
    else window.location.href = "/api/setup/export";
  });
  $("#btn-import-setup").addEventListener("click", () => $("#import-setup-file").click());
  $("#import-setup-file").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!confirm("Import stations, menu and billing settings from this file? Sales history is NOT touched.")) return;
      await api("setup/import", data);
      toast("Setup imported.");
      await refreshAll(true);
    } catch (err) { fail(err); }
    e.target.value = "";
  });

  function openStationModal(st) {
    const s = st || { id: 0, name: "", type: "pc", rate: 100 };
    showModal(`
      <h2 class="modal-title">${s.id ? "Edit station" : "Add station"}</h2>
      <div class="modal-form-row">
        <label for="stn-name">Station name</label>
        <input id="stn-name" class="rl-input" value="${esc(s.name)}" placeholder="e.g. PC 7">
      </div>
      <div class="modal-form-row">
        <label for="stn-type">Type</label>
        <select id="stn-type" class="rl-select">
          ${Object.entries(TYPE_LABELS).map(([k, v]) => `<option value="${k}" ${k === s.type ? "selected" : ""}>${v}</option>`).join("")}
        </select>
      </div>
      <div class="modal-form-row">
        <label for="stn-rate">Rate / hour (${esc(cur())})</label>
        <input id="stn-rate" type="number" step="1" min="0" class="rl-input" value="${s.rate}">
      </div>
      <div class="modal-err" id="stn-err"></div>
      <div class="modal-actions">
        <button class="btn" id="stn-cancel">Cancel</button>
        <button class="btn btn-accent" id="stn-save">Save</button>
      </div>
    `, "station");
    $("#stn-cancel").addEventListener("click", closeModal);
    $("#stn-save").addEventListener("click", async () => {
      try {
        await api("station/save", {
          id: s.id,
          name: $("#stn-name").value.trim(),
          type: $("#stn-type").value,
          rate: Number($("#stn-rate").value),
        });
        closeModal();
        toast("Station saved");
        await refreshAll(true);
      } catch (e) { $("#stn-err").textContent = e.message; }
    });
  }

  // ---------- Shortcuts Modal (F1) ----------
  function openShortcutsModal() {
    const rows = [
      ["Station board", "number + Enter", "Open that station (start or manage)"],
      ["Station board", "number + P", "Pause / resume that station"],
      ["Anywhere", "Ctrl+1 / 2 / 3 / 4", "Stations / Food & Drinks / Daily Report / Settings"],
      ["Anywhere", "F11", "Toggle full screen"],
      ["Anywhere", "F1", "Show this shortcuts window"],
      ["Session window", "F2", "Pause / resume session"],
      ["Session window", "F4", "End session & bill"],
      ["Session window", "Esc", "Back to station board (session keeps running)"],
      ["Daily Report", "Left / Right / T", "Previous day / next day / today"],
    ];
    showModal(`
      <h2 class="modal-title">Keyboard Shortcuts</h2>
      <table class="rl-table" style="margin-top:10px">
        <thead><tr><th>Where</th><th>Keys</th><th>Does</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td style="color:var(--muted)">${r[0]}</td><td><b style="color:var(--cyan)">${r[1]}</b></td><td>${r[2]}</td></tr>`).join("")}</tbody>
      </table>
      <div class="modal-actions"><button class="btn btn-accent" id="sc-close">Close (Esc)</button></div>
    `, "shortcuts", true);
    $("#sc-close").addEventListener("click", closeModal);
  }

  // ---------- Global Keyboard Shortcuts ----------
  document.addEventListener("keydown", (e) => {
    const inInput = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);

    if (e.key === "F1") { e.preventDefault(); openShortcutsModal(); return; }
    if (e.key === "F11") {
      e.preventDefault();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (e.key === "Escape") {
      if (S.modalKind) { closeModal(); return; }
      if (S.keyBuf) { S.keyBuf = ""; showKeyHint(); return; }
      return;
    }
    if (e.ctrlKey && ["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      if (S.modalKind === "session") {
        if (["1", "2", "3"].includes(e.key)) {
          S.openSessionCat = CATEGORIES[Number(e.key) - 1];
          renderSessionModal();
        }
        return;
      }
      switchTab(["stations", "food", "report", "settings"][Number(e.key) - 1]);
      return;
    }
    if (S.modalKind === "session" && S.openSession) {
      if (e.key === "F2") { e.preventDefault(); $("#sess-pause-btn")?.click(); return; }
      if (e.key === "F4") { e.preventDefault(); $("#sess-end-btn")?.click(); return; }
      return;
    }
    if (S.modalKind === "receipt" && e.key === "Enter") { e.preventDefault(); closeModal(); return; }
    if (S.modalKind || inInput) return;

    if (S.tab === "report") {
      if (e.key === "ArrowLeft") { shiftReportDay(-1); return; }
      if (e.key === "ArrowRight") { shiftReportDay(1); return; }
      if (e.key.toLowerCase() === "t") { $("#rep-today").click(); return; }
    }
    if (S.tab === "stations") {
      if (/^[0-9]$/.test(e.key)) {
        S.keyBuf = (S.keyBuf + e.key).slice(0, 3);
        showKeyHint();
      } else if (e.key === "Backspace" && S.keyBuf) {
        S.keyBuf = S.keyBuf.slice(0, -1);
        showKeyHint();
      } else if (e.key === "Enter" && S.keyBuf) {
        const st = (S.state?.stations || []).find((x) => x.num === Number(S.keyBuf));
        S.keyBuf = "";
        showKeyHint();
        if (st) openStation(st.id);
      } else if (e.key.toLowerCase() === "p" && S.keyBuf) {
        const st = (S.state?.stations || []).find((x) => x.num === Number(S.keyBuf));
        S.keyBuf = "";
        showKeyHint();
        if (st) togglePauseByStation(st.id);
      }
    }
  });

  // Boot straight into the dashboard — NO product key prompt
  refreshAll();
})();
