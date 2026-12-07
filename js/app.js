/*
 * Nuestro descanso navideño — v1
 *
 * Los lugares vienen de data/lugares.json (se editan en GitHub y se ven en la URL).
 * Lo que se hace en el teléfono (favoritos, lugares agregados con el formulario,
 * fotos extra, borrar) se guarda SOLO en ese navegador (localStorage), igual que en
 * el artefacto original. Compartir favoritos entre los dos llegará en la v2.
 */
const KEY = "descanso-navidad-gh-v1";
const FAV = { id: "fav", icono: "⭐", nombre: "Favoritos" };

let DATA = { secciones: [], etiquetas: [], lugares: [] };
let L = { favs: {}, ocultos: [], propios: [], fotosExtra: {}, etiquetas: {} };
let cur = "", tagF = "";

/* ---------- estado local ---------- */
function cargarLocal() {
  try { const r = localStorage.getItem(KEY); if (r) L = Object.assign(L, JSON.parse(r)); } catch (e) {}
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(L)); }
  catch (e) { alert("No pude guardar. Quizá la foto es muy pesada."); }
}

/* Une los lugares del JSON con lo guardado en este teléfono */
function items() {
  const base = DATA.lugares.filter(x => !L.ocultos.includes(x.id));
  return base.concat(L.propios).map(x => ({
    ...x,
    etiqueta: L.etiquetas[x.id] ?? x.etiqueta ?? "",
    fotos: (x.fotos || []).concat(L.fotosExtra[x.id] || []),
    fav: !!L.favs[x.id],
    propio: L.propios.some(p => p.id === x.id)
  }));
}

/* ---------- utilidades ---------- */
function el(t, p, k) { const e = document.createElement(t); Object.assign(e, p || {}); (k || []).forEach(x => e.append(x)); return e; }
function safeUrl(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } }
function shrink(file, cb) {
  const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => {
    const m = 640, k = Math.min(1, m / Math.max(im.width, im.height));
    const c = el("canvas"); c.width = im.width * k; c.height = im.height * k;
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", .7));
  }; im.src = r.result; };
  r.readAsDataURL(file);
}
function secciones() { return DATA.secciones.concat([FAV]); }

/* ---------- nieve ---------- */
for (let i = 0; i < 22; i++) {
  const s = el("span", { className: "snow", textContent: "❄" });
  s.style.left = Math.random() * 100 + "vw"; s.style.fontSize = (10 + Math.random() * 14) + "px";
  s.style.animationDuration = (8 + Math.random() * 10) + "s"; s.style.animationDelay = (-Math.random() * 14) + "s";
  document.body.append(s);
}

/* ---------- pantalla ---------- */
function renderNav() {
  const n = document.getElementById("nav"); n.innerHTML = "";
  secciones().forEach(s => {
    const b = el("button", { textContent: s.icono + " " + s.nombre, className: s.id === cur ? "on" : "" });
    b.onclick = () => { cur = s.id; location.hash = s.id; render(); window.scrollTo(0, 0); };
    n.append(b);
  });
}

function render() {
  renderNav();
  const m = document.getElementById("main"); m.innerHTML = "";
  if (cur !== "fav") {
    const f = el("form");
    const nm = el("input", { placeholder: "Nombre del lugar", required: true }),
      lk = el("input", { placeholder: "Link (Airbnb, sitio web…)" }),
      pr = el("input", { placeholder: "Precio (ej. $120/noche)" }), dt = el("select");
    ["28 o 29", "Solo 28", "Solo 29"].forEach(o => dt.append(el("option", { textContent: o })));
    const nt = el("textarea", { placeholder: "Notas: vista, desayuno, qué nos gusta…", rows: 3 }),
      ph = el("input", { type: "file", accept: "image/*" });
    const go = el("button", { className: "btn", textContent: "Guardar opción", type: "submit" });
    const tg = el("select"); DATA.etiquetas.forEach(o => tg.append(el("option", { textContent: o })));
    f.append(nm, lk, pr, dt, ...(cur === "airbnb" ? [el("label", { textContent: "Etiqueta" }), tg] : []), nt,
      el("label", { textContent: "Foto (opcional)" }), ph, go);
    f.onsubmit = e => {
      e.preventDefault();
      const add = p => {
        L.propios.push({ id: "u" + Date.now(), seccion: cur, etiqueta: cur === "airbnb" ? tg.value : "",
          nombre: nm.value.trim(), link: safeUrl(lk.value.trim()), precio: pr.value.trim(), fechas: dt.value,
          notas: nt.value.trim(), fotos: p ? [p] : [] });
        save(); render();
      };
      ph.files[0] ? shrink(ph.files[0], add) : add("");
    };
    const ab = el("button", { className: "add", textContent: "＋ Agregar opción" });
    ab.onclick = () => f.classList.toggle("open");
    m.append(ab, f);
  }
  if (cur === "airbnb") {
    const fb = el("div", { className: "chips" });
    ["", ...DATA.etiquetas].forEach(o => {
      const b = el("button", { className: "chip" + (o === tagF ? " on" : ""), textContent: o || "Todos", type: "button" });
      b.onclick = () => { tagF = o; render(); }; fb.append(b);
    });
    m.append(fb);
  }
  const list = items().filter(i => (cur === "fav" ? i.fav : i.seccion === cur) && (cur !== "airbnb" || !tagF || i.etiqueta === tagF));
  if (!list.length) m.append(el("div", { className: "empty",
    textContent: cur === "fav" ? "Aún no hay favoritos. Toca ☆ en una opción." : "Todavía no hay opciones aquí. ¡Agrega la primera! 🎁" }));
  list.forEach(i => m.append(card(i)));
}

function card(i) {
  const ph = el("div", { className: "ph" });
  const pk = i.fotos || [];
  const pick = el("input", { type: "file", accept: "image/*", hidden: true });
  pick.onchange = () => pick.files[0] && shrink(pick.files[0], d => {
    if (i.propio) L.propios.find(p => p.id === i.id).fotos.push(d);
    else (L.fotosExtra[i.id] = L.fotosExtra[i.id] || []).push(d);
    save(); render();
  });
  if (pk.length) {
    if (pk.length > 1) ph.classList.add("g");
    const g = el("div", { className: "gal" });
    pk.forEach(q => g.append(el("img", { src: q, alt: i.nombre, loading: "lazy" })));
    ph.append(g);
    const n = el("span", { className: "cnt", textContent: "1/" + pk.length });
    g.onscroll = () => { n.textContent = (Math.round(g.scrollLeft / g.clientWidth) + 1) + "/" + pk.length; };
    ph.append(n);
    const c = el("span", { className: "ch", textContent: "＋ Foto" }); c.onclick = () => pick.click(); ph.append(c);
  } else {
    const l = el("label", { textContent: "📷 Agregar foto" }); l.onclick = () => pick.click(); ph.append(l);
  }
  ph.append(pick);

  const chips = el("div", { className: "chips" });
  [i.etiqueta && "🏷️ " + i.etiqueta, i.fechas && "📅 " + i.fechas, i.precio && "💰 " + i.precio,
   cur === "fav" && (DATA.secciones.find(s => s.id === i.seccion) || {}).nombre]
    .filter(Boolean).forEach(t => chips.append(el("span", { className: "chip", textContent: t })));

  const row = el("div", { className: "row" });
  const u = safeUrl(i.link);
  if (u) row.append(el("a", { className: "btn", href: u, target: "_blank", rel: "noopener noreferrer", textContent: "Ver sitio" }));
  if (i.seccion === "airbnb") {
    const tb = el("button", { className: "ic", textContent: "🏷️", title: "Cambiar etiqueta" });
    tb.onclick = () => {
      const t = DATA.etiquetas, nt = t[(t.indexOf(i.etiqueta) + 1) % t.length];
      if (i.propio) L.propios.find(p => p.id === i.id).etiqueta = nt; else L.etiquetas[i.id] = nt;
      save(); render();
    };
    row.append(tb);
  }
  const fv = el("button", { className: "ic", textContent: i.fav ? "⭐" : "☆", title: "Favorito" });
  fv.onclick = () => { if (i.fav) delete L.favs[i.id]; else L.favs[i.id] = true; save(); render(); };
  const dl = el("button", { className: "ic", textContent: "🗑️", title: "Eliminar" });
  dl.onclick = () => {
    if (!confirm("¿Eliminar esta opción?")) return;
    if (i.propio) L.propios = L.propios.filter(p => p.id !== i.id); else L.ocultos.push(i.id);
    delete L.favs[i.id]; save(); render();
  };
  row.append(fv, dl);
  return el("div", { className: "card" }, [ph, el("div", { className: "body" },
    [el("h3", { textContent: i.nombre }), chips, i.notas ? el("p", { className: "note", textContent: i.notas }) : "", row])]);
}

/* ---------- arranque ---------- */
async function iniciar() {
  cargarLocal();
  try {
    const r = await fetch("data/lugares.json", { cache: "no-cache" });
    DATA = await r.json();
  } catch (e) {
    document.getElementById("main").innerHTML = '<p class="cargando">No pude cargar data/lugares.json 😿</p>';
    return;
  }
  if (DATA.titulo) { document.getElementById("titulo").textContent = "🎄 " + DATA.titulo + " 🎄"; document.title = DATA.titulo; }
  if (DATA.subtitulo) document.getElementById("subtitulo").textContent = DATA.subtitulo;
  const h = location.hash.slice(1);
  cur = secciones().some(s => s.id === h) ? h : DATA.secciones[0].id;
  render();
}
iniciar();
