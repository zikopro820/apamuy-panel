/* ===== Panel del ADMIN · 🔥 Promociones (combos exclusivos y ofertas del día) y 🎁 Sorteos =====
   Promociones: los negocios las publican solos; aquí el admin las ve todas y puede quitar las que no correspondan.
   Sorteos: uno por ciudad. 1 boleto por cada pedido, taxi, envío o mudanza ENTREGADO (lo da el servidor, nadie puede ponérselo solo).
   Al sortear: se elige al azar (crypto) entre los boletos, una sola vez por persona, y se publican los ganadores. */

/* ================= 🔥 PROMOCIONES ================= */
let PR_F = "", PR_T = "todas";
VIEWS.promosAdm = async () => {
  const l = await DB.list("promos"), provs = [...new Set(l.map(p => p.prov))].sort(), hoy = diaSemanaLima();
  const f = l.filter(p => (!PR_F || p.prov === PR_F) && (PR_T === "todas" ? !p.oculto : PR_T === "ex" ? p.exclusivo && !p.oculto : PR_T === "of" ? p.oferta && !p.oculto : PR_T === "hoy" ? ofertaHoy(p) && !p.oculto : p.oculto))
    .sort((a, b) => String(a.negocio).localeCompare(b.negocio));
  const n = t => l.filter(p => t === "q" ? p.oculto : !p.oculto && (t === "todas" || (t === "ex" && p.exclusivo) || (t === "of" && p.oferta) || (t === "hoy" && ofertaHoy(p)))).length;
  $("#view").innerHTML = topBar("Promociones", "Combos exclusivos («Solo en Apamuy») y ofertas del día que publican los negocios. Salen en el Inicio de la app de su ciudad. Si alguna no es real o no corresponde, quítala.") + `
    <div class="card"><div class="fil">${[["todas", "Todas"], ["ex", "🔥 Solo en Apamuy"], ["of", "⚡ Ofertas del día"], ["hoy", `⚡ Hoy (${DIAS_S[hoy]})`], ["q", "Quitadas"]].map(([k, t]) => `<button class="chip ${PR_T === k ? "on" : ""}" data-prt="${k}">${t} (${n(k)})</button>`).join("")}
      <select class="q" id="prF"><option value="">Todas las ciudades</option>${provs.map(p => `<option value="${esc(p)}" ${PR_F === p ? "selected" : ""}>${esc(p.split("|")[1] || p)}</option>`).join("")}</select></div>
    <div class="tbl-w"><table class="tbl"><thead><tr><th></th><th>Plato</th><th>Negocio</th><th>Promoción</th><th class="r">Precio</th><th></th></tr></thead><tbody>
    ${f.map(p => `<tr class="${p.activo === false || p.agotado ? "off" : ""}"><td>${p.foto ? `<span class="p-th" style="background-image:url('${esc(p.foto)}')"></span>` : `<span class="p-th em">🍽️</span>`}</td>
      <td><b>${esc(p.nombre)}</b>${p.agotado ? ` <span class="st mute">Agotado</span>` : ""}${p.activo === false ? ` <span class="st mute">Oculto por el negocio</span>` : ""}</td>
      <td>${esc(p.negocio)}<small>${esc((p.prov || "").split("|")[1] || "")}</small></td>
      <td>${p.exclusivo ? `<span class="st warn">🔥 Solo en Apamuy</span> ` : ""}${p.oferta ? `<span class="st ${ofertaHoy(p) ? "ok" : "info"}">⚡ ${esc(diasTxt(p.oferta.dias))}${ofertaHoy(p) ? " · hoy" : ""}</span>` : ""}${p.oculto ? `<small>Quitada: ${esc(p.motivo || "")}</small>` : ""}</td>
      <td class="r">${p.oferta ? `<b>${S(p.oferta.precio)}</b><small><s>${S(p.precio)}</s> · -${Math.round((1 - p.oferta.precio / p.precio) * 100)}%</small>` : `<b>${S(p.precio)}</b>`}</td>
      <td class="nw">${p.oculto ? `<button class="btn btn-light btn-sm" data-prok="${esc(p.id)}">Permitir de nuevo</button>` : `<button class="btn btn-light danger btn-sm" data-prq="${esc(p.id)}">Quitar</button>`}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">${PR_T === "q" ? "No has quitado ninguna promoción." : "Aún no hay promociones. Los negocios las activan al editar un plato en su panel (🔥 Exclusivo Apamuy / ⚡ Oferta del día)."}</td></tr>`}
    </tbody></table></div></div>`;
  $("#prF").onchange = e => { PR_F = e.target.value; VIEWS.promosAdm(); };
  $("#view").onclick = e => {
    const t = e.target.closest("[data-prt]"), q = e.target.closest("[data-prq]"), ok = e.target.closest("[data-prok]");
    if (t) { PR_T = t.dataset.prt; return VIEWS.promosAdm(); }
    if (q) { const p = l.find(x => x.id === q.dataset.prq);
      return modal("Quitar promoción", `<p>Se quita la etiqueta de <b>${esc(p.nombre)}</b> (${esc(p.negocio)}) y deja de salir en el Inicio. El plato sigue a la venta con su precio normal, y el negocio no podrá volver a activarla hasta que tú lo permitas.</p>
        ${fld("motivo", "Motivo (lo ve el negocio)", "", { full: true, req: true, ph: "Ej. El combo cuesta igual en el local · La oferta no es real" })}`, async d => {
        await DB.batch([{ op: "set", col: `negocios/${p.negocioId}/productos`, id: p.productoId, data: { exclusivo: false, oferta: null, promoBloqueada: true, promoMotivo: d.motivo } },
          { op: "set", col: "promos", id: p.id, data: { oculto: true, motivo: d.motivo, exclusivo: false, oferta: null, quitadaEn: new Date().toISOString() } }]);
        toast("Promoción quitada · el negocio ve el motivo en su carta"); VIEWS.promosAdm(); }, "Quitar promoción"); }
    if (ok) { const p = l.find(x => x.id === ok.dataset.prok);
      if (!confirm(`¿Permitir que ${p.negocio} vuelva a activar promociones en «${p.nombre}»?`)) return;
      DB.batch([{ op: "set", col: `negocios/${p.negocioId}/productos`, id: p.productoId, data: { promoBloqueada: false, promoMotivo: "" } }, { op: "del", col: "promos", id: p.id }])
        .then(() => { toast("Listo: el negocio puede volver a activarla desde su carta"); VIEWS.promosAdm(); }).catch(er => toast("No se pudo: " + (er.code || er.message), true)); }
  };
};

/* ================= 🎁 SORTEOS ================= */
const ESTADO_S = { borrador: ["Borrador", "mute"], activo: ["Activo · sumando boletos", "ok"], sorteado: ["Sorteado", "info"] };
const BASES_TXT = (s, prov) => `BASES DEL SORTEO «${s.titulo || "Sorteo Apamuy"}»
1. Organiza: Apamuy (completar razón social y RUC).
2. Participan: clientes de Apamuy mayores de 18 años en la provincia de ${prov}.
3. Es GRATIS: no se compra ningún boleto. Cada pedido, taxi, envío o mudanza ENTREGADO por Apamuy en ${prov} entre la fecha de inicio y la fecha del sorteo da 1 boleto. Los pedidos cancelados no cuentan.
4. Fecha del sorteo: ${s.fecha ? fechaSorteo(s.fecha) : "(fecha)"}, en vivo por nuestras redes.
5. Los ganadores se eligen al azar entre todos los boletos. Cada persona puede ganar un solo premio.
6. Se contacta a los ganadores por WhatsApp al número de su cuenta. Tienen 15 días para reclamar su premio presentando su DNI.
7. Los premios no se cambian por dinero. Apamuy publica el nombre corto (ej. «Rosa M.») y el número de boleto de cada ganador.`;

VIEWS.sorteosAdm = async () => {
  const l = (await DB.list("sorteos")).sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  $("#view").innerHTML = topBar("Sorteos", "Uno por ciudad. Participar es gratis: cada pedido, taxi, envío o mudanza entregado le da 1 boleto al cliente (automático). Tú subes los premios y sorteas.", `<button class="btn btn-pri" id="soN">${ico("plus")} Nuevo sorteo</button>`) +
    `<div class="so-l">${l.map(s => { const may = (s.premios || []).find(p => p.mayor) || (s.premios || [])[0] || {}, [et, ec] = ESTADO_S[s.estado] || [s.estado, "mute"];
      return `<article class="card so-c"><div class="so-im">${may.img ? `<img src="${esc(may.img)}" alt="">` : "🎁"}</div><div class="so-b">
        <div><span class="st ${ec}">${esc(et)}</span> <span class="st mute">📍 ${esc((s.prov || "").split("|")[1] || "")}</span></div>
        <h3>${esc(s.titulo || "Sorteo")}</h3><p class="muted sm">🗓️ ${s.fecha ? esc(fechaSorteo(s.fecha)) : "Sin fecha"} · 🎁 ${(s.premios || []).reduce((t, p) => t + (+p.cant || 0), 0)} premio(s) · 🎟️ <b>${s.n || 0}</b> boleto(s)</p>
        ${s.estado === "sorteado" ? `<p class="sm">🏆 ${(s.ganadores || []).slice(0, 3).map(g => `${esc(g.nombre)} (${esc(g.premio)})`).join(" · ")}${(s.ganadores || []).length > 3 ? "…" : ""}</p>` : ""}
        <div class="acts"><button class="btn btn-light btn-sm" data-soe="${esc(s.id)}">${ico("gear")} Editar</button><button class="btn ${s.estado === "activo" ? "btn-pri" : "btn-light"} btn-sm" data-sob="${esc(s.id)}">🎟️ Boletos ${s.estado === "sorteado" ? "y ganadores" : "y sortear"}</button></div></div></article>`; }).join("")
      || `<div class="card vacio-c"><p>🎁 Aún no hay sorteos. Crea el primero: elige la ciudad, la fecha y sube los premios.</p></div>`}</div>`;
  $("#soN").onclick = () => formSorteo(null, l);
  $("#view").onclick = e => { const ed = e.target.closest("[data-soe]"), bo = e.target.closest("[data-sob]");
    if (ed) formSorteo(l.find(s => s.id === ed.dataset.soe), l); if (bo) boletosSorteo(l.find(s => s.id === bo.dataset.sob)); };
};

const isoLocal = iso => { if (!iso) return ""; const d = new Date(new Date(iso).getTime() - 5 * 3600e3); return d.toISOString().slice(0, 16); };   // a «datetime-local» en hora de Lima
const deLocal = v => v ? new Date(v + ":00-05:00").toISOString() : "";

function formSorteo(s, todos) {
  const U = window.UBIGEO || {}, deps = Object.keys(U).sort((a, b) => a.localeCompare(b)), [d0, p0] = (s?.prov || "").split("|");
  let PZ = JSON.parse(JSON.stringify(s?.premios || [{ id: "p1", nombre: "", cant: 1, img: "", mayor: true }]));
  const ev = s?.envivo || {}, sorteado = s?.estado === "sorteado";
  modal(s ? "Editar sorteo" : "Nuevo sorteo", `${sorteado ? `<div class="alert sm">${ico("lock")} <span>Este sorteo ya se realizó: puedes corregir textos, pero no la ciudad, la fecha ni los premios.</span></div>` : ""}
    <div class="g3"><label class="fld"><span>Departamento</span><select id="soD" ${sorteado ? "disabled" : ""}>${deps.map(x => `<option ${x === d0 ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
      <label class="fld"><span>Provincia (ciudad del sorteo)</span><select id="soP" ${sorteado ? "disabled" : ""}></select></label>
      ${fld("estado", "Estado", s?.estado || "borrador", { opts: sorteado ? [["sorteado", "Sorteado"]] : [["borrador", "Borrador (no se ve)"], ["activo", "Activo (se ve y suma boletos)"]] })}</div>
    <div class="g3">${fld("titulo", "Título", s?.titulo || "", { ph: "Ej. Viernes 19 de diciembre" })}${fld("inicio", "Cuentan los pedidos desde", isoLocal(s?.inicio || new Date().toISOString()), { type: "datetime-local", req: true })}${fld("fecha", "Fecha y hora del sorteo", isoLocal(s?.fecha), { type: "datetime-local", req: true })}</div>
    <h3 class="sm">🎁 Premios <small class="muted">· el ⭐ premio mayor sale grande en la app</small></h3><div id="soPz"></div>
    ${sorteado ? "" : `<button type="button" class="btn btn-light btn-sm" id="soPA">${ico("plus")} Agregar premio</button>`}
    <h3 class="sm">📺 Transmisión en vivo</h3>
    <div class="g3">${fld("fb", "Facebook (enlace)", ev.fb || "", { ph: "https://facebook.com/apamuy" })}${fld("fbN", "Nombre que se muestra", ev.fbN || "", { ph: "@apamuy.app" })}${fld("tiktok", "TikTok (enlace, opcional)", ev.tiktok || "", { ph: "https://tiktok.com/@apamuy" })}
      ${fld("wa", "Canal de WhatsApp (enlace, opcional)", ev.wa || "", { ph: "https://whatsapp.com/channel/…" })}</div>
    ${fld("bases", "Bases del sorteo (se ven en la app)", s?.bases || "", { type: "textarea", full: true, rows: 7 })}
    <p class="muted sm">${ico("alert")} Antes del primer sorteo, consulta si necesitas autorización para promociones comerciales y completa la razón social y el RUC en las bases.</p>`, async d => {
    leerPz(); const prov = sorteado ? s.prov : provKey($("#soD").value, $("#soP").value), ini = deLocal(d.inicio), fec = deLocal(d.fecha);
    if (!sorteado) {
      if (!$("#soP").value) { toast("Elige la ciudad", true); return false; }
      if (!fec || !ini || new Date(fec) <= new Date(ini)) { toast("La fecha del sorteo debe ser después del inicio", true); return false; }
      if (d.estado === "activo" && new Date(fec) <= new Date()) { toast("La fecha del sorteo ya pasó", true); return false; }
      if (!PZ.length || PZ.some(p => !p.nombre || !(+p.cant >= 1))) { toast("Cada premio necesita nombre y cantidad", true); return false; }
      if (d.estado === "activo" && todos.some(x => x.id !== s?.id && x.prov === prov && x.estado === "activo")) { toast("Ya hay un sorteo activo en esa ciudad. Termínalo o pásalo a borrador.", true); return false; }
    }
    const id = s?.id || "so" + Date.now().toString(36);
    const premios = sorteado ? s.premios : await Promise.all(PZ.map(async (p, i) => ({ id: p.id || "p" + i, nombre: p.nombre.trim().slice(0, 60), cant: Math.min(500, Math.max(1, Math.round(+p.cant))), mayor: !!p.mayor,
      img: await subirFoto(`web/sorteos/${id}-${p.id || i}-${Date.now().toString(36)}.${String(p.img).startsWith("data:image/webp") ? "webp" : String(p.img).startsWith("data:image/png") ? "png" : "jpg"}`, p.img) })));
    if (!premios.some(p => p.mayor)) premios[0].mayor = true;
    const tit = d.titulo.trim() || (fec ? new Date(fec).toLocaleDateString("es-PE", { timeZone: "America/Lima", weekday: "long", day: "numeric", month: "long" }).replace(/^./, c => c.toUpperCase()) : "Sorteo");
    const data = { prov, titulo: tit, estado: d.estado, inicio: sorteado ? s.inicio : ini, fecha: sorteado ? s.fecha : fec, premios, envivo: { fb: d.fb.trim(), fbN: d.fbN.trim(), tiktok: d.tiktok.trim(), wa: d.wa.trim() },
      bases: d.bases.trim() || BASES_TXT({ titulo: tit, fecha: fec }, prov.split("|")[1]), actualizado: new Date().toISOString(), ...(s ? {} : { n: 0, creado: new Date().toISOString() }) };
    await DB.set("sorteos", id, data); toast(d.estado === "activo" ? "🎁 Sorteo activo: ya se ve en la app y cada pedido entregado suma boletos" : "Sorteo guardado"); VIEWS.sorteosAdm();
  }, s ? "Guardar" : "Crear sorteo", { wide: true, alAbrir: F => {
    const provs = () => { const sel = $("#soP"); sel.innerHTML = Object.keys(U[$("#soD").value] || {}).sort((a, b) => a.localeCompare(b)).map(x => `<option ${x === p0 ? "selected" : ""}>${esc(x)}</option>`).join(""); };
    provs(); $("#soD").onchange = provs;
    if (!s?.bases) { const b = $("[name=bases]", F); const tpl = () => { b.value = BASES_TXT({ titulo: $("[name=titulo]", F).value || "Sorteo Apamuy", fecha: deLocal($("[name=fecha]", F).value) }, $("#soP").value || "tu ciudad"); }; tpl(); F.addEventListener("change", e => { if (!b.dataset.tocado && e.target !== b) tpl(); }); b.oninput = () => b.dataset.tocado = 1; }
    pintarPz();
    $("#soPA")?.addEventListener("click", () => { leerPz(); PZ.push({ id: "p" + Date.now().toString(36), nombre: "", cant: 1, img: "", mayor: false }); pintarPz(); });
    $("#soPz").addEventListener("click", e => { const x = e.target.closest("[data-pzx]"); if (x) { leerPz(); PZ.splice(+x.dataset.pzx, 1); pintarPz(); } });
    $("#soPz").addEventListener("change", async e => { const f = e.target.closest("[data-pzf]"); if (f && f.files[0]) { leerPz(); const fi = f.files[0], transp = /png|webp|gif/.test(fi.type); PZ[+f.dataset.pzf].img = await redimensionar(fi, 900, .85, transp ? "image/webp" : "image/jpeg"); pintarPz(); }
      const m = e.target.closest("[data-pzm]"); if (m) { leerPz(); PZ.forEach((p, i) => p.mayor = i === +m.dataset.pzm); pintarPz(); } });
  } });
  function pintarPz() {
    $("#soPz").innerHTML = PZ.map((p, i) => `<div class="pz-r" data-pz="${i}"><label class="pz-f" style="background-image:url('${esc(p.img || "")}')">${p.img ? "" : "📷"}${sorteado ? "" : `<input type="file" accept="image/*" data-pzf="${i}" hidden>`}</label>
      <input class="q" data-pzn value="${esc(p.nombre)}" placeholder="Premio (ej. Moto lineal 0 km)" maxlength="60" ${sorteado ? "disabled" : ""} aria-label="Nombre del premio">
      <label class="pz-c">×<input class="q" data-pzc type="number" min="1" max="500" value="${+p.cant || 1}" ${sorteado ? "disabled" : ""} aria-label="Cantidad"></label>
      <label class="chk sm"><input type="radio" name="pzMayor" data-pzm="${i}" ${p.mayor ? "checked" : ""} ${sorteado ? "disabled" : ""}><span>⭐ Mayor</span></label>
      ${sorteado ? "" : `<button type="button" class="btn btn-light btn-xs" data-pzx="${i}" aria-label="Quitar premio">${ico("trash")}</button>`}</div>`).join("") || `<p class="muted sm">Agrega al menos un premio.</p>`;
  }
  function leerPz() { $$("#soPz .pz-r").forEach(r => { const p = PZ[+r.dataset.pz]; if (!p) return; p.nombre = $("[data-pzn]", r).value.trim(); p.cant = +$("[data-pzc]", r).value || 1; }); }
}

// 🎟️ Boletos del sorteo, sorteo al azar y publicación de ganadores
async function boletosSorteo(s) {
  const bs = (await DB.list(`sorteos/${s.id}/boletos`)).sort((a, b) => (a.num || 0) - (b.num || 0));
  const porUid = {}; bs.forEach(b => (porUid[b.uid] = porUid[b.uid] || { nombre: b.nombre, n: 0 }).n++);
  const top = Object.entries(porUid).sort((a, b) => b[1].n - a[1].n).slice(0, 8), ya = s.estado === "sorteado", premiosN = (s.premios || []).reduce((t, p) => t + (+p.cant || 0), 0);
  const puede = !ya && new Date(s.fecha) <= new Date();
  modal(`🎟️ ${s.titulo}`, `<div class="kpis sm3"><div class="kpi"><small>Boletos</small><b>${bs.length}</b></div><div class="kpi"><small>Participantes</small><b>${Object.keys(porUid).length}</b></div><div class="kpi"><small>Premios</small><b>${premiosN}</b></div></div>
    ${ya ? `<h3 class="sm">🏆 Ganadores publicados</h3>${listaGan(s.ganadores || [])}<div id="soWA"></div>`
      : `<h3 class="sm">Los que más boletos tienen</h3>${top.length ? `<ol class="so-top">${top.map(([u, x]) => `<li><b>${esc(x.nombre)}</b> · ${x.n} boleto(s)</li>`).join("")}</ol>` : `<p class="muted sm">Aún no hay boletos. Se suman solos cuando se entregan pedidos, taxis, envíos o mudanzas en la ciudad.</p>`}
      <div id="soRes"></div>
      ${puede ? `<p class="muted sm">${ico("alert")} Haz el sorteo en vivo. Se elige al azar entre todos los boletos (más boletos = más chances) y cada persona gana un solo premio. Primero ves el resultado; recién al publicar se avisa a los ganadores.</p>`
        : `<p class="muted sm">${ico("clock")} El botón para sortear se activa el ${esc(fechaSorteo(s.fecha))}.</p>`}`}`,
    ya ? null : async () => { if (!puede) { toast("Todavía no es la fecha del sorteo", true); return false; } if (!bs.length) { toast("No hay boletos para sortear", true); return false; }
      if (!RES) { sortear(); return false; }
      if (!confirm("¿Publicar estos ganadores? Ya no se podrá volver a sortear y se les avisará.")) return false;
      const us = await Promise.all(RES.map(g => DB.get("usuarios", g.uid).catch(() => null)));
      const priv = RES.map((g, i) => ({ uid: g.uid, nombre: us[i]?.nombre || g.nombre, num: g.num, premio: g.premio, celular: us[i]?.celular || "" }));
      await DB.batch([{ op: "set", col: `sorteos/${s.id}/priv`, id: "ganadores", merge: false, data: { lista: priv, en: new Date().toISOString() } },
        { op: "set", col: "sorteos", id: s.id, data: { estado: "sorteado", sorteadoEn: new Date().toISOString(), ganadores: RES.map(g => ({ nombre: g.nombre, num: g.num, premio: g.premio, img: g.img || "", lugar: g.lugar || "" })) } }]);
      toast("🏆 ¡Ganadores publicados! Ya se ven en la app"); VIEWS.sorteosAdm(); setTimeout(() => boletosSorteo({ ...s, estado: "sorteado", ganadores: RES }), 300);
    }, ya ? "Cerrar" : "🎲 Sortear ahora", { wide: true, alAbrir: () => { if (ya) pintarWA(); } });
  let RES = null;
  function sortear() {
    // Azar criptográfico (no Math.random). Cada persona gana una sola vez: si sale de nuevo, se sigue sacando.
    const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    const libres = bs.slice(), ganaron = new Set(), out = [];
    const orden = (s.premios || []).slice().sort((a, b) => (b.mayor ? 1 : 0) - (a.mayor ? 1 : 0));
    for (const p of orden) for (let k = 0; k < (+p.cant || 1); k++) {
      while (libres.length) { const b = libres.splice(rnd(libres.length), 1)[0]; if (ganaron.has(b.uid)) continue; ganaron.add(b.uid); out.push({ uid: b.uid, nombre: b.nombre, num: b.num, premio: p.nombre, img: p.img || "", lugar: b.lugar || "" }); break; }
    }
    RES = out;
    $("#soRes").innerHTML = `<h3 class="sm">🎉 Resultado (aún no publicado)</h3>${listaGan(RES)}${RES.length < (s.premios || []).reduce((t, p) => t + (+p.cant || 0), 0) ? `<p class="muted sm">Hubo menos participantes que premios: quedan premios sin ganador.</p>` : ""}`;
    $("#soRes").insertAdjacentHTML("beforeend", `<button type="button" class="btn btn-light btn-sm" id="soOtra">🎲 Volver a sortear</button>`);
    $("#soOtra").onclick = () => sortear();
    $("#mOk").textContent = "✅ Publicar ganadores";
  }
  async function pintarWA() {
    const pv = await DB.get(`sorteos/${s.id}/priv`, "ganadores").catch(() => null); if (!pv) return;
    $("#soWA").innerHTML = `<h3 class="sm">Avisar por WhatsApp</h3>${(pv.lista || []).map(g => `<div class="so-wa"><span><b>${esc(g.nombre)}</b> · ${esc(numBoleto(g.num))} · ${esc(g.premio)}</span>${g.celular ? `<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="${esc(wa(g.celular, `🎉 ¡Hola ${g.nombre.split(" ")[0]}! Soy de Apamuy. Ganaste *${g.premio}* en el sorteo «${s.titulo}» con tu boleto ${numBoleto(g.num)}. Escríbenos para coordinar la entrega de tu premio (trae tu DNI). ¡Felicitaciones!`))}">${ico("wa")} Escribirle</a>` : `<small class="muted">sin celular</small>`}</div>`).join("")}`;
  }
}
const listaGan = l => l.length ? `<div class="so-gan">${l.map(g => `<div class="so-g">${g.img ? `<img src="${esc(g.img)}" alt="">` : `<span>🏆</span>`}<div><b>${esc(g.nombre)}</b><small>${esc(numBoleto(g.num))} · ${esc(g.premio)}</small></div></div>`).join("")}</div>` : `<p class="muted sm">Sin ganadores.</p>`;
