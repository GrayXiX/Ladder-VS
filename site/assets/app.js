/* The Ladder - static app. No dependencies. */
(() => {
  "use strict";

  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  let TIERS = [];
  let HAX = [];
  let PSW = [];
  let VSBW = [];
  let TYPES = {};
  let TERMS = [];

  const PROFILE_KEY = "ladder.profiles.v1";
  const FIELDS = ["standing", "force", "speed", "durability", "range", "stamina", "intelligence", "hax", "resist"];
  const SPEEDS = ["Below Human", "Human", "Peak Human", "Superhuman", "Supersonic", "Hypersonic", "Relativistic", "FTL", "Immeasurable", "Infinite", "Transfinite"];
  const RANGES = ["Personal", "Local", "Planetary", "Stellar", "Galactic", "Universal", "Multiversal", "Frame", "Totality", "Unreachable"];
  const INTELLIGENCES = ["Low", "Average", "Above Average", "Gifted", "Genius", "Supergenius", "Nigh-Omniscient", "Omniscient"];

  const draft = {};
  const chipUI = {};
  let SHARED = [];

  /* ---------- data ---------- */

  async function boot() {
    try {
      const [tiers, hax, psw, vsbw, types, terms] = await Promise.all([
        fetch("data/tiers.json").then((r) => r.json()),
        fetch("data/hax.json").then((r) => r.json()),
        fetch("data/psw.json").then((r) => r.json()),
        fetch("data/vsbw.json").then((r) => r.json()),
        fetch("data/hax-types.json").then((r) => r.json()),
        fetch("data/terms.json").then((r) => r.json()),
      ]);
      TIERS = tiers.tiers;
      HAX = hax.groups;
      PSW = psw.tiers;
      VSBW = vsbw.groups;
      TYPES = types.types || {};
      TERMS = terms.groups || [];
    } catch (err) {
      $("main").innerHTML =
        '<p class="err">The data could not be loaded. Open the site over HTTP: run <code>python3 -m http.server 8000 --bind 127.0.0.1</code> in the <code>site</code> folder and open <code>http://127.0.0.1:8000</code>.</p>';
      return;
    }
    renderLadder();
    renderRefs();
    renderTerms();
    renderHax("");
    renderDatalists();
    initChipFields();
    renderProfiles();
    loadShared();
    wire();
    route();
  }

  /* ---------- ladder ---------- */

  function grades(b) {
    const out = [];
    if (b.low) out.push(`<span class="chip"><b>Low</b> ${esc(b.low)}</span>`);
    if (b.high) out.push(`<span class="chip"><b>High</b> ${esc(b.high)}</span>`);
    if (b.plus) out.push(`<span class="chip chip-plus"><b>+</b> ${esc(b.plus)}</span>`);
    return out.length ? `<div class="grades">${out.join("")}</div>` : "";
  }

  function renderLadder() {
    $("#ladder").innerHTML = TIERS.map(
      (t) => `
      <details class="tier" ${t.n === 1 ? "open" : ""}>
        <summary><span class="tier-n">Tier ${t.n}</span> <strong>${esc(t.name)}</strong></summary>
        <p class="def">${esc(t.definition)}</p>
        ${t.detail ? `<p class="detail">${esc(t.detail)}</p>` : ""}
        ${t.brackets
          .map(
            (b) => `
          <div class="bracket">
            <div class="bracket-head"><span class="bid">${esc(b.id)}</span><span class="bname">${esc(b.name)}</span></div>
            <p class="plain">${esc(b.plain)}</p>
            ${grades(b)}
          </div>`
          )
          .join("")}
      </details>`
    ).join("");
  }

  function renderRefs() {
    $("#psw").innerHTML = `
      <table>
        <thead><tr><th>Tier</th><th>Name</th><th>Sub-tiers</th></tr></thead>
        <tbody>
          ${PSW.map(
            (t) => `<tr><td>${esc(t.tier)}</td><td>${esc(t.name)}</td><td>${esc(t.sub.join(" · "))}</td></tr>`
          ).join("")}
        </tbody>
      </table>`;
    $("#vsbw").innerHTML = `
      <table>
        <thead><tr><th>Tier</th><th>The wiki's labels, lowest to highest</th></tr></thead>
        <tbody>
          ${VSBW.map(
            (t) => `<tr><td>${esc(t.tier)}</td><td>${t.labels.map((l) => `<span class="chip">${esc(l)}</span>`).join(" ")}</td></tr>`
          ).join("")}
        </tbody>
      </table>`;
  }

  function renderTerms() {
    $("#terms").innerHTML = TERMS.map(
      (g) => `
      <details class="hax-group" open>
        <summary>${esc(g.group)} <span class="count">${g.items.length}</span></summary>
        <dl class="termlist">
          ${g.items.map((it) => `<dt>${esc(it.term)}</dt><dd>${esc(it.definition)}</dd>`).join("")}
        </dl>
      </details>`
    ).join("");
  }

  /* ---------- hax ---------- */

  function typeBox(name) {
    const types = TYPES[name];
    if (!types || !types.length) return "";
    return `<details class="typebox"><summary>${types.length} type${types.length > 1 ? "s" : ""}</summary>
      <ul>${types
        .map(
          (t) =>
            `<li><b>${esc(t.type)}${t.name && t.name !== t.type ? " - " + esc(t.name) : ""}.</b> ${esc(t.definition)}</li>`
        )
        .join("")}</ul>
    </details>`;
  }

  function renderHax(query) {
    const q = query.trim().toLowerCase();
    const html = HAX.map((g) => {
      const items = g.items.filter((it) => {
        if (!q) return true;
        const base = (it.name + " " + it.definition).toLowerCase();
        if (base.includes(q)) return true;
        return (TYPES[it.name] || []).some((t) =>
          (t.type + " " + t.name + " " + t.definition).toLowerCase().includes(q)
        );
      });
      if (!items.length) return "";
      return `
        <details class="hax-group" open>
          <summary>${esc(g.group)} <span class="count">${items.length}</span></summary>
          <ul>${items
            .map(
              (it) =>
                `<li><b>${esc(it.name)}</b>${it.definition ? " - " + esc(it.definition) : ""}${typeBox(it.name)}</li>`
            )
            .join("")}</ul>
        </details>`;
    }).join("");
    $("#hax").innerHTML = html || '<p class="muted">No entry matches.</p>';
  }

  /* ---------- datalists ---------- */

  function fillDatalist(id, values) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = [...new Set(values)].map((v) => `<option value="${esc(v)}">`).join("");
  }

  function standingLabels() {
    const out = [];
    for (const t of TIERS) {
      for (const b of t.brackets) {
        out.push(b.id);
        if (b.low) out.push(b.id + "-Low");
        if (b.high) out.push(b.id + "-High");
        if (b.plus) out.push(b.id + "+");
      }
    }
    return out;
  }

  function renderDatalists() {
    fillDatalist("standing-names", standingLabels());
    fillDatalist("speed-names", SPEEDS);
    fillDatalist("range-names", RANGES);
    fillDatalist("intelligence-names", INTELLIGENCES);
    const names = [];
    HAX.forEach((g) => g.items.forEach((it) => names.push(it.name)));
    fillDatalist("hax-names", names);
  }

  /* ---------- chip fields ---------- */

  function paintChips(field) {
    const ui = chipUI[field];
    if (!ui) return;
    ui.chips.innerHTML = draft[field]
      .map(
        (v, i) =>
          `<span class="chip">${esc(v)}<button type="button" data-i="${i}" aria-label="Remove ${esc(v)}">×</button></span>`
      )
      .join("");
  }

  function addChip(field, value) {
    const v = String(value || "").trim().replace(/,$/, "").trim();
    if (!v || !draft[field] || draft[field].includes(v)) return;
    draft[field].push(v);
    paintChips(field);
  }

  function initChipFields() {
    document.querySelectorAll(".chipfield").forEach((cf) => {
      const field = cf.dataset.field;
      draft[field] = [];
      chipUI[field] = { chips: cf.querySelector(".chips"), input: cf.querySelector(".chip-input") };
      chipUI[field].chips.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-i]");
        if (!btn) return;
        draft[field].splice(Number(btn.dataset.i), 1);
        paintChips(field);
      });
      chipUI[field].input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === ",") {
          e.preventDefault();
          addChip(field, e.target.value);
          e.target.value = "";
        }
      });
    });
  }

  function clearChipFields() {
    FIELDS.forEach((f) => {
      draft[f] = [];
      paintChips(f);
    });
  }

  /* ---------- profiles ---------- */

  function getProfiles() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PROFILE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function setProfiles(list) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(list));
    renderProfiles();
  }

  const chipList = (v) => {
    const arr = Array.isArray(v) ? v : String(v || "").split(",");
    return arr
      .map((s) => String(s).trim())
      .filter(Boolean)
      .map((s) => `<span class="chip">${esc(s)}</span>`)
      .join(" ");
  };

  function profileCard(p, shared) {
    const rows = [
      ["Standing", p.standing],
      ["Force", p.force],
      ["Speed", p.speed],
      ["Durability", p.durability],
      ["Range", p.range],
      ["Stamina", p.stamina],
      ["Intelligence", p.intelligence],
      ["Hax", p.hax],
      ["Resists", p.resist],
    ].filter(([, v]) => (Array.isArray(v) ? v.length : v));
    return `
      <article class="profile${shared ? " shared" : ""}">
        ${shared ? '<span class="tag">shared</span>' : `<button class="del" data-id="${esc(p.id)}" title="Delete">delete</button>`}
        <h3>${esc(p.name)}</h3>
        <dl>
          ${rows.map(([k, v]) => `<dt>${k}</dt><dd>${chipList(v)}</dd>`).join("")}
          ${p.weakness ? `<dt>Weakness</dt><dd>${esc(p.weakness)}</dd>` : ""}
          ${p.depth ? `<dt>Depth / Type</dt><dd>${esc(p.depth)}</dd>` : ""}
          ${p.notes ? `<dt>Notes</dt><dd>${esc(p.notes)}</dd>` : ""}
        </dl>
      </article>`;
  }

  function renderProfiles() {
    const list = getProfiles();
    const box = $("#profiles");
    box.innerHTML = list.length
      ? list.map((p) => profileCard(p, false)).join("")
      : '<p class="muted">No profile yet. Add one above.</p>';
    const sharedBox = $("#shared-profiles");
    if (sharedBox) {
      sharedBox.innerHTML = SHARED.length
        ? SHARED.map((p) => profileCard(p, true)).join("")
        : '<p class="muted">No shared profile yet.</p>';
    }
  }

  async function loadShared() {
    try {
      const r = await fetch("profiles/shared.json");
      if (!r.ok) return;
      const list = await r.json();
      SHARED = Array.isArray(list) ? list : [];
      renderProfiles();
    } catch {
      /* no shared profiles served */
    }
  }

  /* ---------- wiring ---------- */

  function wire() {
    $("#hax-search").addEventListener("input", (e) => renderHax(e.target.value));

    $("#profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        name: $("#p-name").value.trim(),
        weakness: $("#p-weakness").value.trim(),
        depth: $("#p-depth").value.trim(),
        notes: $("#p-notes").value.trim(),
      };
      FIELDS.forEach((f) => (data[f] = [...draft[f]]));
      if (!data.name) return;
      setProfiles([...getProfiles(), data]);
      e.target.reset();
      clearChipFields();
      $("#p-name").focus();
    });

    $("#profile-form").addEventListener("reset", () => {
      requestAnimationFrame(clearChipFields);
    });

    $("#profiles").addEventListener("click", (e) => {
      const btn = e.target.closest(".del");
      if (!btn) return;
      setProfiles(getProfiles().filter((p) => String(p.id) !== btn.dataset.id));
    });

    $("#export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(getProfiles(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ladder-profiles.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    $("#import").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const incoming = JSON.parse(String(reader.result));
          if (!Array.isArray(incoming)) throw new Error("not a list");
          const byId = new Map(getProfiles().map((p) => [String(p.id), p]));
          incoming.forEach((p) => {
            if (p && p.name) byId.set(String(p.id ?? p.name), p);
          });
          setProfiles([...byId.values()]);
        } catch {
          alert("That file is not a profile list.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    window.addEventListener("hashchange", route);
  }

  /* ---------- routing ---------- */

  function route() {
    const name = (location.hash || "#ladder").slice(1);
    const known = ["ladder", "terms", "hax", "profiles", "about"];
    const view = known.includes(name) ? name : "ladder";
    document.querySelectorAll(".view").forEach((el) => {
      el.hidden = el.id !== "view-" + view;
    });
    document.querySelectorAll("#nav a").forEach((a) => {
      a.classList.toggle("active", a.dataset.view === view);
    });
    window.scrollTo(0, 0);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
