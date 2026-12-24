/* The Ladder - static app. No dependencies. */
(() => {
  "use strict";

  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  const standingText = (v) =>
    esc(Array.isArray(v) && v.length ? v.join(" · ") : (v || "unplaced"));

  let TIERS = [];
  let FRAMEWORK = null;
  let HAX = [];
  let PSW = [];
  let VSBW = [];
  let VSBW_COMPARISON = [];
  let VSBW_COMPARISON_NOTE = "";
  let TYPES = {};
  let TERMS = [];
  let ENTITIES = [];

  const PROFILE_KEY = "ladder.profiles.v1";
  const FIELDS = ["standing", "force", "speed", "durability", "range", "stamina", "intelligence", "hax", "resist"];
  const SPEEDS = ["Below Human", "Human", "Peak Human", "Superhuman", "Supersonic", "Hypersonic", "Relativistic", "FTL", "Immeasurable", "Infinite", "Transfinite"];
  const RANGES = ["Personal", "Local", "Planetary", "Stellar", "Galactic", "Universal", "Multiversal", "Frame", "Totality", "Unreachable"];
  const INTELLIGENCES = ["Low", "Average", "Above Average", "Gifted", "Genius", "Supergenius", "Nigh-Omniscent", "Omniscient"];

  const draft = {};
  const chipUI = {};
  let profileSearch = "";
  let profileKindFilter = "all";

  /* ---------- data ---------- */

  async function boot() {
    try {
      const [tiers, hax, psw, vsbw, types, terms, entities] = await Promise.all([
        fetch("data/tiers.json").then((r) => r.json()),
        fetch("data/hax.json").then((r) => r.json()),
        fetch("data/psw.json").then((r) => r.json()),
        fetch("data/vsbw.json").then((r) => r.json()),
        fetch("data/hax-types.json").then((r) => r.json()),
        fetch("data/terms.json").then((r) => r.json()),
        fetch("data/entities.json").then((r) => r.json()).catch(() => ({ groups: [] })),
      ]);
      TIERS = tiers.tiers;
      FRAMEWORK = tiers.framework || null;
      HAX = hax.groups;
      PSW = psw.tiers;
      VSBW = vsbw.groups;
      VSBW_COMPARISON = vsbw.comparison || [];
      VSBW_COMPARISON_NOTE = vsbw.comparison_note || "";
      TYPES = types.types || {};
      TERMS = terms.groups || [];
      ENTITIES = (entities.groups || []).flatMap((g) => g.items);
    } catch (err) {
      $("main").innerHTML =
        '<p class="err">The data could not be loaded. Open the site over HTTP: run <code>python3 -m http.server 8000 --bind 127.0.0.1</code> in the <code>site</code> folder and open <code>http://127.0.0.1:8000</code>.</p>';
      return;
    }
    renderLadder();
    renderFramework();
    renderRefs();
    renderTerms();
    renderHax("");
    renderDatalists();
    renderEntities();
    initChipFields();
    renderProfiles();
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

  function renderFramework() {
    const box = $("#framework");
    if (!FRAMEWORK || !box) return;
    box.innerHTML = `
      <details class="ref">
        <summary>${esc(FRAMEWORK.title)}</summary>
        <p class="muted">${esc(FRAMEWORK.note)}</p>
        <table>
          <thead><tr><th>Tier</th><th>What it holds in the OPS</th><th>Structures at this level</th></tr></thead>
          <tbody>
            ${FRAMEWORK.tiers.map(
              (r) => `<tr><td>${esc(r.tier)} · ${esc(r.name)}</td><td>${esc(r.holds)}</td><td>${esc(r.structures)}</td></tr>`
            ).join("")}
          </tbody>
        </table>
        <h3>Are the tiers enough?</h3>
        <ul>${FRAMEWORK.limits.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </details>`;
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
      </table>
      <h3>Approximate reading against the VS Battles Wiki tiers</h3>
      <p class="muted">${esc(VSBW_COMPARISON_NOTE)}</p>
      <table>
        <thead><tr><th>The Ladder</th><th>VSBW range</th><th>What lines up</th></tr></thead>
        <tbody>
          ${VSBW_COMPARISON.map(
            (r) => `<tr><td>${esc(r.ladder)}</td><td>${esc(r.vsbw)}</td><td>${esc(r.note)}</td></tr>`
          ).join("")}
        </tbody>
      </table>`;
  }

  /* ---------- terms ---------- */

  function renderTerms() {
    $("#terms").innerHTML = TERMS.map(
      (g) => `
      <details class="hax-group" open>
        <summary>${esc(g.group)} <span class="count">${g.items.length}</span></summary>
        ${g.intro ? `<p class="muted group-intro">${esc(g.intro)}</p>` : ""}
        <dl class="termlist">
          ${g.items.map((it) => `
            <dt>${esc(it.term)}</dt>
            <dd>
              <p class="def">${esc(it.definition)}</p>
              ${it.philosophy ? `<p class="detail"><b>Philosophy.</b> ${esc(it.philosophy)}</p>` : ""}
              ${it.not ? `<p class="detail"><b>Not.</b> ${esc(it.not)}</p>` : ""}
              ${it.source ? `<p class="muted source"><b>Source.</b> ${esc(it.source)}</p>` : ""}
            </dd>`).join("")}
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

  /* ---------- entities (cards + home) ---------- */

  function renderEntities() {
    const cards = document.getElementById("profile-cards");
    if (!cards) return;

    const q = profileSearch.trim().toLowerCase();
    const list = ENTITIES.filter((e) => {
      const match = !q || (e.name + " " + (e.standing || "") + " " + (e.force || "")).toLowerCase().includes(q);
      if (!match) return false;
      if (profileKindFilter === "all") return true;
      return e.kind === profileKindFilter;
    });

    cards.innerHTML = list.length
      ? list.map((e) => entityCardHTML(e)).join("")
      : '<p class="muted">No profile matches your search.</p>';
    cards.querySelectorAll(".entity-image").forEach((img) => {
      img.addEventListener("load", () => img.classList.add("ready"));
      img.addEventListener("error", () => img.classList.remove("ready"));
      if (img.complete && img.naturalWidth) img.classList.add("ready");
    });
  }

  function entityCardHTML(e) {
    const kind = e.kind === "cosmology" ? "cosmology" : "character";
    const image = e.image || "assets/img/placeholder.svg";
    const alt = esc(e.name) + " profile image";
    return `
      <article class="entity-card" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="Open ${esc(e.name)}">
        <div class="entity-image-wrap">
          <img class="entity-image" src="${esc(image)}" alt="${alt}">
          <span class="entity-image-fallback">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="7"/><path d="M5 21v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/></svg>
            <span>${kind}</span>
          </span>
        </div>
        <div class="entity-footer">
          <h3>${esc(e.name)}</h3>
          <div class="standing">${standingText(e.standing)}</div>
          <div class="kind">${esc(kind === "cosmology" ? "Cosmology" : "Character")}</div>
        </div>
      </article>`;
  }

  function initChipFields() {
    document.querySelectorAll(".chipfield").forEach((cf) => {
      const field = cf.dataset.field;
      draft[field] = [];
      chipUI[field] = { chips: cf.querySelector(".chips"), input: cf.querySelector(".chip-input") };
      chipUI[field].chips.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-i]");
        if (!btn) return;
        draft[field].splice(Number(btn.dataset.i), 1);
        paintChips(field);
      });
      chipUI[field].input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === ",") {
          ev.preventDefault();
          addChip(field, ev.target.value);
          ev.target.value = "";
        }
      });
    });
  }

  function addChip(field, value) {
    const v = String(value || "").trim().replace(/,$/, "").trim();
    if (!v || !draft[field] || draft[field].includes(v)) return;
    draft[field].push(v);
    paintChips(field);
  }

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

  function clearChipFields() {
    FIELDS.forEach((f) => {
      draft[f] = [];
      paintChips(f);
    });
  }

  /* ---------- profiles (local) ---------- */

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

  function chipList(v) {
    const arr = Array.isArray(v) ? v : String(v || "").split(",");
    return arr
      .map((s) => String(s).trim())
      .filter(Boolean)
      .map((s) => `<span class="chip">${esc(s)}</span>`)
      .join(" ");
  }

  function renderProfiles() {
    const box = $("#profiles");
    if (!box) return;
    const list = getProfiles();
    box.innerHTML = list.length
      ? list.map((p) => profileCardHTML(p, false)).join("")
      : '<p class="muted">No profile yet. Add one above.</p>';
  }

  function profileCardHTML(p, shared) {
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
        <div class="standing">${standingText(p.standing)}</div>
        <dl>
          ${rows.map(([k, v]) => `<dt>${k}</dt><dd>${chipList(v)}</dd>`).join("")}
          ${p.weakness ? `<dt>Weakness</dt><dd>${esc(p.weakness)}</dd>` : ""}
          ${p.depth ? `<dt>Depth / Type</dt><dd>${esc(p.depth)}</dd>` : ""}
          ${p.notes ? `<dt>Notes</dt><dd>${esc(p.notes)}</dd>` : ""}
        </dl>
      </article>`;
  }

  /* ---------- modal ---------- */

  function openProfile(e) {
    const id = e.currentTarget ? e.currentTarget.dataset.id : e;
    const entity = ENTITIES.find((x) => x.id === id);
    if (!entity) {
      const p = getProfiles().find((x) => x.id === id);
      if (!p) return;
      fillModalProfile(p);
      return;
    }
    fillModalEntity(entity);
  }

  function fillModal(data, kindLabel) {
    $("#modal-name").textContent = data.name;
    $("#modal-kind").textContent = kindLabel || "";
    $("#modal-badge").textContent = kindLabel || "";
    const standing = data.standing;
    $("#modal-standing").innerHTML = standing
      ? chipList(standing)
      : "";
    const img = $("#modal-image");
    img.src = data.image || "assets/img/placeholder.svg";
    img.classList.remove("ready");
    img.onload = () => img.classList.add("ready");
    img.onerror = () => img.classList.remove("ready");

    const rows = [
      ["Force", data.force],
      ["Speed", data.speed],
      ["Durability", data.durability],
      ["Range", data.range],
      ["Stamina", data.stamina],
      ["Intelligence", data.intelligence],
      ["Hax", data.hax],
      ["Resists", data.resist],
      ["Weakness", data.weakness],
      ["Depth / Type", data.depth],
      ["Notes", data.notes],
    ].filter(([, v]) => (Array.isArray(v) ? v.length : v));

    $("#modal-dl").innerHTML = rows
      .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${chipList(v)}</dd>`)
      .join("");

    const modal = $("#profile-modal");
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function fillModalEntity(e) {
    fillModal(e, e.kind === "cosmology" ? "Cosmology" : "Character");
  }

  function fillModalProfile(p) {
    fillModal(p, p.kind === "cosmology" ? "Cosmology" : "Character");
  }

  function closeModal() {
    const modal = $("#profile-modal");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    $("#modal-image").src = "";
  }

  /* ---------- profile form ---------- */

  function renderDatalists() {
    fillDatalist("standing-names", standingLabels());
    fillDatalist("speed-names", SPEEDS);
    fillDatalist("range-names", RANGES);
    fillDatalist("intelligence-names", INTELLIGENCES);
    const names = [];
    HAX.forEach((g) => g.items.forEach((it) => names.push(it.name)));
    fillDatalist("hax-names", names);
  }

  /* ---------- wiring ---------- */

  function wire() {
    $("#hax-search").addEventListener("input", (e) => renderHax(e.target.value));

    $("#profile-search").addEventListener("input", (e) => {
      profileSearch = e.target.value;
      renderEntities();
    });
    $("#profile-clear").addEventListener("click", () => {
      $("#profile-search").value = "";
      profileSearch = "";
      renderEntities();
    });

    $("#profile-filter").addEventListener("change", (e) => {
      profileKindFilter = e.target.value;
      renderEntities();
    });

    document.getElementById("profile-cards").addEventListener("click", (ev) => {
      const card = ev.target.closest(".entity-card");
      if (card) openProfile(card.dataset.id);
    });
    document.getElementById("profile-cards").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        const card = ev.target.closest(".entity-card");
        if (card) openProfile(card.dataset.id);
      }
    });

    $("#profile-modal .modal-close").addEventListener("click", closeModal);
    $("#profile-modal").addEventListener("click", (ev) => {
      if (ev.target === $("#profile-modal")) closeModal();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !$("#profile-modal").hidden) closeModal();
    });

    $("#profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        name: $("#p-name").value.trim(),
        kind: $("#p-kind").value,
        image: $("#p-image").value.trim(),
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

    const localBox = $("#profiles");
    if (localBox) {
      localBox.addEventListener("click", (e) => {
        const btn = e.target.closest(".del");
        if (!btn) return;
        setProfiles(getProfiles().filter((p) => String(p.id) !== btn.dataset.id));
      });
    }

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
    const name = (location.hash || "#home").slice(1);
    const known = ["home", "ladder", "terms", "hax", "profiles", "about"];
    const view = known.includes(name) ? name : "home";
    document.querySelectorAll(".view").forEach((el) => {
      el.hidden = el.id !== "view-" + view;
    });
    document.querySelectorAll("#nav a").forEach((a) => {
      a.classList.toggle("active", a.dataset.view === view);
    });
    if (view === "profiles") renderEntities();
    window.scrollTo(0, 0);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
