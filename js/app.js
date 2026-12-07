/*
 * Nuestro descanso navideño — v2
 *
 * - Los lugares base vienen de data/lugares.json (se editan en GitHub).
 * - Encima de eso se guardan: cambios (editar, no disponible, borrar), lugares
 *   agregados desde el teléfono, fotos extra, likes de cada uno y el orden de favoritos.
 * - Si js/config.js tiene la configuración de Firebase, todo eso se comparte entre
 *   los dos en tiempo real. Si no, se guarda solo en este teléfono (modo local).
 */
import { FIREBASE } from "./config.js";

const KEY = "descanso-navidad-gh-v2";
const KEY_V1 = "descanso-navidad-gh-v1";
const KEY_QUIEN = "descanso-navidad-quien";
const KEY_CLAVE = "descanso-navidad-clave";
const FAV = { id: "fav", icono: "⭐", nombre: "Favoritos" };
const PERSONAS = { ella: { nombre: "Ella", foto: "img/avatar/ella.jpg" }, yo: { nombre: "Yo", foto: "img/avatar/yo.jpg" } };
const FECHAS = ["29→30", "30→31", "29→30 o 30→31", "Solo 29→30", "Solo 30→31"];

let DATA = { secciones: [], etiquetas: [], lugares: [] };
let S = { cambios: {}, propios: {}, fotos: {}, fav: { orden: [], likes: {} } };
let store = null, quien = null, salir = null;
let cur = "", tagF = "", pendiente = false, arrastrando = false;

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
function main() { return document.getElementById("main"); }
function aviso(e) { console.error(e); alert("No se pudo guardar 😿\n" + (e && e.message || e)); }

/* No redibujar mientras alguien escribe o arrastra; se redibuja al terminar */
function renderSoon() {
  if (arrastrando || document.querySelector("form.open, dialog[open]")) { pendiente = true; return; }
  render();
}
function alTerminar() { if (pendiente) { pendiente = false; render(); } }

/* ---------- nieve ---------- */
for (let i = 0; i < 22; i++) {
  const s = el("span", { className: "snow", textContent: "❄" });
  s.style.left = Math.random() * 100 + "vw"; s.style.fontSize = (10 + Math.random() * 14) + "px";
  s.style.animationDuration = (8 + Math.random() * 10) + "s"; s.style.animationDelay = (-Math.random() * 14) + "s";
  document.body.append(s);
}

/* ---------- almacenamiento: modo local ---------- */
function storeLocal() {
  try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(S, JSON.parse(r)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert("No pude guardar. Quizá la foto es muy pesada."); } renderSoon(); };
  return {
    setCambio: async (id, o) => { S.cambios[id] = { ...S.cambios[id], ...o }; save(); },
    guardarPropio: async p => { S.propios[p.id] = { ...S.propios[p.id], ...p }; save(); },
    borrarPropio: async id => { delete S.propios[id]; save(); },
    addFoto: async (lugar, data) => { S.fotos["f" + Date.now()] = { lugar, data, t: Date.now() }; save(); },
    setLike: async (id, q, v) => { (S.fav.likes[id] = S.fav.likes[id] || {})[q] = v; save(); },
    setOrden: async o => { S.fav.orden = o; save(); }
  };
}

/* ---------- almacenamiento: Firebase (compartido) ---------- */
async function storeFirebase() {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const { initializeApp } = await import(base + "firebase-app.js");
  const F = await import(base + "firebase-firestore.js");
  const db = F.getFirestore(initializeApp(FIREBASE));

  /* 1. Código secreto: se guarda solo su huella (hash), nunca la palabra */
  let clave = localStorage.getItem(KEY_CLAVE);
  while (true) {
    if (clave) {
      try { await F.getDoc(F.doc(db, "espacios", clave)); break; }
      catch (e) {
        localStorage.removeItem(KEY_CLAVE);
        if (e.code !== "permission-denied") { pantallaError("No pude conectar con Firebase 😿 (" + e.code + ")"); throw e; }
        clave = await pedirClave("Ese código no es 😿 Intenta de nuevo");
        continue;
      }
    }
    clave = await pedirClave();
  }
  localStorage.setItem(KEY_CLAVE, clave);

  /* 2. ¿Quién eres? (se recuerda en este teléfono) */
  quien = localStorage.getItem(KEY_QUIEN);
  if (!PERSONAS[quien]) { quien = await elegirQuien(); localStorage.setItem(KEY_QUIEN, quien); }
  salir = () => { localStorage.removeItem(KEY_CLAVE); localStorage.removeItem(KEY_QUIEN); location.reload(); };

  /* 3. Datos compartidos en tiempo real: espacios/<huella>/... */
  const ruta = (...p) => [db, "espacios", clave, ...p];
  const favDoc = F.doc(...ruta("compartido", "favoritos"));
  const coleccion = (nombre, destino) => F.onSnapshot(F.collection(...ruta(nombre)), s => {
    const o = {}; s.forEach(d => { o[d.id] = d.data(); }); S[destino] = o; renderSoon();
  }, e => console.error(e));
  coleccion("cambios", "cambios"); coleccion("propios", "propios"); coleccion("fotos", "fotos");
  F.onSnapshot(favDoc, d => {
    const x = d.exists() ? d.data() : {};
    S.fav = { orden: x.orden || [], likes: x.likes || {} }; renderSoon();
  }, e => console.error(e));

  return {
    setCambio: (id, o) => F.setDoc(F.doc(...ruta("cambios", id)), o, { merge: true }).catch(aviso),
    guardarPropio: p => F.setDoc(F.doc(...ruta("propios", p.id)), p, { merge: true }).catch(aviso),
    borrarPropio: id => F.deleteDoc(F.doc(...ruta("propios", id))).catch(aviso),
    addFoto: (lugar, data) => F.addDoc(F.collection(...ruta("fotos")), { lugar, data, t: Date.now() }).catch(aviso),
    setLike: (id, q, v) => F.setDoc(favDoc, { likes: { [id]: { [q]: v } } }, { merge: true }).catch(aviso),
    setOrden: o => F.setDoc(favDoc, { orden: o }, { merge: true }).catch(aviso)
  };
}

/* Huella del código: minúsculas, sin espacios extra, SHA-256 en hexadecimal */
async function huella(palabra) {
  const t = palabra.trim().toLowerCase().replace(/\s+/g, " ");
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("descanso-navideno:" + t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function pedirClave(error) {
  return new Promise(ok => {
    const inp = el("input", { type: "password", placeholder: "Nuestra palabra secreta", required: true, autocomplete: "current-password" });
    const f = el("form", { className: "open" }, [inp, el("button", { className: "btn", type: "submit", textContent: "Entrar 🎄" })]);
    f.style.cssText = "display:grid;gap:10px;width:100%;max-width:320px;border:0;padding:0;background:transparent";
    f.onsubmit = async e => { e.preventDefault(); ok(await huella(inp.value)); };
    pantalla(el("div", { className: "login" }, [
      el("p", { textContent: "Escribe nuestra palabra secreta 🤫" }),
      ...(error ? [el("p", { textContent: error, style: "color:var(--red);margin:0" })] : []),
      f
    ]));
    inp.focus();
  });
}
function pantallaError(t) { pantalla(el("p", { className: "cargando", textContent: t })); }

/* Pasa los favoritos y lugares que se guardaron con la v1 en este teléfono */
function migrarV1() {
  const marca = KEY_V1 + "-migrado-" + (FIREBASE ? "fb" : "local");
  try {
    if (localStorage.getItem(marca)) return;
    const r = localStorage.getItem(KEY_V1);
    localStorage.setItem(marca, "1");
    if (!r) return;
    const v = JSON.parse(r);
    Object.keys(v.favs || {}).forEach(id => store.setLike(id, quien, true));
    (v.ocultos || []).forEach(id => store.setCambio(id, { oculto: true }));
    Object.entries(v.etiquetas || {}).forEach(([id, t]) => store.setCambio(id, { etiqueta: t }));
    (v.propios || []).forEach(p => store.guardarPropio({ ...p, fotos: (p.fotos || []).slice(0, 3) }));
    Object.entries(v.fotosExtra || {}).forEach(([id, fs]) => fs.forEach(d => store.addFoto(id, d)));
  } catch (e) { console.warn("No se pudo migrar la v1", e); }
}

/* ---------- ¿quién eres? ---------- */
function elegirQuien() {
  return new Promise(ok => {
    const caja = el("div", { className: "quien" });
    Object.entries(PERSONAS).forEach(([k, p]) => {
      const b = el("button", { type: "button" }, [el("img", { src: p.foto, alt: p.nombre }), el("span", { textContent: p.nombre })]);
      b.onclick = () => ok(k); caja.append(b);
    });
    document.getElementById("nav").innerHTML = "";
    pantalla(el("div", { className: "login" }, [el("p", { textContent: "¿Quién eres? Así sabemos de quién es cada ⭐" }), caja]));
  });
}
function pantalla(nodo) { document.getElementById("nav").innerHTML = ""; const m = main(); m.innerHTML = ""; m.append(nodo); }
function pie() {
  const p = document.getElementById("pie"); p.innerHTML = "";
  if (!quien) return;
  p.append(document.createTextNode((FIREBASE ? "Compartido · " : "Solo en este teléfono · ") + "Entraste como " + PERSONAS[quien].nombre + " · "));
  const b = el("button", { textContent: "Cambiar" });
  b.onclick = () => { if (FIREBASE) salir(); else { localStorage.removeItem(KEY_QUIEN); location.reload(); } };
  p.append(b);
}

/* ---------- datos combinados ---------- */
function items() {
  const base = DATA.lugares.map(x => ({ ...x, propio: false }));
  const prop = Object.entries(S.propios).map(([id, x]) => ({ ...x, id, propio: true }));
  return base.concat(prop).map(x => {
    const y = { ...x, ...(S.cambios[x.id] || {}) };
    const extra = Object.values(S.fotos).filter(f => f.lugar === x.id).sort((a, b) => a.t - b.t).map(f => f.data);
    y.fotos = (x.fotos || []).concat(extra);
    y.likes = S.fav.likes[x.id] || {};
    y.fav = Object.keys(PERSONAS).some(k => y.likes[k]);
    y.mio = !!y.likes[quien];
    return y;
  }).filter(y => !y.oculto);
}

/* ---------- pantalla ---------- */
function renderNav() {
  const n = document.getElementById("nav"); n.innerHTML = "";
  secciones().forEach(s => {
    const b = el("button", { textContent: s.icono + " " + s.nombre, className: s.id === cur ? "on" : "" });
    b.onclick = () => { cur = s.id; history.replaceState(null, "", "#" + s.id); render(); window.scrollTo(0, 0); };
    n.append(b);
  });
}

function render() {
  if (!quien) return;
  renderNav();
  const m = main(); m.innerHTML = "";
  if (cur !== "fav") m.append(...formAgregar());
  if (cur === "airbnb") {
    const fb = el("div", { className: "chips" });
    ["", ...DATA.etiquetas].forEach(o => {
      const b = el("button", { className: "chip" + (o === tagF ? " on" : ""), textContent: o || "Todos", type: "button" });
      b.onclick = () => { tagF = o; render(); }; fb.append(b);
    });
    m.append(fb);
  }
  let list = items();
  if (cur === "fav") {
    const pos = id => { const k = S.fav.orden.indexOf(id); return k < 0 ? 1e9 : k; };
    list = list.filter(i => i.fav).map((x, k) => [x, k]).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(a => a[0]);
  } else {
    list = list.filter(i => i.seccion === cur && (cur !== "airbnb" || !tagF || i.etiqueta === tagF));
    list = list.filter(i => !i.noDisponible).concat(list.filter(i => i.noDisponible));
  }
  if (!list.length) {
    m.append(el("div", { className: "empty",
      textContent: cur === "fav" ? "Aún no hay favoritos. Toca ☆ en una opción." : "Todavía no hay opciones aquí. ¡Agrega la primera! 🎁" }));
    return;
  }
  if (cur === "fav" && list.length > 1) m.append(el("p", { className: "hint", textContent: "Arrastra ☰ para ordenarlos del que más nos gusta al que menos" }));
  const cont = el("div", { id: "lista" });
  list.forEach((i, k) => cont.append(card(i, k)));
  m.append(cont);
  if (cur === "fav" && window.Sortable && list.length > 1) {
    Sortable.create(cont, {
      handle: ".asa", animation: 160, forceFallback: true, fallbackTolerance: 3, ghostClass: "sortable-ghost", chosenClass: "sortable-chosen",
      onStart: () => { arrastrando = true; },
      onEnd: () => {
        arrastrando = false;
        const ids = [...cont.children].map(c => c.dataset.id);
        const resto = S.fav.orden.filter(id => !ids.includes(id));
        S.fav.orden = ids.concat(resto);
        store.setOrden(S.fav.orden);
        render();
      }
    });
  }
}

function formAgregar() {
  const f = el("form");
  const nm = el("input", { placeholder: "Nombre del lugar", required: true }),
    lk = el("input", { placeholder: "Link (Airbnb, sitio web…)" }),
    pr = el("input", { placeholder: "Precio (ej. $120/noche)" }),
    dt = el("input", { placeholder: "Fechas (ej. 29→30)" });
  dt.setAttribute("list", "fechas-sug");
  const nt = el("textarea", { placeholder: "Notas: vista, desayuno, qué nos gusta…", rows: 3 }),
    ph = el("input", { type: "file", accept: "image/*" });
  const tg = el("select"); DATA.etiquetas.forEach(o => tg.append(el("option", { textContent: o })));
  const go = el("button", { className: "btn", textContent: "Guardar opción", type: "submit" });
  f.append(nm, lk, pr, dt, ...(cur === "airbnb" ? [el("label", { textContent: "Etiqueta" }), tg] : []), nt,
    el("label", { textContent: "Foto (opcional)" }), ph, go);
  f.onsubmit = e => {
    e.preventDefault();
    const add = p => {
      f.classList.remove("open");
      store.guardarPropio({ id: "u" + Date.now(), seccion: cur, etiqueta: cur === "airbnb" ? tg.value : "",
        nombre: nm.value.trim(), link: safeUrl(lk.value.trim()), precio: pr.value.trim(), fechas: dt.value.trim(),
        notas: nt.value.trim(), fotos: p ? [p] : [], creadoPor: quien });
      alTerminar(); render();
    };
    ph.files[0] ? shrink(ph.files[0], add) : add("");
  };
  const ab = el("button", { className: "add", textContent: "＋ Agregar opción" });
  ab.onclick = () => { f.classList.toggle("open"); if (!f.classList.contains("open")) alTerminar(); };
  return [ab, f];
}

/* Fila compacta para la pestaña Favoritos (fácil de arrastrar en el teléfono) */
function filaFav(i, k) {
  const foto = (i.fotos || [])[0];
  const quienes = Object.keys(PERSONAS).filter(q => i.likes[q]);
  const datos = [i.noDisponible && "🚫 No disponible", i.fechas && "📅 " + i.fechas, i.precio && "💰 " + i.precio].filter(Boolean).join(" · ");
  const sec = DATA.secciones.find(s => s.id === i.seccion) || {};
  const u = safeUrl(i.link);
  const estrella = el("button", { className: "ic", type: "button", textContent: i.mio ? "⭐" : "☆", title: i.mio ? "Quitar de mis favoritos" : "Agregar a mis favoritos" });
  estrella.onclick = () => store.setLike(i.id, quien, !i.mio);
  const c = el("div", { className: "fila" + (i.noDisponible ? " off" : "") }, [
    el("span", { className: "num", textContent: k + 1 }),
    foto ? el("img", { className: "mini", src: foto, alt: "", loading: "lazy" }) : el("div", { className: "mini", textContent: sec.icono || "🏠" }),
    el("div", { className: "info" }, [
      el("strong", { textContent: (k === 0 ? "🏆 " : "") + i.nombre }),
      el("small", { textContent: (sec.icono ? sec.icono + " " + sec.nombre : "") + (datos ? " · " + datos : "") }),
      el("div", { className: "likes" }, [
        ...quienes.map(q => el("img", { src: PERSONAS[q].foto, alt: PERSONAS[q].nombre, title: PERSONAS[q].nombre })),
        ...(u ? [el("a", { href: u, target: "_blank", rel: "noopener noreferrer", textContent: "Ver sitio ↗" })] : [])])
    ]),
    estrella,
    el("span", { className: "asa", textContent: "☰", title: "Arrastrar para ordenar" })
  ]);
  c.dataset.id = i.id;
  return c;
}

function card(i, k) {
  if (cur === "fav") return filaFav(i, k);
  const ph = el("div", { className: "ph" });
  const pk = i.fotos || [];
  const pick = el("input", { type: "file", accept: "image/*", hidden: true });
  pick.onchange = () => pick.files[0] && shrink(pick.files[0], d => store.addFoto(i.id, d));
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
  [i.noDisponible && "🚫 No disponible", i.etiqueta && "🏷️ " + i.etiqueta, i.fechas && "📅 " + i.fechas, i.precio && "💰 " + i.precio,
  ]
    .filter(Boolean).forEach(t => chips.append(el("span", { className: "chip", textContent: t })));

  const quienes = Object.keys(PERSONAS).filter(q => i.likes[q]);
  const likes = quienes.length ? el("div", { className: "likes" }, [
    document.createTextNode("Le gusta a "),
    ...quienes.map(q => el("img", { src: PERSONAS[q].foto, alt: PERSONAS[q].nombre, title: PERSONAS[q].nombre }))
  ]) : "";

  const row = el("div", { className: "row" });
  const u = safeUrl(i.link);
  if (u) row.append(el("a", { className: "btn", href: u, target: "_blank", rel: "noopener noreferrer", textContent: "Ver sitio" }));
  const bt = (txt, title, fn) => { const b = el("button", { className: "ic", textContent: txt, title, type: "button" }); b.setAttribute("aria-label", title); b.onclick = fn; return b; };
  if (i.seccion === "airbnb") row.append(bt("🏷️", "Cambiar etiqueta", () => {
    const t = DATA.etiquetas, nt = t[(t.indexOf(i.etiqueta) + 1) % t.length];
    i.propio ? store.guardarPropio({ id: i.id, etiqueta: nt }) : store.setCambio(i.id, { etiqueta: nt });
  }));
  row.append(
    bt("✏️", "Editar", () => editar(i)),
    bt(i.noDisponible ? "✅" : "🚫", i.noDisponible ? "Marcar como disponible" : "Marcar como no disponible", () => {
      const o = { noDisponible: !i.noDisponible };
      i.propio ? store.guardarPropio({ id: i.id, ...o }) : store.setCambio(i.id, o);
    }),
    bt(i.mio ? "⭐" : "☆", i.mio ? "Quitar de mis favoritos" : "Agregar a mis favoritos", () => store.setLike(i.id, quien, !i.mio)),
    bt("🗑️", "Eliminar", () => {
      if (!confirm("¿Eliminar \"" + i.nombre + "\" para los dos?")) return;
      i.propio ? store.borrarPropio(i.id) : store.setCambio(i.id, { oculto: true });
    })
  );

  const partes = [];
  partes.push(ph, el("div", { className: "body" }, [el("h3", { textContent: i.nombre }), chips, likes,
    i.notas ? el("p", { className: "note", textContent: i.notas }) : "", row]));
  const c = el("div", { className: "card" + (i.noDisponible ? " off" : "") }, partes);
  c.dataset.id = i.id;
  return c;
}

/* ---------- editar ---------- */
function editar(i) {
  const d = el("dialog", { className: "dlg" });
  const f = el("form");
  const campo = (label, valor, extra) => { const x = el("input", { value: valor || "", ...(extra || {}) }); f.append(el("label", { textContent: label }), x); return x; };
  f.append(el("h2", { textContent: "✏️ Editar" }));
  const nm = campo("Nombre", i.nombre, { required: true });
  const pr = campo("Precio", i.precio, { placeholder: "$120 / noche" });
  const dt = campo("Fechas", i.fechas, { placeholder: "29→30" }); dt.setAttribute("list", "fechas-sug");
  f.append(el("label", { textContent: "Notas" }));
  const nt = el("textarea", { rows: 6, value: i.notas || "" }); f.append(nt);
  const lk = campo("Link", i.link, { type: "url", placeholder: "https://…" });
  f.append(el("label", { textContent: "Sección" }));
  const sc = el("select"); DATA.secciones.forEach(s => sc.append(el("option", { value: s.id, textContent: s.icono + " " + s.nombre, selected: s.id === i.seccion }))); f.append(sc);
  f.append(el("label", { textContent: "Etiqueta (solo Airbnb)" }));
  const tg = el("select"); ["", ...DATA.etiquetas].forEach(o => tg.append(el("option", { value: o, textContent: o || "—", selected: o === (i.etiqueta || "") }))); f.append(tg);
  const cancelar = el("button", { className: "btn sec", type: "button", textContent: "Cancelar", onclick: () => d.close() });
  f.append(el("div", { className: "acciones" }, [cancelar, el("button", { className: "btn", type: "submit", textContent: "Guardar" })]));
  f.onsubmit = e => {
    e.preventDefault();
    const nuevo = { nombre: nm.value.trim(), precio: pr.value.trim(), fechas: dt.value.trim(), notas: nt.value.trim(),
      link: safeUrl(lk.value.trim()), seccion: sc.value, etiqueta: tg.value };
    const o = {};
    Object.keys(nuevo).forEach(k => { if ((i[k] || "") !== nuevo[k]) o[k] = nuevo[k]; });
    if (Object.keys(o).length) i.propio ? store.guardarPropio({ id: i.id, ...o }) : store.setCambio(i.id, o);
    d.close();
  };
  d.append(f);
  d.addEventListener("close", () => { d.remove(); alTerminar(); });
  document.body.append(d);
  d.showModal();
}

/* ---------- arranque ---------- */
async function iniciar() {
  const dl = el("datalist", { id: "fechas-sug" }); FECHAS.forEach(v => dl.append(el("option", { value: v }))); document.body.append(dl);
  try {
    const r = await fetch("data/lugares.json", { cache: "no-cache" });
    DATA = await r.json();
  } catch (e) {
    main().innerHTML = '<p class="cargando">No pude cargar data/lugares.json 😿</p>';
    return;
  }
  if (DATA.titulo) { document.getElementById("titulo").textContent = "🎄 " + DATA.titulo + " 🎄"; document.title = DATA.titulo; }
  if (DATA.subtitulo) document.getElementById("subtitulo").textContent = DATA.subtitulo;
  const h = location.hash.slice(1);
  cur = secciones().some(s => s.id === h) ? h : DATA.secciones[0].id;

  if (FIREBASE) {
    try { store = await storeFirebase(); }
    catch (e) { console.error(e); if (!main().textContent.includes("😿")) pantallaError("No pude conectar con Firebase 😿 Revisa js/config.js"); return; }
    pie(); migrarV1(); render();
    return;
  }
  store = storeLocal();
  quien = localStorage.getItem(KEY_QUIEN);
  if (!PERSONAS[quien]) { quien = await elegirQuien(); localStorage.setItem(KEY_QUIEN, quien); }
  pie();
  migrarV1();
  render();
}
iniciar();
