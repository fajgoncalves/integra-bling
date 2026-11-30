"use strict";
/* Seller 360 (antigo Integra Bling) — front-end (JavaScript puro). */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const brl = (v) => v == null ? "" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl4 = (v) => v == null ? "" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const qtdBR = (v) => v == null ? "" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const pct = (v) => v == null ? "" : `${Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const mesBR = (m) => m ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : "";
const dataBR = (d) => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "";
const dataHora = (d) => d ? `${dataBR(d)} ${d.slice(11, 16)}` : "—";
const cnpjFmt = (c) => !c ? "" : c.length === 14 ? c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : c.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
const ORIGEM = { BLING: '<span class="badge b-bling">Bling</span>', DOMINIO: '<span class="badge b-dom">Domínio</span>' };
const TIPO = { R: "Receita", D: "Despesa", RD: "Receita e despesa" };
let EU = null;
let VERSAO_TELA = null;
let pendenteModelo = null;  // grava o modelo em edição antes de trocar de tela

async function api(caminho, opt = {}) {
  const o = { method: opt.method || "GET", headers: {} };
  if (opt.body !== undefined) { o.body = JSON.stringify(opt.body); o.headers["Content-Type"] = "application/json"; }
  const r = await fetch(caminho, o);
  let d = null;
  try { d = await r.json(); } catch (_) { d = null; }
  if (r.status === 401 && !caminho.startsWith("/api/login")) { EU = null; location.hash = "#/login"; throw new Error("Faça login."); }
  if (!r.ok) throw new Error((d && (d.erro || d.detail)) || `Erro ${r.status}`);
  return d;
}

function toast(msg, erro = false) {
  const d = document.createElement("div");
  d.textContent = msg;
  if (erro) d.className = "erro";
  $("#toast").appendChild(d);
  setTimeout(() => d.remove(), erro ? 7000 : 3500);
}

function modal(html, estreito = false) {
  const f = document.createElement("div");
  f.className = "modal-fundo";
  f.innerHTML = `<div class="modal ${estreito ? "estreito" : ""}">${html}</div>`;
  f.addEventListener("click", (e) => { if (e.target === f || e.target.closest("[data-fechar]")) f.remove(); });
  document.body.appendChild(f);
  return f;
}

async function tentar(fn, el) {
  if (el) el.disabled = true;
  try { return await fn(); } catch (e) { toast(e.message, true); } finally { if (el) el.disabled = false; }
}

// ------------------------------------------------------------------ período (guardado no navegador)
function periodoPadrao() {
  const h = new Date();
  const ult = new Date(h.getFullYear(), h.getMonth(), 0);
  const fim = `${ult.getFullYear()}-${String(ult.getMonth() + 1).padStart(2, "0")}`;
  return { inicio: `${ult.getFullYear()}-01`, fim };
}
function periodo() {
  try { return { ...periodoPadrao(), ...JSON.parse(localStorage.getItem("ib_periodo") || "{}") }; } catch (_) { return periodoPadrao(); }
}
function salvarPeriodo(p) { try { localStorage.setItem("ib_periodo", JSON.stringify(p)); } catch (_) { /* sem storage */ } }
function ultimoDia(mes) { const [a, m] = mes.split("-").map(Number); return `${mes}-${String(new Date(a, m, 0).getDate()).padStart(2, "0")}`; }

function seletorPeriodo(aoMudar) {
  const p = periodo();
  const html = `<div class="linha">
    <label>De <input type="month" id="p-ini" value="${p.inicio}"></label>
    <label>Até <input type="month" id="p-fim" value="${p.fim}"></label>
  </div>`;
  setTimeout(() => {
    ["#p-ini", "#p-fim"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("change", () => {
        const n = { inicio: $("#p-ini").value, fim: $("#p-fim").value };
        if (!n.inicio || !n.fim) return;
        salvarPeriodo(n);
        aoMudar(n);
      });
    });
  });
  return html;
}

// ------------------------------------------------------------------ estrutura
function casca(ativo, corpo) {
  const it = [["empresas", "Empresas"], ["modelos", "Modelos de DRE"], ["ml", "Mercado Livre"]];
  if (EU && EU.perfil === "ADMIN") it.push(["config", "Configurações"]);
  $("#app").innerHTML = `<div class="layout">
    <nav class="lateral">
      <div class="marca"><svg width="32" height="32" viewBox="0 0 64 64"><path d="M25 21v-6a7 7 0 0 1 14 0v6" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M10 20h44l-3.5 36a4 4 0 0 1-4 3.6H17.5a4 4 0 0 1-4-3.6z" fill="#fff"/><path d="M42.5 36.5a10.5 10.5 0 1 1-3.1-7.4" fill="none" stroke="#1F9D7A" stroke-width="3.6" stroke-linecap="round"/><path d="M36.2 25.6l6.2 0.9-0.9 6.2" fill="none" stroke="#1F9D7A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M26.5 41l4-4.2 3 2.6 4.3-5" fill="none" stroke="#1F3A5F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div>Seller <span style="color:#34C3A0">360</span><small>Alta Visão Contabilidade</small></div></div>
      ${it.map(([h, t]) => `<a href="#/${h}" class="${ativo === h ? "ativo" : ""}">${t}</a>`).join("")}
      <div class="rodape">${esc(EU ? EU.nome : "")}${EU ? ` · ${EU.perfil === "ADMIN" ? "Administrador" : "Operador"}` : ""}<br><span class="peq" style="opacity:.6">versão ${esc(VERSAO_TELA || "")}</span><br><a href="#" id="trocar-senha">Trocar senha</a> · <a href="#" id="sair">Sair</a></div>
    </nav>
    <main class="conteudo" id="conteudo">${corpo}</main></div>`;
  $("#sair").onclick = async (e) => { e.preventDefault(); await api("/api/logout", { method: "POST" }); EU = null; location.hash = "#/login"; };
  $("#trocar-senha").onclick = (e) => { e.preventDefault(); telaSenha(); };
}

function telaSenha() {
  const m = modal(`<h2>Trocar senha</h2><div class="form" style="grid-template-columns:1fr">
    <label>Senha atual <input type="password" id="s-atual"></label>
    <label>Nova senha (mínimo 8 caracteres) <input type="password" id="s-nova"></label></div>
    <div class="linha" style="margin-top:14px"><button class="btn pri" id="s-ok">Salvar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
  $("#s-ok", m).onclick = (e) => tentar(async () => {
    await api("/api/senha", { method: "POST", body: { atual: $("#s-atual", m).value, nova: $("#s-nova", m).value } });
    m.remove(); toast("Senha alterada.");
  }, e.target);
}

// ------------------------------------------------------------------ login e primeiro acesso
function telaLogin(setup) {
  $("#app").innerHTML = `<div class="login"><div class="card">
    <div style="padding:0 0 14px"><img src="/static/img/logo.svg" alt="Seller 360" style="width:240px;max-width:100%"><div class="suave peq" style="margin-top:4px">Resultado de e-commerce · Mercado Livre, Bling e Domínio</div></div>
    ${setup ? `<div class="info">Primeiro acesso: crie o usuário administrador.</div><label>Nome <input id="l-nome"></label><br>` : ""}
    <label>E-mail <input id="l-email" type="email" autocomplete="username"></label><br>
    <label>Senha <input id="l-senha" type="password" autocomplete="${setup ? "new-password" : "current-password"}"></label><br>
    <button class="btn pri" id="l-ok" style="width:100%;justify-content:center">${setup ? "Criar administrador" : "Entrar"}</button>
  </div></div>`;
  const ir = (e) => tentar(async () => {
    const body = { email: $("#l-email").value, senha: $("#l-senha").value };
    if (setup) body.nome = $("#l-nome").value;
    EU = await api(setup ? "/api/setup" : "/api/login", { method: "POST", body });
    location.hash = "#/empresas";
    rota();
  }, e && e.target);
  $("#l-ok").onclick = ir;
  $("#l-senha").addEventListener("keydown", (e) => { if (e.key === "Enter") ir(); });
}

// ------------------------------------------------------------------ empresas
async function telaEmpresas() {
  casca("empresas", `<div class="topo"><div><h1>Empresas</h1><div class="suave">Cada empresa tem a própria conexão com o Bling e a própria associação de contas.</div></div>
    <button class="btn pri" id="nova">+ Nova empresa</button></div><div id="lista" class="grade"><div class="vazio">Carregando...</div></div>`);
  $("#nova").onclick = () => formEmpresa();
  const lista = await api("/api/empresas");
  $("#lista").innerHTML = lista.length ? lista.map((e) => {
    const b = e.contas.BLING || { total: 0, associadas: 0 };
    return `<div class="card emp" data-id="${e.id}">
      <div class="linha entre"><h3 style="margin:0">${esc(e.nome)}</h3>${e.ativo ? "" : '<span class="badge">inativa</span>'}</div>
      <div class="suave peq">${cnpjFmt(e.cnpj) || "sem CNPJ"} · Domínio ${esc(e.codigo_dominio || "—")} · ${esc(e.modelo_nome || "sem modelo")}</div>
      <div class="linha" style="margin-top:10px">
        ${e.bling_conectado ? '<span class="badge b-ok">Bling conectado</span>' : '<span class="badge b-aviso">Bling não conectado</span>'}
        ${e.dominio_sync_em ? '<span class="badge b-dom">Domínio lida</span>' : ""}
        
        <span class="badge">${b.associadas}/${b.total} categorias associadas</span>
      </div>
      ${e.ultimo_job ? `<div class="suave peq" style="margin-top:8px">${statusJob(e.ultimo_job)} ${esc(e.ultimo_job.mensagem).slice(0, 120)}</div>` : ""}
    </div>`;
  }).join("") : `<div class="card vazio">Nenhuma empresa ainda. Clique em <b>Nova empresa</b>.</div>`;
  $$(".emp").forEach((c) => c.onclick = () => { location.hash = `#/empresa/${c.dataset.id}`; });
}

function statusJob(j) {
  const cls = { OK: "b-ok", ERRO: "b-erro", EXECUTANDO: "b-aviso", PENDENTE: "b-aviso" }[j.status] || "";
  const nome = { bling_sync: "Bling", dominio_importar: "Domínio", ml_sync: "Mercado Livre", ml_extrato: "Extrato Mercado Pago", bling_pagar: "Contas a pagar (Bling)" }[j.tipo] || j.tipo;
  const st = { OK: "concluído", ERRO: "erro", EXECUTANDO: "em andamento", PENDENTE: "na fila" }[j.status] || j.status;
  return `<span class="badge ${cls}">${nome}: ${st}</span>`;
}

async function formEmpresa(e) {
  const modelos = await api("/api/modelos");
  const m = modal(`<h2>${e ? "Editar empresa" : "Nova empresa"}</h2>
    ${e ? "" : `<div class="info"><b>Buscar na Central 360</b> (traz nome, CNPJ e código da Domínio)
      <div class="linha" style="margin-top:6px"><input id="c-q" placeholder="Nome, CNPJ ou código" style="flex:1"><button class="btn" id="c-buscar">Buscar</button></div>
      <div id="c-res" class="peq" style="margin-top:6px"></div></div>`}
    <div class="form">
      <label>Nome <input id="e-nome" value="${esc(e?.nome)}"></label>
      <label>CNPJ <input id="e-cnpj" value="${esc(cnpjFmt(e?.cnpj))}"></label>
      <label>Código na Domínio <input id="e-cod" value="${esc(e?.codigo_dominio)}"></label>
      <label>PIS/COFINS na DRE <select id="e-pisf"><option value="APURACAO">Débito apurado na Domínio</option><option value="ALIQUOTA">Alíquota × (faturamento − devoluções)</option></select></label>
      <label>Alíquota PIS/COFINS (%) — se usar alíquota <input id="e-pis" inputmode="decimal" value="${e ? brl4(e.pis_cofins_aliq).replace(/,?0+$/, "") : "9,25"}"></label>
      <label>Modelo de DRE <select id="e-mod">${modelos.map((x) => `<option value="${x.id}" ${e?.modelo_id === x.id ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select></label>
    </div>
    <details style="margin-top:14px" ${e?.bling_app_proprio ? "open" : ""}><summary><b>Aplicativo do Bling próprio desta empresa</b> <span class="suave">(opcional)</span></summary>
      <div class="suave peq" style="margin:6px 0">Use quando a empresa tiver um aplicativo privado criado na conta Bling dela. Sem isso, vale o aplicativo padrão das Configurações.</div>
      <div class="form"><label>Client ID <input id="e-cid" value="${esc(e?.bling_client_id)}"></label>
      <label>Client Secret <input id="e-sec" type="password" placeholder="${e?.bling_app_proprio ? "(guardado — preencha para trocar)" : ""}"></label></div></details>
    ${e ? `<label class="chk" style="margin-top:12px"><input type="checkbox" id="e-ativo" ${e.ativo ? "checked" : ""}> Empresa ativa</label>` : ""}
    ${e && e.modelo_id ? `<div class="aviso peq" style="margin-top:12px">Trocar o modelo de DRE apaga as associações desta empresa.</div>` : ""}
    <div class="linha" style="margin-top:16px"><button class="btn pri" id="e-ok">Salvar</button><button class="btn" data-fechar>Cancelar</button>
    ${e && EU.perfil === "ADMIN" ? '<button class="btn perigo" id="e-del" style="margin-left:auto">Excluir empresa</button>' : ""}</div>`);
  $("#e-pisf", m).value = (e && e.pis_cofins_fonte) || "APURACAO";
  if (!e) {
    const buscar = (ev) => tentar(async () => {
      const r = await api(`/api/central/clientes?q=${encodeURIComponent($("#c-q", m).value)}`);
      $("#c-res", m).innerHTML = r.length ? r.slice(0, 12).map((c, i) => `<div><a href="#" data-i="${i}">${esc(c.razao_social)}</a> <span class="suave">${cnpjFmt(c.cnpj)} · cód. ${esc(c.codigo_dominio)}</span></div>`).join("") : "Nada encontrado.";
      $$("#c-res a", m).forEach((a) => a.onclick = (x) => {
        x.preventDefault();
        const c = r[a.dataset.i];
        $("#e-nome", m).value = c.nome_fantasia || c.razao_social; $("#e-cnpj", m).value = cnpjFmt(c.cnpj); $("#e-cod", m).value = c.codigo_dominio;
      });
    }, ev && ev.target);
    $("#c-buscar", m).onclick = buscar;
    $("#c-q", m).addEventListener("keydown", (x) => { if (x.key === "Enter") buscar(); });
  }
  $("#e-ok", m).onclick = (ev) => tentar(async () => {
    const body = { nome: $("#e-nome", m).value, cnpj: $("#e-cnpj", m).value, codigo_dominio: $("#e-cod", m).value,
      modelo_id: Number($("#e-mod", m).value), bling_client_id: $("#e-cid", m).value, pis_cofins_aliq: $("#e-pis", m).value, pis_cofins_fonte: $("#e-pisf", m).value };
    if ($("#e-sec", m).value) body.bling_client_secret = $("#e-sec", m).value;
    if (e) body.ativo = $("#e-ativo", m).checked;
    if (e && e.modelo_id && body.modelo_id !== e.modelo_id && !confirm("Trocar o modelo apaga as associações desta empresa. Continuar?")) return;
    const r = await api(e ? `/api/empresas/${e.id}` : "/api/empresas", { method: e ? "PUT" : "POST", body });
    m.remove(); toast("Empresa salva.");
    location.hash = `#/empresa/${r.id}`; rota();
  }, ev.target);
  if ($("#e-del", m)) $("#e-del", m).onclick = (ev) => tentar(async () => {
    if (!confirm(`Excluir ${e.nome} e todos os dados copiados do Bling e da Domínio?`)) return;
    await api(`/api/empresas/${e.id}`, { method: "DELETE" }); m.remove(); location.hash = "#/empresas";
  }, ev.target);
}

// ------------------------------------------------------------------ empresa (abas)
let pollJobs = null;
async function telaEmpresa(id, aba, params) {
  clearInterval(pollJobs);
  const e = await api(`/api/empresas/${id}`);
  const abas = [["conexoes", "Conexões e dados"], ["associacao", "Associação de contas"], ["custos", "Custo dos produtos"], ["dre", "DRE"], ["fluxo", "Fluxo de caixa"]];
  casca("empresas", `<div class="topo"><div><a href="#/empresas" class="peq">← Empresas</a><h1>${esc(e.nome)}</h1>
      <div class="suave">${cnpjFmt(e.cnpj) || "sem CNPJ"} · Domínio ${esc(e.codigo_dominio || "—")} · Modelo: ${esc(e.modelo_nome || "—")}</div></div>
      <button class="btn" id="editar">Editar empresa</button></div>
    <div class="abas">${abas.map(([k, t]) => `<a href="#/empresa/${id}/${k}" class="${aba === k ? "ativo" : ""}">${t}</a>`).join("")}</div>
    <div id="aba"></div>`);
  $("#editar").onclick = () => formEmpresa(e);
  if (params.get("bling") === "ok") toast("Bling conectado. Agora atualize os dados do período.");
  if (params.get("bling") === "erro") toast(`Bling: ${params.get("msg") || "não foi possível conectar"}`, true);
  if (aba === "associacao") return abaAssociacao(e);
  if (aba === "dre") return abaDre(e);
  if (aba === "custos") return abaCustos(e);
  if (aba === "fluxo") return abaFluxo(e);
  return abaConexoes(e);
}

function abaConexoes(e) {
  const p = periodo();
  $("#aba").innerHTML = `<div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(360px,1fr))">
    <div class="card"><h2>Bling</h2>
      ${e.bling_conectado ? `<div class="linha"><span class="badge b-ok">Conectado</span><span class="suave peq">desde ${dataHora(e.bling_conectado_em)}${e.bling_app_proprio ? " · aplicativo próprio" : ""}</span></div>`
        : `<div class="aviso">Ainda não conectada. Clique em <b>Conectar ao Bling</b> e entre com o usuário do Bling desta empresa para autorizar a leitura.</div>`}
      <div class="suave peq" style="margin:10px 0">Última atualização: ${e.bling_sync_em ? `${dataHora(e.bling_sync_em)} (caixa de ${esc(e.bling_sync_periodo)})` : "nunca"}</div>
      <div class="linha"><label>De <input type="month" id="b-ini" value="${p.inicio}"></label><label>Até <input type="month" id="b-fim" value="${p.fim}"></label></div>
      <div class="linha" style="margin-top:12px">
        <button class="btn ${e.bling_conectado ? "" : "pri"}" id="b-con">${e.bling_conectado ? "Reconectar" : "Conectar ao Bling"}</button>
        <button class="btn pri" id="b-sync" ${e.bling_conectado ? "" : "disabled"}>Atualizar do Bling</button>
        ${e.bling_conectado ? '<button class="btn perigo peq" id="b-des">Desconectar</button>' : ""}</div>
      <div class="suave peq" style="margin-top:10px">Lê as categorias financeiras e os lançamentos de <b>Caixa e Bancos</b> do período — só o que foi efetivamente pago ou recebido (somente leitura) — e o histórico anterior de cada conta para calcular os saldos do fluxo de caixa. Contas a pagar e a receber em aberto não entram. Pode levar alguns minutos.</div>
    </div>
    <div class="card"><h2>Domínio (Central 360)</h2>
      <div class="suave peq" style="margin-bottom:10px">Faturamento (notas de saída e serviços), devoluções por CFOP e os <b>produtos de cada nota</b> (base do CMV), lidos pelo Agente 360 no banco da Domínio.</div>
      <div class="suave peq" style="margin-bottom:10px">Última leitura: ${e.dominio_sync_em ? `${dataHora(e.dominio_sync_em)} (${esc(e.dominio_sync_periodo)})` : "nunca"}</div>
      <div class="linha"><label>De <input type="month" id="d-ini" value="${p.inicio}"></label><label>Até <input type="month" id="d-fim" value="${p.fim}"></label></div>
      <div class="linha" style="margin-top:12px"><button class="btn pri" id="d-imp">Ler da Domínio</button></div>
      ${!e.cnpj && !e.codigo_dominio ? '<div class="aviso peq" style="margin-top:10px">Informe o CNPJ ou o código da Domínio no cadastro.</div>' : ""}
    </div>
    </div></div>
    <div class="card"><h2>Atividades</h2><div id="jobs" class="suave">Carregando...</div></div>`;
  $("#b-con").onclick = (ev) => tentar(async () => { const r = await api(`/api/empresas/${e.id}/bling/conectar`, { method: "POST" }); location.href = r.url; }, ev.target);
  if ($("#b-des")) $("#b-des").onclick = (ev) => tentar(async () => {
    if (!confirm("Desconectar esta empresa do Bling? Os dados já copiados continuam.")) return;
    await api(`/api/empresas/${e.id}/bling/desconectar`, { method: "POST" }); rota();
  }, ev.target);
  $("#b-sync").onclick = (ev) => tentar(async () => {
    const ini = $("#b-ini").value, fim = $("#b-fim").value;
    await api(`/api/empresas/${e.id}/bling/sincronizar`, { method: "POST", body: { inicio: `${ini}-01`, fim: ultimoDia(fim) } });
    toast("Atualização do Bling iniciada."); carregarJobs(e.id);
  }, ev.target);
  $("#d-imp").onclick = (ev) => tentar(async () => {
    await api(`/api/empresas/${e.id}/dominio/importar`, { method: "POST", body: { inicio: $("#d-ini").value, fim: $("#d-fim").value } });
    toast("Pedido enviado à Central 360."); carregarJobs(e.id);
  }, ev.target);
  carregarJobs(e.id);
}

async function carregarJobs(eid) {
  clearInterval(pollJobs);
  const desenha = async () => {
    const el = $("#jobs");
    if (!el) { clearInterval(pollJobs); return; }
    const js = await api(`/api/jobs?empresa_id=${eid}`);
    el.innerHTML = js.length ? `<table><tr><th>Quando</th><th>Atividade</th><th>Situação</th><th>Por</th></tr>${js.slice(0, 15).map((j) => `<tr>
      <td class="peq">${dataHora(j.criado_em)}</td><td>${statusJob(j)}</td>
      <td>${esc(j.mensagem)}${j.status === "EXECUTANDO" && j.total ? `<div class="barra"><i style="width:${Math.round(j.progresso / j.total * 100)}%"></i></div>` : ""}</td>
      <td class="peq suave">${esc(j.criado_por)}</td></tr>`).join("")}</table>` : "Nenhuma atividade ainda.";
    if (!js.some((j) => ["PENDENTE", "EXECUTANDO"].includes(j.status))) clearInterval(pollJobs);
  };
  await desenha();
  pollJobs = setInterval(() => desenha().catch(() => clearInterval(pollJobs)), 3000);
}

// ------------------------------------------------------------------ associação
async function abaAssociacao(e) {
  if (!e.modelo_id) { $("#aba").innerHTML = `<div class="aviso">Escolha um modelo de DRE no cadastro da empresa.</div>`; return; }
  const filtros = { q: "", origem: "", pend: false };
  $("#aba").innerHTML = `<div class="card">
    <div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
      <div class="linha"><button class="btn" id="copiar">Copiar associações de outra empresa</button></div></div>
    <div class="linha" style="margin-top:12px">
      <input id="f-q" placeholder="Buscar conta..." style="flex:1;min-width:180px">
      <select id="f-o"><option value="">Todas as origens</option><option value="BLING">Só Bling</option><option value="DOMINIO">Só Domínio</option></select>
      <label class="chk"><input type="checkbox" id="f-p"> Só sem associação</label></div>
    <div id="resumo" class="suave peq" style="margin:10px 0"></div>
    <div class="rolagem"><table id="tab"></table></div></div>`;
  let dados = null, modelo = null;
  const carregar = async () => {
    const p = periodo();
    [dados, modelo] = await Promise.all([api(`/api/empresas/${e.id}/contas?inicio=${p.inicio}&fim=${p.fim}`), api(`/api/modelos/${e.modelo_id}`)]);
    desenhar();
  };
  const opcoes = () => {
    let html = '<option value="">— não entra na DRE —</option>';
    for (const g of modelo.linhas.filter((x) => x.tipo === "GRUPO")) {
      const fs = modelo.linhas.filter((x) => x.tipo === "CONTA" && x.pai_codigo === g.codigo);
      if (fs.length) html += `<optgroup label="${esc(g.nome)}">${fs.map((ln) => `<option value="${ln.id}">${esc(ln.nome)}</option>`).join("")}</optgroup>`;
    }
    return html;
  };
  const desenhar = () => {
    const ops = opcoes();
    const q = filtros.q.toLowerCase();
    const lin = dados.contas.filter((c) => (!filtros.origem || c.origem === filtros.origem) && (!filtros.pend || !c.linha_id)
      && (!q || c.nome.toLowerCase().includes(q) || (c.linha_nome || "").toLowerCase().includes(q)));
    const bl = dados.contas.filter((c) => c.origem === "BLING" && c.ativa);
    const comValor = dados.contas.filter((c) => c.total && !c.linha_id);
    $("#resumo").innerHTML = `${bl.filter((c) => c.linha_id).length} de ${bl.length} categorias ativas do Bling associadas.`
      + (comValor.length ? ` <b style="color:var(--amarelo)">${comValor.length} conta(s) com valor no período ainda sem associação.</b>` : "")
      + (bl.length ? "" : " <b>Ainda não há categorias do Bling: conecte e atualize na aba Conexões.</b>");
    $("#tab").innerHTML = `<tr><th>Origem</th><th>Conta</th><th>Tipo</th><th class="num">Pago/recebido no período</th><th style="min-width:260px">Linha da DRE</th><th></th></tr>`
      + (lin.length ? lin.map((c) => `<tr data-id="${c.id}" style="${c.ativa ? "" : "opacity:.55"}">
        <td>${ORIGEM[c.origem]}</td>
        <td>${esc(c.nome)}${c.ativa ? "" : ' <span class="badge">inativa</span>'}${c.origem === "BLING" ? ` <span class="suave peq">#${esc(c.codigo)}</span>` : ""}</td>
        <td class="peq">${TIPO[c.tipo] || c.tipo}</td>
        <td class="num ${c.total < 0 ? "neg" : ""}">${c.total ? brl(c.total) : '<span class="suave">—</span>'}</td>
        <td><select class="sel-linha" style="width:100%">${ops}</select></td>
        <td><button class="btn peq consultar">Consultar</button></td></tr>`).join("") : `<tr><td colspan="6" class="vazio">Nada para mostrar.</td></tr>`);
    $$("#tab tr[data-id]").forEach((tr) => {
      const c = dados.contas.find((x) => x.id === Number(tr.dataset.id));
      const sel = $(".sel-linha", tr);
      sel.value = c.linha_id || "";
      sel.onchange = () => tentar(async () => {
        await api(`/api/contas/${c.id}`, { method: "PUT", body: { linha_id: sel.value ? Number(sel.value) : null } });
        c.linha_id = sel.value ? Number(sel.value) : null;
        tr.style.background = "#E3F5EF"; setTimeout(() => { tr.style.background = ""; }, 700);
        if (filtros.pend) desenhar();
      });
      $(".consultar", tr).onclick = () => consultarConta(c, e);
    });
  };
  $("#f-q").oninput = (x) => { filtros.q = x.target.value; desenhar(); };
  $("#f-o").onchange = (x) => { filtros.origem = x.target.value; desenhar(); };
  $("#f-p").onchange = (x) => { filtros.pend = x.target.checked; desenhar(); };
  $("#copiar").onclick = async () => {
    const outras = (await api("/api/empresas")).filter((x) => x.id !== e.id && x.modelo_id === e.modelo_id);
    if (!outras.length) return toast("Nenhuma outra empresa usa o mesmo modelo de DRE.", true);
    const m = modal(`<h2>Copiar associações</h2><div class="suave" style="margin-bottom:10px">As categorias são casadas pelo nome. Só preenche as que estão sem associação, a não ser que você marque a opção abaixo.</div>
      <label>De qual empresa <select id="cp-e">${outras.map((x) => `<option value="${x.id}">${esc(x.nome)}</option>`).join("")}</select></label>
      <label class="chk" style="margin-top:10px"><input type="checkbox" id="cp-s"> Substituir também as já associadas</label>
      <div class="linha" style="margin-top:14px"><button class="btn pri" id="cp-ok">Copiar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
    $("#cp-ok", m).onclick = (ev) => tentar(async () => {
      const r = await api(`/api/empresas/${e.id}/contas/copiar`, { method: "POST", body: { de_empresa_id: Number($("#cp-e", m).value), sobrescrever: $("#cp-s", m).checked } });
      m.remove(); toast(`${r.alteradas} associação(ões) copiada(s).`); carregar();
    }, ev.target);
  };
  await carregar();
}

async function consultarConta(c, e) {
  const p = periodo();
  const m = modal(`<div class="linha entre"><div><h2 style="margin:0">${esc(c.nome)}</h2><div class="suave peq">${ORIGEM[c.origem]} ${mesBR(p.inicio)} a ${mesBR(p.fim)} · ${c.origem === "BLING" ? "caixa e bancos (pagos e recebidos)" : "notas fiscais"}</div></div>
    <div class="linha">${c.origem === "BLING" && e ? '<button class="btn" id="cs-sync">Atualizar do Bling</button>' : ""}<button class="btn" data-fechar>Fechar</button></div></div>
    <div id="cs-corpo" style="margin-top:12px" class="suave">Carregando...</div>`);
  const carregar = async () => {
    const r = await api(`/api/contas/${c.id}/detalhe?inicio=${p.inicio}&fim=${p.fim}`);
    const corpo = $("#cs-corpo", m);
    if (!r.itens.length) { corpo.innerHTML = '<div class="vazio">Nenhum lançamento no período.</div>'; return; }
    if (r.tipo === "caixa") {
      corpo.innerHTML = `<div class="kpi"><div>Total<b class="${r.total < 0 ? "neg" : ""}">R$ ${brl(r.total)}</b></div><div>Lançamentos<b>${r.itens.length}</b></div></div>
      <div class="rolagem"><table><tr><th>Data</th><th>Conta</th><th>Contato</th><th>Descrição</th><th>Origem</th><th class="num">Valor</th></tr>
      ${r.itens.map((i) => `<tr><td>${dataBR(i.data)}</td><td class="peq">${esc(i.conta_financeira)}</td><td>${esc(i.contato)}</td>
        <td class="peq">${esc(i.descricao)}</td><td class="peq suave">${esc(i.origem)}</td><td class="num ${i.valor < 0 ? "neg" : ""}">${brl(i.valor)}</td></tr>`).join("")}</table></div>`;
    } else if (r.tipo === "icms") {
      corpo.innerHTML = `<div class="kpi"><div>ICMS TTD a recolher<b class="neg">R$ ${brl(r.total)}</b></div></div>
      <div class="suave peq" style="margin-bottom:8px">Apuração do ICMS no regime especial, lida da Domínio (soma das sub-apurações): débito das saídas − crédito presumido − demais créditos = saldo a recolher (é o que vai para a DRE).</div>
      <div class="rolagem"><table><tr><th>Mês</th><th class="num">Débito das saídas</th><th class="num">Crédito presumido</th><th class="num">Saldo a recolher</th></tr>
      ${r.itens.map((i) => `<tr><td>${mesBR(i.mes)}</td><td class="num">${brl(i.debito)}</td><td class="num">${brl(i.credito_presumido)}</td><td class="num"><b>${brl(i.saldo_recolher)}</b></td></tr>`).join("") || '<tr><td colspan="4" class="vazio">Sem apuração no período (leia a Domínio com o Agente 360 0.14.3 ou superior).</td></tr>'}</table></div>`;
    } else if (r.tipo === "pis") {
      const ap = r.fonte === "APURACAO";
      corpo.innerHTML = `<div class="kpi"><div>PIS/COFINS<b class="neg">R$ ${brl(r.total)}</b></div><div>Origem<b style="font-size:14px">${ap ? "Débito apurado na Domínio" : `Alíquota de ${brl4(r.aliquota)}%`}</b></div></div>
      <div class="suave peq" style="margin-bottom:8px">${ap ? "Total de débitos de PIS e de COFINS da apuração do mês na Domínio. Faturamento e devoluções aparecem só para comparação."
        : "Base = faturamento (vendas + serviços das notas da Domínio, sem canceladas) − devoluções de venda."} A origem fica no cadastro da empresa.</div>
      <div class="rolagem"><table><tr><th>Mês</th><th class="num">Faturamento</th><th class="num">Devoluções</th>${ap ? '<th class="num">PIS apurado</th><th class="num">COFINS apurada</th>' : '<th class="num">Base</th>'}<th class="num">PIS/COFINS</th><th class="num">% do faturamento</th></tr>
      ${r.itens.map((i) => `<tr><td>${mesBR(i.mes)}</td><td class="num">${brl(i.faturamento)}</td><td class="num">${brl(i.devolucoes)}</td>
        ${ap ? `<td class="num">${i.apurado ? brl(i.pis) : '<span class="badge b-aviso">sem apuração</span>'}</td><td class="num">${i.apurado ? brl(i.cofins) : ""}</td>` : `<td class="num">${brl(i.base)}</td>`}
        <td class="num"><b>${brl(i.valor)}</b></td><td class="num suave">${i.faturamento ? pct(i.valor / i.faturamento * 100) : ""}</td></tr>`).join("")}</table></div>`;
    } else if (r.tipo === "cmv") {
      corpo.innerHTML = `<div class="kpi"><div>CMV<b class="neg">R$ ${brl(r.total)}</b></div><div>Produtos<b>${r.itens.length}</b></div>
        ${r.sem_custo.produtos ? `<div style="border-color:#F1D9A6;background:var(--amarelo-cl)">Sem custo<b>${r.sem_custo.produtos}</b></div>` : ""}</div>
      <div class="suave peq" style="margin-bottom:8px">(Quantidade vendida − devolvida) × custo vigente em cada mês. Informe os custos na aba <a href="#/empresa/${e.id}/custos" data-fechar>Custo dos produtos</a>.</div>
      <div class="rolagem"><table><tr><th>Produto</th><th class="num">Vendida</th><th class="num">Devolvida</th><th class="num">Custo (fim do período)</th><th class="num">CMV</th></tr>
      ${r.itens.map((i) => `<tr><td>${esc(i.codigo)} · ${esc(i.descricao)}</td><td class="num">${qtdBR(i.qtd_vendida)}</td><td class="num">${qtdBR(i.qtd_devolvida)}</td>
        <td class="num">${i.custo == null ? '<span class="badge b-aviso">sem custo</span>' : brl4(i.custo)}${i.meses_sem_custo.length ? `<div class="peq" style="color:var(--amarelo)">sem custo em ${i.meses_sem_custo.map(mesBR).join(", ")}</div>` : ""}</td><td class="num">${brl(i.cmv)}</td></tr>`).join("")}</table></div>`;
    } else {
      const prods = r.produtos && r.produtos.length ? `<h3 style="margin-top:16px">Por produto</h3><div class="rolagem" style="max-height:40vh"><table><tr><th>Produto</th><th>Un</th><th class="num">Quantidade</th><th class="num">Valor dos itens</th></tr>
        ${r.produtos.map((p) => `<tr><td>${esc(p.codigo)} · ${esc(p.descricao)}</td><td>${esc(p.unidade)}</td><td class="num">${qtdBR(p.qtd)}</td><td class="num">${brl(p.valor)}</td></tr>`).join("")}</table></div>` : "";
      corpo.innerHTML = `<div class="kpi"><div>Total<b>R$ ${brl(r.total)}</b></div></div>
      <div class="rolagem" style="max-height:40vh"><table><tr><th>Mês</th><th>Origem</th><th>CFOP</th><th class="num">Notas</th><th class="num">Valor</th></tr>
      ${r.itens.map((i) => `<tr><td>${mesBR(i.mes)}</td><td>${i.origem}</td><td class="mono">${i.cfop ? String(i.cfop).replace(/^(\d)/, "$1.") : "—"}</td><td class="num">${i.qtd}</td><td class="num">${brl(i.valor)}</td></tr>`).join("")}</table></div>${prods}`;
    }
  };
  if ($("#cs-sync", m)) $("#cs-sync", m).onclick = (ev) => tentar(async () => {
    await api(`/api/empresas/${e.id}/bling/sincronizar`, { method: "POST", body: { inicio: `${p.inicio}-01`, fim: ultimoDia(p.fim) } });
    toast("Atualização iniciada; acompanhe na aba Conexões e consulte de novo ao terminar.");
  }, ev.target);
  tentar(carregar);
}

// ------------------------------------------------------------------ DRE
async function abaDre(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><label class="chk"><input type="checkbox" id="av" checked> Análise vertical</label><button class="btn" id="xls">Baixar Excel</button></div></div>
    <div id="dre-avisos" style="margin-top:12px"></div><div id="dre" style="margin-top:8px" class="suave">Carregando...</div></div>
    <div class="card" id="nao-assoc" style="display:none"></div>`;
  const abertas = new Set(), fechados = new Set();
  let r = null;
  const carregar = async () => {
    const p = periodo();
    r = await api(`/api/empresas/${e.id}/dre?inicio=${p.inicio}&fim=${p.fim}`);
    desenhar();
  };
  const desenhar = () => {
    const av = $("#av").checked;
    const fontes = [];
    if (!r.empresa.bling_sync_periodo) fontes.push("o Bling ainda não foi atualizado");
    if (!r.empresa.dominio_sync_periodo) fontes.push("a Domínio ainda não foi lida");
    $("#dre-avisos").innerHTML = (fontes.length ? `<div class="aviso">Atenção: ${fontes.join(" e ")} para esta empresa (aba Conexões).</div>` : "")
      + r.avisos.map((a) => `<div class="aviso">${esc(a)}</div>`).join("")
      + `<div class="suave peq">Bling pelo caixa (pagos e recebidos em ${esc(r.empresa.bling_sync_periodo || "—")}) · Domínio pelas notas fiscais (${esc(r.empresa.dominio_sync_periodo || "—")}) · Base da análise vertical: ${esc(r.base_av || "—")}. Clique num grupo para recolher ou abrir; numa conta, para ver de onde vêm os valores.</div>`;
    const cols = r.meses.length + 2 + (av ? 1 : 0);
    const cel = (v) => `<td class="num ${v < 0 ? "neg" : ""}">${v ? brl(v) : '<span class="suave">–</span>'}</td>`;
    let html = `<div class="rolagem"><table class="dre"><tr><th>Linha</th><th>Origem</th>${r.meses.map((m) => `<th class="num">${mesBR(m)}</th>`).join("")}<th class="num">Total</th>${av ? '<th class="num">AV</th>' : ""}</tr>`;
    for (const ln of r.linhas) {
      if (ln.tipo === "CONTA" && fechados.has(ln.pai_id)) continue;
      const temComp = ln.composicao.length > 0;
      const seta = ln.tipo === "GRUPO" ? (fechados.has(ln.id) ? "▸ " : "▾ ") : temComp ? (abertas.has(ln.id) ? "▾ " : "▸ ") : "";
      const cls = ln.tipo === "GRUPO" ? "grupo" : ln.tipo === "TOTAL" ? "destaque" : "conta";
      html += `<tr class="${cls}" data-l="${ln.id}" data-t="${ln.tipo}"><td class="${ln.tipo === "GRUPO" || temComp ? "clicavel" : ""}">${seta}${esc(ln.nome)}</td>
        ${ln.valores.map(cel).join("")}${cel(ln.total)}${av ? `<td class="num suave">${pct(ln.av_total)}</td>` : ""}</tr>`;
      if (ln.tipo === "CONTA" && abertas.has(ln.id)) for (const c of ln.composicao) {
        html += `<tr class="comp"><td>${c.origem === "BLING" ? "Bling" : "Domínio"} · ${esc(c.descricao)}</td>${c.valores.map(cel).join("")}${cel(c.total)}${av ? "<td></td>" : ""}</tr>`;
      }
    }
    $("#dre").innerHTML = html + "</table></div>";
    $("#dre").classList.remove("suave");
    $$("#dre tr[data-l] td.clicavel").forEach((td) => td.onclick = () => {
      const id = Number(td.parentElement.dataset.l);
      const conj = td.parentElement.dataset.t === "GRUPO" ? fechados : abertas;
      if (conj.has(id)) conj.delete(id); else conj.add(id);
      desenhar();
    });
    const na = $("#nao-assoc");
    if (r.nao_associadas.length) {
      na.style.display = "";
      na.innerHTML = `<h2>Contas com valor no período que não entram na DRE</h2>
        <div class="suave peq" style="margin-bottom:8px">Associe na aba <a href="#/empresa/${e.id}/associacao">Associação de contas</a> ou deixe de fora de propósito (ex.: recebimentos de vendas no Bling, quando o faturamento vem da Domínio).</div>
        <table><tr><th>Origem</th><th>Conta</th><th>Natureza</th><th class="num">Total</th></tr>${r.nao_associadas.map((c) => `<tr><td>${ORIGEM[c.origem]}</td><td>${esc(c.descricao)}</td><td class="peq">${TIPO[c.natureza] || ""}</td><td class="num">${brl(c.total)}</td></tr>`).join("")}</table>`;
    } else na.style.display = "none";
  };
  $("#av").onchange = () => r && desenhar();
  $("#xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/dre.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  await tentar(carregar);
}


// ------------------------------------------------------------------ fluxo de caixa realizado
async function abaFluxo(e) {
  const st = { zeros: false, organizar: false, fechados: new Set(), contasAbertas: false };
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><label class="chk"><input type="checkbox" id="fx-zeros"> Categorias sem movimento</label>
      <button class="btn" id="fx-org">Organizar ordem</button><button class="btn" id="fx-xls">Baixar Excel</button></div></div>
    <div id="fx-info" style="margin-top:12px"></div><div id="fx" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/fluxo?inicio=${p.inicio}&fim=${p.fim}`); desenhar(); };
  const salvarOrdem = (itens) => tentar(async () => { await api(`/api/empresas/${e.id}/fluxo/ordem`, { method: "PUT", body: { itens } }); await carregar(); });
  const irmaos = (ln) => r.linhas.filter((x) => x.tipo === "CATEGORIA" && x.secao === ln.secao && (x.pai || null) === (ln.pai || null) && x.nivel === ln.nivel);
  const desenhar = () => {
    $("#fx-info").innerHTML = (r.empresa.bling_sync_periodo ? "" : `<div class="aviso">O Bling ainda não foi atualizado para esta empresa (aba Conexões).</div>`)
      + r.avisos.map((a) => `<div class="aviso">${esc(a)}</div>`).join("")
      + `<div class="suave peq">Fiel ao Caixa e Bancos do Bling: categorias e hierarquia do Bling, saldos pela soma de todos os lançamentos de cada conta.
        Clique numa categoria para ver os lançamentos; nas categorias-pai, use ▾ para recolher. ${st.organizar ? "<b>Modo organizar:</b> setas mudam a ordem entre categorias do mesmo nível; a caixa muda a seção (Entradas/Saídas)." : ""}</div>`;
    const n = r.meses.length;
    const cel = (v) => `<td class="num ${v < 0 ? "neg" : ""}">${Math.abs(v) > 0.004 ? brl(v) : '<span class="suave">–</span>'}</td>`;
    const escondido = (ln) => {  // filho de categoria recolhida
      let p = ln.pai;
      while (p) { if (st.fechados.has(p)) return true; const pai = r.linhas.find((x) => x.tipo === "CATEGORIA" && x.codigo === p); p = pai && pai.pai; }
      return false;
    };
    let h = `<div class="rolagem"><table class="dre fx"><tr><th>Fluxo de caixa realizado</th>${r.meses.map((m) => `<th class="num">${mesBR(m)}</th>`).join("")}<th class="num">Total</th></tr>`;
    r.linhas.forEach((ln, i) => {
      if (ln.tipo === "CATEGORIA" && !st.zeros && !st.organizar && !ln.tem_mov) return;
      if (ln.tipo === "CATEGORIA" && escondido(ln)) return;
      if ((ln.tipo === "SALDO_CONTA_INI" || ln.tipo === "SALDO_CONTA_FIM") && !st.contasAbertas) return;
      const pad = 12 + ln.nivel * 18;
      let nome = esc(ln.nome), cls = "conta", extra = "";
      if (ln.tipo === "SALDO_INI" || ln.tipo === "SALDO_FIM") { cls = "destaque"; nome = `<span class="fx-contas clicavel">${st.contasAbertas ? "▾" : "▸"} ${nome}</span>`; }
      else if (ln.tipo === "SALDO_CONTA_INI" || ln.tipo === "SALDO_CONTA_FIM") cls = "comp";
      else if (ln.tipo === "SECAO") cls = "grupo";
      else if (ln.tipo === "VARIACAO") cls = "destaque";
      else if (ln.tipo === "CATEGORIA") {
        const seta = ln.filhos ? `<span class="fx-tog clicavel" data-c="${esc(ln.codigo)}">${st.fechados.has(ln.codigo) ? "▸" : "▾"}</span> ` : "";
        nome = `${seta}<span class="fx-cat clicavel" data-i="${i}">${nome}</span>${ln.ativa ? "" : ' <span class="badge">inativa</span>'}`;
        if (ln.nivel === 1) cls = "fx-raiz";
        if (st.organizar) {
          const irs = irmaos(ln), k = irs.indexOf(ln);
          extra = `<span style="white-space:nowrap;margin-right:6px"><button class="btn peq fx-sobe" data-i="${i}" ${k === 0 ? "disabled" : ""}>↑</button><button class="btn peq fx-desce" data-i="${i}" ${k === irs.length - 1 ? "disabled" : ""}>↓</button>
            ${ln.nivel === 1 ? `<select class="fx-sec" data-i="${i}"><option value="ENTRADAS" ${ln.secao === "ENTRADAS" ? "selected" : ""}>Entradas</option><option value="SAIDAS" ${ln.secao === "SAIDAS" ? "selected" : ""}>Saídas</option></select>` : ""}</span>`;
        }
      }
      const tot = ln.tipo.startsWith("SALDO") ? `<td class="num ${ln.total < 0 ? "neg" : ""}" title="${ln.tipo.includes("INI") ? "Saldo no início do período" : "Saldo no fim do período"}">${brl(ln.total)}</td>` : cel(ln.total);
      h += `<tr class="${cls}"><td style="padding-left:${pad}px;${st.organizar ? "min-width:420px" : ""}">${extra}${nome}</td>${ln.valores.map(cel).join("")}${tot}</tr>`;
    });
    $("#fx").innerHTML = h + "</table></div>";
    $("#fx").classList.remove("suave");
    $$("#fx .fx-contas").forEach((x) => x.onclick = () => { st.contasAbertas = !st.contasAbertas; desenhar(); });
    $$("#fx .fx-tog").forEach((x) => x.onclick = () => { const c = x.dataset.c; if (st.fechados.has(c)) st.fechados.delete(c); else st.fechados.add(c); desenhar(); });
    $$("#fx .fx-cat").forEach((x) => x.onclick = () => { const ln = r.linhas[Number(x.dataset.i)]; consultarConta({ id: ln.conta_id, nome: ln.nome, origem: "BLING" }, e); });
    const mover = (i, d) => {
      const ln = r.linhas[i], irs = irmaos(ln), k = irs.indexOf(ln), j = k + d;
      if (j < 0 || j >= irs.length) return;
      [irs[k], irs[j]] = [irs[j], irs[k]];
      salvarOrdem(irs.map((x, o) => ({ conta_id: x.conta_id, ordem: (o + 1) * 10 })));
    };
    $$("#fx .fx-sobe").forEach((b) => b.onclick = () => mover(Number(b.dataset.i), -1));
    $$("#fx .fx-desce").forEach((b) => b.onclick = () => mover(Number(b.dataset.i), 1));
    $$("#fx .fx-sec").forEach((sel) => sel.onchange = () => { const ln = r.linhas[Number(sel.dataset.i)]; salvarOrdem([{ conta_id: ln.conta_id, secao: sel.value, ordem: 9999 }]); });
  };
  $("#fx-zeros").onchange = (x) => { st.zeros = x.target.checked; desenhar(); };
  $("#fx-org").onclick = () => { st.organizar = !st.organizar; $("#fx-org").textContent = st.organizar ? "Concluir organização" : "Organizar ordem"; $("#fx-org").classList.toggle("pri", st.organizar); desenhar(); };
  $("#fx-xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/fluxo.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  await tentar(carregar);
}

// ------------------------------------------------------------------ custo dos produtos (CMV)
async function abaCustos(e) {
  const filtros = { q: "", sem: false };
  let vig = sessionStorage.getItem(`ib_vig_${e.id}`) || periodo().inicio;
  $("#aba").innerHTML = `<div class="card">
    <div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
      <div class="linha" style="align-items:flex-end"><label>Custos a partir de <input type="month" id="cx-vig" value="${vig}"></label>
      <button class="btn" id="cx-baixar">Baixar planilha</button><label class="btn" style="flex-direction:row">Importar planilha<input type="file" id="cx-imp" accept=".xlsx" hidden></label></div></div>
    <div class="info peq" style="margin-top:12px">CMV de cada mês = (quantidade vendida − devolvida) × <b>custo vigente naquele mês</b>. Cada custo vale a partir do mês informado até o próximo custo do produto.
      Escolha o mês em <b>Custos a partir de</b> e digite os custos; o que você digitar vale desse mês em diante. Para vários produtos, use a planilha (coluna Vigência). O botão <b>Histórico</b> mostra e apaga vigências.</div>
    <div id="cx-kpi" class="kpi"></div>
    <div class="linha" style="margin-bottom:10px"><input id="cx-q" placeholder="Buscar produto..." style="flex:1;min-width:180px">
      <label class="chk"><input type="checkbox" id="cx-sem"> Só com mês sem custo</label></div>
    <div class="rolagem"><table id="cx-tab"></table></div></div>
    <div class="card" id="cx-conf"></div>`;
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/produtos?inicio=${p.inicio}&fim=${p.fim}&vigencia=${vig}`); desenhar(); };
  const desenhar = () => {
    $("#cx-kpi").innerHTML = `<div>Produtos<b>${r.itens.length}</b></div><div>Faturamento dos itens<b>R$ ${brl(r.totais.valor_vendido)}</b></div>
      <div>CMV no período<b>R$ ${brl(r.totais.cmv)}</b></div>
      <div style="${r.sem_custo.produtos ? "border-color:#F1D9A6;background:var(--amarelo-cl)" : ""}">Vendidos sem custo<b>${r.sem_custo.produtos}</b><span class="peq suave">R$ ${brl(r.sem_custo.faturamento)}</span></div>`;
    const cf = r.conferencia || [];
    const tn = cf.reduce((a, x) => a + x.notas, 0), ti = cf.reduce((a, x) => a + x.itens, 0);
    $("#cx-conf").innerHTML = cf.length ? `<h2>Conferência: notas × itens (vendas)</h2>
      <div class="suave peq" style="margin-bottom:8px"><b>Valor das notas</b> = valor contábil das notas de venda (é o que vai para a DRE). <b>Valor dos itens</b> = soma do valor dos produtos nos itens (base desta aba).
        Diferença positiva costuma ser desconto na nota ou nota cancelada com itens; negativa, frete/IPI/ST somados na nota.</div>
      <div class="rolagem" style="max-height:none"><table><tr><th>Mês</th><th class="num">Notas</th><th class="num">Valor das notas</th><th class="num">Valor dos itens</th><th class="num">Diferença</th><th class="num">%</th></tr>
      ${cf.map((x) => `<tr><td>${mesBR(x.mes)}</td><td class="num">${x.qtd_notas}</td><td class="num">${brl(x.notas)}</td><td class="num">${brl(x.itens)}</td>
        <td class="num ${Math.abs(x.diferenca) > 0.01 ? (x.diferenca > 0 ? "" : "neg") : "suave"}">${brl(x.diferenca)}</td><td class="num suave">${x.notas ? pct(x.diferenca / x.notas * 100) : ""}</td></tr>`).join("")}
      <tr class="destaque" style="font-weight:700"><td>Total</td><td></td><td class="num">${brl(tn)}</td><td class="num">${brl(ti)}</td><td class="num">${brl(ti - tn)}</td><td class="num">${tn ? pct((ti - tn) / tn * 100) : ""}</td></tr></table></div>` : "";
    const q = filtros.q.toLowerCase();
    const lin = r.itens.filter((i) => (!filtros.sem || i.meses_sem_custo.length) && (!q || `${i.codigo} ${i.descricao}`.toLowerCase().includes(q)));
    if (!r.itens.length) { $("#cx-tab").innerHTML = `<tr><td class="vazio">Nenhum produto ainda. Leia a Domínio na aba Conexões (precisa do Agente 360 na versão 0.14.0 ou superior).</td></tr>`; return; }
    $("#cx-tab").innerHTML = `<tr><th>Código</th><th style="min-width:240px">Descrição</th><th>Un</th><th class="num">Qtd vendida</th><th class="num">Qtd devolvida</th><th class="num">Faturamento</th><th class="num">Preço médio</th>
      <th class="num" style="width:170px">Custo a partir de ${mesBR(vig)}</th><th class="num">CMV</th><th class="num">Margem</th><th></th></tr>`
      + lin.slice(0, 1500).map((i) => {
        const pm = i.qtd_vendida ? i.valor_vendido / i.qtd_vendida : null;
        const herdado = i.custo != null && !i.custo_proprio_mes;
        return `<tr data-id="${i.id}"><td class="mono">${esc(i.codigo)}</td><td>${esc(i.descricao)}${i.meses_sem_custo.length ? `<br><span class="badge b-aviso" title="${i.meses_sem_custo.map(mesBR).join(", ")}">sem custo em ${i.meses_sem_custo.length} mês(es)</span>` : ""}</td><td>${esc(i.unidade)}</td>
          <td class="num">${qtdBR(i.qtd_vendida)}</td><td class="num">${i.qtd_devolvida ? qtdBR(i.qtd_devolvida) : ""}</td><td class="num">${brl(i.valor_vendido)}</td>
          <td class="num">${pm == null ? "" : brl(pm)}</td>
          <td class="num"><input class="cx-custo" inputmode="decimal" style="width:120px;text-align:right;${herdado ? "color:var(--suave)" : ""}" value="${i.custo == null ? "" : brl4(i.custo)}" placeholder="informar">
            ${herdado ? `<div class="peq suave">vigente desde ${mesBR(i.custo_desde)}</div>` : ""}</td>
          <td class="num">${i.cmv ? brl(i.cmv) : ""}</td><td class="num ${i.margem != null && i.margem < 0 ? "neg" : ""}">${i.margem == null ? "" : pct(i.margem)}</td>
          <td><button class="btn peq cx-hist">Histórico${i.vigencias > 1 ? ` (${i.vigencias})` : ""}</button></td></tr>`;
      }).join("") + (lin.length > 1500 ? `<tr><td colspan="11" class="suave">Mostrando 1.500 de ${lin.length}. Use a busca ou a planilha.</td></tr>` : "");
    $$("#cx-tab tr[data-id]").forEach((tr) => {
      const i = r.itens.find((x) => x.id === Number(tr.dataset.id));
      const inp = $(".cx-custo", tr);
      const original = inp.value;
      const salvar = () => tentar(async () => {
        const novo = inp.value.trim();
        if (novo === original) return;
        if (!novo && !i.custo_proprio_mes) { inp.value = original; return; }
        await api(`/api/produtos/${i.id}`, { method: "PUT", body: { custo: novo || null, vigencia: vig } });
        tr.style.background = "#E3F5EF";
        await carregar();
      });
      inp.addEventListener("change", salvar);
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); const prox = tr.nextElementSibling && $(".cx-custo", tr.nextElementSibling); inp.blur(); if (prox) prox.focus(); }
      });
      $(".cx-hist", tr).onclick = () => historicoCusto(i, () => carregar());
    });
  };
  $("#cx-vig").onchange = (x) => { if (!x.target.value) return; vig = x.target.value; sessionStorage.setItem(`ib_vig_${e.id}`, vig); tentar(carregar); };
  $("#cx-q").oninput = (x) => { filtros.q = x.target.value; desenhar(); };
  $("#cx-sem").onchange = (x) => { filtros.sem = x.target.checked; desenhar(); };
  $("#cx-baixar").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/produtos.xlsx?inicio=${p.inicio}&fim=${p.fim}&vigencia=${vig}`; };
  $("#cx-imp").onchange = (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => tentar(async () => {
      const b64 = rd.result.split(",")[1];
      const res = await api(`/api/empresas/${e.id}/produtos/importar`, { method: "POST", body: { arquivo: b64, vigencia: vig } });
      toast(`${res.atualizados} custo(s) gravado(s)` + (res.meses.length ? ` (a partir de ${res.meses.map(mesBR).join(", ")})` : "") + "."
        + (res.nao_encontrados.length ? ` Não encontrados: ${res.nao_encontrados.slice(0, 5).join(", ")}...` : ""));
      ev.target.value = ""; await carregar();
    });
    rd.readAsDataURL(f);
  };
  await tentar(carregar);
}

async function historicoCusto(i, aoMudar) {
  const m = modal(`<div class="linha entre"><div><h2 style="margin:0">${esc(i.codigo)} · ${esc(i.descricao)}</h2><div class="suave peq">Custos por vigência — cada um vale do mês indicado até o próximo.</div></div><button class="btn" data-fechar>Fechar</button></div>
    <div class="linha" style="margin:14px 0;align-items:flex-end"><label>A partir de <input type="month" id="h-mes" value="${periodo().inicio}"></label>
      <label>Custo unitário <input id="h-custo" inputmode="decimal" style="width:130px"></label><button class="btn pri" id="h-add">Gravar</button></div>
    <div id="h-lista" class="suave">Carregando...</div>`, true);
  const carregar = async () => {
    const h = await api(`/api/produtos/${i.id}/custos`);
    $("#h-lista", m).innerHTML = h.custos.length ? `<table><tr><th>A partir de</th><th class="num">Custo</th><th>Lançado por</th><th></th></tr>${h.custos.map((c) => `<tr>
      <td>${mesBR(c.mes_inicio === "2000-01" ? "" : c.mes_inicio) || "início"}</td><td class="num">${brl4(c.custo)}</td><td class="peq suave">${esc(c.criado_por)} · ${dataHora(c.criado_em)}</td>
      <td style="text-align:right"><button class="btn peq perigo" data-id="${c.id}">Apagar</button></td></tr>`).join("")}</table>` : "Nenhum custo informado.";
    $("#h-lista", m).classList.remove("suave");
    $$("#h-lista button[data-id]", m).forEach((b) => b.onclick = () => tentar(async () => {
      await api(`/api/produtos/${i.id}/custos/${b.dataset.id}`, { method: "DELETE" }); await carregar(); aoMudar();
    }, b));
  };
  $("#h-add", m).onclick = (ev) => tentar(async () => {
    if (!$("#h-custo", m).value.trim()) return toast("Informe o custo.", true);
    await api(`/api/produtos/${i.id}`, { method: "PUT", body: { custo: $("#h-custo", m).value, vigencia: $("#h-mes", m).value } });
    $("#h-custo", m).value = ""; await carregar(); aoMudar();
  }, ev.target);
  await tentar(carregar);
}

// ------------------------------------------------------------------ modelos de DRE
async function telaModelos() {
  casca("modelos", `<div class="topo"><div><h1>Modelos de DRE</h1><div class="suave">A estrutura da DRE: linhas que recebem contas, totais e títulos. Cada empresa usa um modelo.</div></div>
    <button class="btn pri" id="novo">+ Novo modelo</button></div><div id="lista"></div>`);
  const ms = await api("/api/modelos");
  $("#lista").innerHTML = `<div class="card"><table><tr><th>Modelo</th><th>Linhas</th><th>Empresas usando</th><th></th></tr>${ms.map((m) => `<tr>
    <td><a href="#/modelo/${m.id}"><b>${esc(m.nome)}</b></a><div class="suave peq">${esc(m.descricao)}</div></td><td>${m.linhas.length}</td><td>${m.empresas}</td>
    <td style="text-align:right"><a class="btn peq" href="#/modelo/${m.id}">Editar</a> <button class="btn peq dup" data-id="${m.id}" data-nome="${esc(m.nome)}">Duplicar</button></td></tr>`).join("")}</table></div>`;
  const novo = (copiar, nome) => tentar(async () => {
    const n = prompt("Nome do novo modelo:", copiar ? `${nome} (cópia)` : "Meu modelo de DRE");
    if (!n) return;
    const m = await api("/api/modelos", { method: "POST", body: { nome: n, copiar_de: copiar || null } });
    location.hash = `#/modelo/${m.id}`;
  });
  $("#novo").onclick = () => novo(null);
  $$(".dup").forEach((b) => b.onclick = () => novo(Number(b.dataset.id), b.dataset.nome));
}

function codigoDe(nome, existentes) {
  let base = (nome || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\([^)]*\)/g, " ")
    .replace(/[^A-Z0-9]+/g, " ").trim().split(" ").filter((w) => w.length > 3 || /\d/.test(w)).slice(0, 3)
    .map((w, i, a) => (a.length === 1 ? w.slice(0, 12) : w.slice(0, 5))).join("_") || "LINHA";
  let c = base, n = 2;
  while (existentes.has(c)) c = `${base}_${n++}`;
  return c;
}

async function telaModelo(id) {
  const m = await api(`/api/modelos/${id}`);
  casca("modelos", `<div class="topo"><div><a href="#/modelos" class="peq">← Modelos</a><h1>Editar modelo</h1></div>
    <div class="linha">${EU.perfil === "ADMIN" ? '<button class="btn perigo" id="m-del">Excluir</button>' : ""}<button class="btn" id="m-novo">+ Novo</button><button class="btn" id="m-salvar" title="Normalmente não é preciso: tudo grava sozinho">Salvar agora</button></div></div>
    <div class="card"><div class="form" style="grid-template-columns:1fr 2fr"><label>Nome <input id="m-nome" value="${esc(m.nome)}"></label><label>Descrição <input id="m-desc" value="${esc(m.descricao)}"></label></div></div>
    <div class="info peq">A DRE é feita de <b>grupos</b> (o total do grupo é a soma automática das contas dele), <b>contas</b> (sempre dentro de um grupo; recebem as categorias do Bling e da Domínio) e <b>resultados</b> (fórmula com os grupos e resultados de cima, ex.: <span class="mono">RB + DED</span>).
      Clique em <b>+ Novo</b> para criar; a conta nova entra no fim do grupo escolhido. As setas mudam a posição dentro do grupo. Marque <b>AV</b> na linha que vale 100% na análise vertical.
      <b>Tudo é gravado automaticamente</b> (veja o aviso "✓ Salvo" no fim da página).${m.empresas ? ` Este modelo é usado por ${m.empresas} empresa(s): excluir uma conta apaga as associações dela.` : ""}</div>
    <div class="card"><div class="rolagem" style="max-height:none"><table class="editor" id="ed"></table></div>
    <div class="linha" style="margin-top:12px"><button class="btn" id="m-novo2">+ Novo</button><span class="peq" id="m-sujo" style="font-weight:600"></span></div></div>`);
  const L = m.linhas.map((x) => ({ ...x }));
  let sujo = false, timer = null, salvando = null;
  const status = (t, cor) => { const el = $("#m-sujo"); if (el) { el.textContent = t; el.style.color = cor || ""; } };
  const salvar = async () => {
    clearTimeout(timer);
    if (salvando) await salvando.catch(() => {});
    salvando = (async () => {
      status("Salvando...");
      const r = await api(`/api/modelos/${id}`, { method: "PUT", body: { nome: $("#m-nome").value, descricao: $("#m-desc").value, linhas: L } });
      const porCod = new Map(r.linhas.map((x) => [x.codigo, x.id]));
      L.forEach((x) => { if (porCod.has(x.codigo)) x.id = porCod.get(x.codigo); });
      sujo = false; status("✓ Salvo automaticamente", "var(--verde)");
    })();
    try { await salvando; } catch (e) { status(`Não salvo: ${e.message}`, "var(--vermelho)"); throw e; } finally { salvando = null; }
  };
  const marcar = (espera = 600) => {  // toda alteração grava sozinha
    sujo = true; status("Alterações não salvas...");
    clearTimeout(timer);
    timer = setTimeout(() => salvar().catch(() => {}), espera);
  };
  const editando = () => { sujo = true; clearTimeout(timer); status("Alterações não salvas..."); };
  const topo = () => L.filter((x) => x.tipo !== "CONTA");
  const filhos = (g) => L.filter((x) => x.tipo === "CONTA" && x.pai_codigo === g);
  const reordenar = (tops) => {  // reconstrói a lista: cada grupo seguido das suas contas
    const nova = [];
    for (const t of tops) { nova.push(t); if (t.tipo === "GRUPO") nova.push(...filhos(t.codigo)); }
    L.splice(0, L.length, ...nova);
  };
  const tirarDaFormula = (cod) => {
    for (const t of L) if (t.tipo === "TOTAL" && t.formula) {
      t.formula = t.formula.replace(new RegExp(`\\s*[+-]?\\s*\\b${cod}\\b`, "g"), "").replace(/^\s*\+\s*/, "").trim();
    }
  };
  const renomear = (de, para) => {
    for (const x of L) {
      if (x.pai_codigo === de) x.pai_codigo = para;
      if (x.tipo === "TOTAL" && x.formula) x.formula = x.formula.replace(new RegExp(`\\b${de}\\b`, "g"), para);
    }
  };
  const sinalSel = (x) => `<select class="f-sinal"><option value="0" ${!x.sinal ? "selected" : ""}>Automático</option><option value="1" ${x.sinal === 1 ? "selected" : ""}>Sempre soma (+)</option><option value="-1" ${x.sinal === -1 ? "selected" : ""}>Sempre subtrai (−)</option></select>`;
  const desenhar = () => {
    const grupos = topo().filter((x) => x.tipo === "GRUPO");
    let h = `<tr><th style="width:84px"></th><th style="width:130px">Código</th><th>Nome</th><th style="width:240px">Cálculo</th><th style="width:40px">AV</th><th style="width:220px">Grupo</th></tr>`;
    for (const t of topo()) {
      const i = L.indexOf(t);
      if (t.tipo === "GRUPO") {
        const fs = filhos(t.codigo);
        h += `<tr class="g-linha" data-i="${i}" style="background:#EEF3F9">
          <td style="white-space:nowrap"><button class="btn peq t-sobe" title="Subir o grupo">↑</button><button class="btn peq t-desce" title="Descer o grupo">↓</button></td>
          <td><input class="mono f-cod" value="${esc(t.codigo)}"></td><td><input class="f-nome" value="${esc(t.nome)}" style="font-weight:700;color:var(--azul)"></td>
          <td class="peq suave">Grupo · soma automática de ${fs.length} conta(s)</td>
          <td style="text-align:center"><input type="radio" name="av" class="f-av" ${t.base_av ? "checked" : ""}></td>
          <td style="white-space:nowrap"><button class="btn peq g-add">+ Conta</button><button class="btn peq perigo del" title="Excluir grupo">✕</button></td></tr>`;
        fs.forEach((c, k) => {
          h += `<tr data-i="${L.indexOf(c)}">
            <td style="white-space:nowrap;padding-left:18px"><button class="btn peq c-sobe" ${k === 0 ? "disabled" : ""}>↑</button><button class="btn peq c-desce" ${k === fs.length - 1 ? "disabled" : ""}>↓</button></td>
            <td><input class="mono f-cod" value="${esc(c.codigo)}"></td><td style="padding-left:22px"><input class="f-nome" value="${esc(c.nome)}"></td>
            <td>${sinalSel(c)}</td><td></td>
            <td style="white-space:nowrap"><select class="c-grupo" title="Mover para outro grupo" style="width:170px">${grupos.map((g) => `<option value="${esc(g.codigo)}" ${g.codigo === c.pai_codigo ? "selected" : ""}>${esc(g.nome)}</option>`).join("")}</select><button class="btn peq perigo del" title="Excluir conta">✕</button></td></tr>`;
        });
        if (!fs.length) h += `<tr><td></td><td colspan="5" class="suave peq" style="padding-left:30px">Grupo sem contas — clique em + Conta.</td></tr>`;
      } else {
        h += `<tr class="TOTAL" data-i="${i}">
          <td style="white-space:nowrap"><button class="btn peq t-sobe">↑</button><button class="btn peq t-desce">↓</button></td>
          <td><input class="mono f-cod" value="${esc(t.codigo)}"></td><td><input class="f-nome" value="${esc(t.nome)}" style="font-weight:700"></td>
          <td><input class="mono f-form" value="${esc(t.formula)}" placeholder="RB + DED"></td>
          <td style="text-align:center"><input type="radio" name="av" class="f-av" ${t.base_av ? "checked" : ""}></td>
          <td><button class="btn peq perigo del" title="Excluir resultado">✕</button></td></tr>`;
      }
    }
    $("#ed").innerHTML = h;
    $$("#ed tr[data-i]").forEach((tr) => {
      const x = L[Number(tr.dataset.i)];
      const cod = $(".f-cod", tr);
      cod.onchange = () => {
        const novo = cod.value.toUpperCase().replace(/[^A-Z0-9_]/g, "");
        if (!novo || (novo !== x.codigo && L.some((y) => y.codigo === novo))) { toast("Código vazio ou repetido.", true); cod.value = x.codigo; return; }
        renomear(x.codigo, novo); x.codigo = novo; marcar(); desenhar();
      };
      $(".f-nome", tr).oninput = (ev) => { x.nome = ev.target.value; editando(); };
      $(".f-nome", tr).onchange = () => marcar(0);
      if ($(".f-sinal", tr)) $(".f-sinal", tr).onchange = (ev) => { x.sinal = Number(ev.target.value); marcar(); };
      if ($(".f-form", tr)) { $(".f-form", tr).oninput = (ev) => { x.formula = ev.target.value.toUpperCase(); editando(); }; $(".f-form", tr).onchange = () => marcar(0); }
      if ($(".f-av", tr)) $(".f-av", tr).onchange = () => { L.forEach((y) => { y.base_av = false; }); x.base_av = true; marcar(); };
      const moverTopo = (d) => { const ts = topo(); const k = ts.indexOf(x); const j = k + d; if (j < 0 || j >= ts.length) return; [ts[k], ts[j]] = [ts[j], ts[k]]; reordenar(ts); marcar(); desenhar(); };
      if ($(".t-sobe", tr)) { $(".t-sobe", tr).onclick = () => moverTopo(-1); $(".t-desce", tr).onclick = () => moverTopo(1); }
      const moverConta = (d) => {
        const fs = filhos(x.pai_codigo); const k = fs.indexOf(x); const y = fs[k + d]; if (!y) return;
        const a = L.indexOf(x), b = L.indexOf(y); [L[a], L[b]] = [L[b], L[a]]; marcar(); desenhar();
      };
      if ($(".c-sobe", tr)) { $(".c-sobe", tr).onclick = () => moverConta(-1); $(".c-desce", tr).onclick = () => moverConta(1); }
      if ($(".c-grupo", tr)) $(".c-grupo", tr).onchange = (ev) => { L.splice(L.indexOf(x), 1); x.pai_codigo = ev.target.value; L.push(x); reordenar(topo()); marcar(); desenhar(); };
      if ($(".g-add", tr)) $(".g-add", tr).onclick = () => novo("CONTA", x.codigo);
      $(".del", tr).onclick = () => {
        if (x.tipo === "GRUPO") {
          const fs = filhos(x.codigo);
          if (!confirm(`Excluir o grupo ${x.nome}${fs.length ? ` e as ${fs.length} conta(s) dele` : ""}? As associações dessas contas serão perdidas ao salvar.`)) return;
          fs.forEach((c) => L.splice(L.indexOf(c), 1));
        } else if (!confirm(`Excluir ${x.nome}?`)) return;
        L.splice(L.indexOf(x), 1); tirarDaFormula(x.codigo); marcar(); desenhar();
      };
    });
  };
  const formulaSugerida = (pos) => {  // resultado anterior + grupos entre ele e a posição
    const ts = topo().slice(0, pos + 1), termos = [];
    for (let k = ts.length - 1; k >= 0; k--) { termos.unshift(ts[k].codigo); if (ts[k].tipo === "TOTAL") break; }
    return termos.join(" + ");
  };
  const novo = (tipoIni, grupoIni) => {
    const ts = topo(), grupos = ts.filter((x) => x.tipo === "GRUPO");
    const md = modal(`<h2>Criar</h2>
      <div class="linha" style="margin-bottom:12px"><label class="chk"><input type="radio" name="n-tipo" value="CONTA"> Conta</label>
        <label class="chk"><input type="radio" name="n-tipo" value="GRUPO"> Grupo</label><label class="chk"><input type="radio" name="n-tipo" value="TOTAL"> Resultado (fórmula)</label></div>
      <div class="form" style="grid-template-columns:1fr">
        <label id="n-l-grupo">Em qual grupo? <select id="n-grupo">${grupos.map((g) => `<option value="${esc(g.codigo)}">${esc(g.nome)}</option>`).join("")}</select></label>
        <label>Nome <input id="n-nome" placeholder="Ex.: Marketing digital"></label>
        <label>Código <input id="n-cod" class="mono" placeholder="gerado pelo nome"></label>
        <label id="n-l-pos">Posição: depois de <select id="n-pos">${ts.map((t, k) => `<option value="${k}" ${k === ts.length - 1 ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></label>
        <label id="n-l-res" class="chk"><input type="checkbox" id="n-res" checked> <span id="n-res-txt"></span></label>
        <label id="n-l-form">Fórmula <input id="n-form" class="mono"></label>
      </div>
      <div class="linha" style="margin-top:14px"><button class="btn pri" id="n-ok">Criar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
    const tipo = () => ($("input[name=n-tipo]:checked", md) || {}).value;
    const proxResultado = (pos) => ts.slice(pos + 1).find((t) => t.tipo === "TOTAL");
    const atualizar = () => {
      const t = tipo();
      $("#n-l-grupo", md).style.display = t === "CONTA" ? "" : "none";
      $("#n-l-pos", md).style.display = t && t !== "CONTA" ? "" : "none";
      const pr = proxResultado(Number($("#n-pos", md).value));
      $("#n-l-res", md).style.display = t === "GRUPO" && pr ? "" : "none";
      if (pr) $("#n-res-txt", md).textContent = `Somar este grupo em "${pr.nome}" (fórmula ${pr.formula} + novo)`;
      $("#n-l-form", md).style.display = t === "TOTAL" ? "" : "none";
      if (t === "TOTAL" && !$("#n-form", md).dataset.mexeu) $("#n-form", md).value = formulaSugerida(Number($("#n-pos", md).value));
    };
    $$("input[name=n-tipo]", md).forEach((r) => { r.onchange = atualizar; if (r.value === tipoIni) r.checked = true; });
    if (grupoIni) $("#n-grupo", md).value = grupoIni;
    $("#n-pos", md).onchange = atualizar;
    $("#n-form", md).oninput = (ev) => { ev.target.dataset.mexeu = "1"; };
    $("#n-nome", md).oninput = () => { if (!$("#n-cod", md).dataset.mexeu) $("#n-cod", md).value = codigoDe($("#n-nome", md).value, new Set(L.map((x) => x.codigo))); };
    $("#n-cod", md).oninput = (ev) => { ev.target.dataset.mexeu = "1"; ev.target.value = ev.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""); };
    atualizar();
    $("#n-nome", md).focus();
    $("#n-ok", md).onclick = () => {
      const t = tipo(), nome = $("#n-nome", md).value.trim();
      const cod = $("#n-cod", md).value || codigoDe(nome, new Set(L.map((x) => x.codigo)));
      if (!t) return toast("Escolha: conta, grupo ou resultado.", true);
      if (!nome) return toast("Informe o nome.", true);
      if (L.some((x) => x.codigo === cod)) return toast(`O código ${cod} já existe.`, true);
      if (t === "CONTA") {
        if (!grupos.length) return toast("Crie um grupo primeiro.", true);
        L.push({ codigo: cod, nome, tipo: "CONTA", sinal: 0, formula: "", destaque: false, base_av: false, pai_codigo: $("#n-grupo", md).value });
        reordenar(topo());
      } else {
        const pos = Number($("#n-pos", md).value);
        const item = { codigo: cod, nome, tipo: t, sinal: 0, formula: t === "TOTAL" ? $("#n-form", md).value.toUpperCase() : "", destaque: t === "TOTAL", base_av: false, pai_codigo: null };
        const nt = topo(); nt.splice(pos + 1, 0, item); L.push(item); reordenar(nt);
        const pr = proxResultado(pos);
        if (t === "GRUPO" && pr && $("#n-res", md).checked) pr.formula = `${pr.formula} + ${cod}`;
      }
      md.remove(); marcar(); desenhar();
      const linha = $$("#ed tr[data-i]").find((tr) => L[Number(tr.dataset.i)].codigo === cod);
      if (linha) { linha.style.background = "#E3F5EF"; linha.scrollIntoView({ block: "center" }); }
    };
  };
  $("#m-novo").onclick = () => novo();
  $("#m-novo2").onclick = () => novo();
  $("#m-salvar").onclick = (ev) => tentar(async () => { await salvar(); toast("Modelo salvo."); }, ev.target);
  $("#m-nome").onchange = () => marcar(0);
  $("#m-desc").onchange = () => marcar(0);
  if ($("#m-del")) $("#m-del").onclick = (ev) => tentar(async () => {
    if (!confirm("Excluir este modelo?")) return;
    await api(`/api/modelos/${id}`, { method: "DELETE" }); location.hash = "#/modelos";
  }, ev.target);
  window.onbeforeunload = () => (sujo ? true : null);
  pendenteModelo = () => (sujo ? salvar().catch(() => {}) : null);
  desenhar();
}

// ------------------------------------------------------------------ configurações (admin)
async function telaConfig() {
  const [c, us] = await Promise.all([api("/api/config"), api("/api/usuarios")]);
  casca("config", `<div class="topo"><div><h1>Configurações</h1></div></div>
    <div class="card" id="rotina"><h2>Rotina automática</h2><div class="suave">Carregando...</div></div>
    ${c.secret_key_no_ambiente ? "" : '<div class="aviso">A variável SECRET_KEY não está definida no servidor; os segredos estão cifrados com uma chave guardada no próprio banco.</div>'}
    <div class="card"><h2>Aplicativo do Bling (padrão)</h2>
      <div class="info peq">No Bling: <b>Central de Extensões → Área do Integrador → Criar aplicativo</b> (tipo API, uso privado). Em <b>Link de redirecionamento</b> coloque o endereço abaixo. Escopos (só leitura): <b>Categorias financeiras</b> e <b>Caixas e bancos</b>. Depois copie o Client ID e o Client Secret para cá.
      Um aplicativo privado só pode ser autorizado pela conta Bling que o criou; empresas com conta Bling própria podem ter o próprio aplicativo (no cadastro da empresa).</div>
      <label>Link de redirecionamento (cole no Bling)<div class="linha"><input readonly value="${esc(c.redirect_uri)}" style="flex:1" id="cf-redir"><button class="btn" id="cf-copiar">Copiar</button></div></label>
      <div class="form" style="margin-top:12px"><label>Client ID <input id="cf-cid" value="${esc(c.bling_client_id)}"></label>
      <label>Client Secret <input id="cf-sec" type="password" placeholder="${c.bling_secret_definido ? "(guardado — preencha para trocar)" : ""}"></label></div>
      <div class="linha" style="margin-top:12px"><button class="btn pri" id="cf-bling">Salvar</button></div></div>
    <div class="card"><h2>Aplicativo do Mercado Livre</h2>
      <div class="info peq">Em <b>developers.mercadolivre.com.br → Minhas aplicações → Criar nova aplicação</b> (logado na conta de vendedor). Em <b>URI de redirect</b> coloque o endereço abaixo; permissões só de <b>leitura</b> (vendas, faturamento, pagamentos) e acesso offline. Depois copie o Client ID e a Secret Key para cá. Um aplicativo serve para todas as empresas: cada uma autoriza com a própria conta.</div>
      <label>URI de redirect (cole no Mercado Livre)<div class="linha"><input readonly value="${esc(c.ml_redirect_uri)}" style="flex:1"><button class="btn" id="cf-ml-copiar">Copiar</button></div></label>
      <div class="form" style="margin-top:12px"><label>Client ID <input id="cf-ml-cid" value="${esc(c.ml_client_id)}"></label>
      <label>Secret Key <input id="cf-ml-sec" type="password" placeholder="${c.ml_secret_definido ? "(guardada — preencha para trocar)" : ""}"></label></div>
      <div class="linha" style="margin-top:12px"><button class="btn pri" id="cf-ml">Salvar</button></div></div>
    <div class="card"><h2>Central de Inteligência 360 (Domínio)</h2>
      <div class="info peq">Na Central: <b>Administração → Gerar chave</b>, tipo <b>Seller 360</b> (antes “Integra Bling”). A chave só lê: lista de clientes e faturamento/devoluções da Domínio pelo Agente 360.</div>
      <div class="form"><label>Endereço da Central <input id="cf-url" value="${esc(c.central_url)}" placeholder="https://..."></label>
      <label>Chave de API <input id="cf-chave" type="password" placeholder="${c.central_chave_definida ? "(guardada — preencha para trocar)" : "f360_..."}"></label></div>
      <div class="linha" style="margin-top:12px"><button class="btn pri" id="cf-central">Salvar</button><button class="btn" id="cf-testar">Testar conexão</button></div></div>
    <div class="card"><div class="linha entre"><h2>Usuários</h2><button class="btn" id="u-novo">+ Usuário</button></div>
      <table><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th></th></tr>${us.map((u) => `<tr><td>${esc(u.nome)}</td><td>${esc(u.email)}</td>
        <td>${u.perfil === "ADMIN" ? "Administrador" : "Operador"}</td><td>${u.ativo ? '<span class="badge b-ok">ativo</span>' : '<span class="badge">inativo</span>'}</td>
        <td style="text-align:right"><button class="btn peq u-ed" data-id="${u.id}">Editar</button></td></tr>`).join("")}</table>
      <div class="suave peq" style="margin-top:8px">Operador usa tudo, menos Configurações e exclusões. Administrador acessa tudo.</div></div>`);
  $("#cf-copiar").onclick = () => { navigator.clipboard.writeText(c.redirect_uri).then(() => toast("Copiado.")); };
  $("#cf-bling").onclick = (ev) => tentar(async () => {
    const b = { bling_client_id: $("#cf-cid").value };
    if ($("#cf-sec").value) b.bling_client_secret = $("#cf-sec").value;
    await api("/api/config", { method: "PUT", body: b }); toast("Aplicativo do Bling salvo."); telaConfig();
  }, ev.target);
  carregarRotina();
  $("#cf-ml-copiar").onclick = () => { navigator.clipboard.writeText(c.ml_redirect_uri).then(() => toast("Copiado.")); };
  $("#cf-ml").onclick = (ev) => tentar(async () => {
    const b = { ml_client_id: $("#cf-ml-cid").value };
    if ($("#cf-ml-sec").value) b.ml_client_secret = $("#cf-ml-sec").value;
    await api("/api/config", { method: "PUT", body: b }); toast("Aplicativo do Mercado Livre salvo."); telaConfig();
  }, ev.target);
  $("#cf-central").onclick = (ev) => tentar(async () => {
    const b = { central_url: $("#cf-url").value };
    if ($("#cf-chave").value) b.central_chave = $("#cf-chave").value;
    await api("/api/config", { method: "PUT", body: b }); toast("Central salva."); telaConfig();
  }, ev.target);
  $("#cf-testar").onclick = (ev) => tentar(async () => {
    const r = await api("/api/config/testar-central", { method: "POST" }); toast(`Conectado: ${r.clientes} clientes na Central.`);
  }, ev.target);
  const formU = (u) => {
    const m = modal(`<h2>${u ? "Editar usuário" : "Novo usuário"}</h2><div class="form" style="grid-template-columns:1fr">
      <label>Nome <input id="u-nome" value="${esc(u?.nome)}"></label>
      ${u ? "" : '<label>E-mail <input id="u-email" type="email"></label>'}
      <label>${u ? "Nova senha (deixe em branco para manter)" : "Senha (mínimo 8)"} <input id="u-senha" type="password"></label>
      <label>Perfil <select id="u-perfil"><option value="OPERADOR">Operador</option><option value="ADMIN">Administrador</option></select></label>
      ${u ? `<label class="chk"><input type="checkbox" id="u-ativo" ${u.ativo ? "checked" : ""}> Ativo</label>` : ""}</div>
      <div class="linha" style="margin-top:14px"><button class="btn pri" id="u-ok">Salvar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
    $("#u-perfil", m).value = u?.perfil || "OPERADOR";
    $("#u-ok", m).onclick = (ev) => tentar(async () => {
      const b = { nome: $("#u-nome", m).value, perfil: $("#u-perfil", m).value };
      if ($("#u-senha", m).value) b.senha = $("#u-senha", m).value;
      if (u) b.ativo = $("#u-ativo", m).checked; else b.email = $("#u-email", m).value;
      await api(u ? `/api/usuarios/${u.id}` : "/api/usuarios", { method: u ? "PUT" : "POST", body: b });
      m.remove(); toast("Usuário salvo."); telaConfig();
    }, ev.target);
  };
  $("#u-novo").onclick = () => formU(null);
  $$(".u-ed").forEach((b) => b.onclick = () => formU(us.find((x) => x.id === Number(b.dataset.id))));
}

// ------------------------------------------------------------------ módulo Mercado Livre (separado da DRE principal)
async function telaMLEmpresas() {
  casca("ml", `<div class="topo"><div><h1>Mercado Livre</h1><div class="suave">Módulo separado: DRE e análises só com os dados do Mercado Livre. Não altera a DRE, a associação de contas nem os custos das empresas.</div></div></div>
    <div id="lista" class="grade"><div class="vazio">Carregando...</div></div>`);
  const ps = new URLSearchParams((location.hash.split("?")[1]) || "");
  if (ps.get("ml") === "erro") toast(`Mercado Livre: ${ps.get("msg") || "não foi possível conectar"}`, true);
  const lista = await api("/api/ml/empresas");
  $("#lista").innerHTML = lista.length ? lista.map((e) => `<div class="card emp" data-id="${e.id}">
      <h3 style="margin:0">${esc(e.nome)}</h3><div class="suave peq">${cnpjFmt(e.cnpj) || "sem CNPJ"}</div>
      <div class="linha" style="margin-top:10px">${e.ml_conectado ? `<span class="badge b-ok">Conectada${e.ml_apelido ? ` · ${esc(e.ml_apelido)}` : ""}</span>` : '<span class="badge">não conectada</span>'}
        ${e.pedidos ? `<span class="badge b-ml">${e.pedidos} pedidos lidos</span>` : ""}</div>
      ${e.ml_sync_em ? `<div class="suave peq" style="margin-top:8px">Atualizado em ${dataHora(e.ml_sync_em)} (${esc(e.ml_sync_periodo)})</div>` : ""}</div>`).join("")
    : `<div class="card vazio">Cadastre as empresas em <a href="#/empresas">Empresas</a>.</div>`;
  $$(".emp").forEach((c) => c.onclick = () => {
    const e = lista.find((x) => x.id === Number(c.dataset.id));
    location.hash = `#/ml/${e.id}/${e.ml_conectado || e.pedidos ? "vendas" : "conexao"}`;
  });
}

async function telaML(id, aba = "vendas", params) {
  clearInterval(pollJobs);
  const e = await api(`/api/empresas/${id}`);
  const abas = [["vendas", "Vendas por pedido"], ["extrato", "Extrato"], ["fora", "Fora das vendas"], ["auditoria", "Auditoria"], ["dre", "DRE Mercado Livre"], ["posicao", "Posição financeira"], ["produtos", "Margem por produto"], ["custos", "Custos"], ["tarifas", "Tarifas"], ["conexao", "Conexão e dados"]];
  casca("ml", `<div class="topo"><div><a href="#/ml" class="peq">← Mercado Livre</a><h1>${esc(e.nome)} <span class="badge b-ml" style="vertical-align:middle">Mercado Livre</span></h1>
      <div class="suave">${e.ml_conectado ? `Conta ${esc(e.ml_apelido || "")}` : "Não conectada"} · impostos sobre vendas: ${brl4(e.ml_imposto_aliq).replace(/,?0+$/, "") || "0"}% · ${e.ml_sync_em ? `dados de ${esc(e.ml_sync_periodo)}` : "nada lido ainda"}</div></div>
      <button class="btn" id="ml-cfg">Configurar</button></div>
    <div class="abas">${abas.map(([k, t]) => `<a href="#/ml/${id}/${k}" class="${aba === k ? "ativo" : ""}">${t}</a>`).join("")}</div><div id="aba"></div>`);
  $("#ml-cfg").onclick = () => {
    const m = modal(`<h2>Configurar análise do Mercado Livre</h2>
      <label>Impostos sobre vendas (%) <input id="ml-imp" inputmode="decimal" value="${brl4(e.ml_imposto_aliq).replace(/,?0+$/, "")}"></label>
      <div class="suave peq" style="margin-top:6px">Aplicado sobre as vendas líquidas (vendas − reembolsos) na DRE, na margem por produto e por pedido. Ex.: Simples Nacional pela alíquota efetiva; Lucro Presumido ou Real pela carga sobre vendas (PIS, COFINS, ICMS).</div>
      <h3 style="margin-top:18px">Despesas do Bling na DRE do Mercado Livre</h3>
      <div class="suave peq">Escolha as categorias de despesa do Bling que entram na DRE do ML (pela data do pagamento, em Caixa e Bancos). Aparecem com origem <b>Bling</b>.</div>
      <div id="ml-bling" class="suave" style="margin-top:8px;max-height:320px;overflow:auto">Carregando...</div>
      <div class="linha" style="margin-top:14px"><button class="btn pri" id="ml-ok">Salvar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
    let bl = null;
    api(`/api/empresas/${id}/mlivre/bling_categorias`).then((x) => {
      bl = x;
      const opc = (v) => `<option value="">Não entra</option>${Object.entries(x.linhas).map(([k, n]) => `<option value="${k}" ${v === k ? "selected" : ""}>${esc(n)}</option>`).join("")}`;
      $("#ml-bling", m).classList.remove("suave");
      $("#ml-bling", m).innerHTML = !x.categorias.length ? '<div class="aviso">Nenhuma categoria do Bling lida. Conecte e atualize o Bling da empresa.</div>'
        : `<div class="suave peq" style="margin-bottom:6px">Bling lido até ${x.lido_ate ? x.lido_ate.split("-").reverse().join("/") : "—"}. Total pago nos últimos 3 meses ao lado.</div>
          <input id="bl-q" placeholder="Buscar categoria..." style="width:100%;margin-bottom:6px">
          <table>${x.categorias.map((c) => `<tr data-d="${esc(c.descricao.toLowerCase())}"><td>${esc(c.descricao)}</td><td class="num suave peq">${c.total_3m ? brl(c.total_3m) : ""}</td>
            <td><select data-cod="${esc(c.codigo)}">${opc(c.linha)}</select></td></tr>`).join("")}</table>`;
      const q = $("#bl-q", m);
      if (q) q.oninput = () => $$("#ml-bling tr", m).forEach((tr) => { tr.style.display = tr.dataset.d.includes(q.value.toLowerCase()) ? "" : "none"; });
    }).catch((er) => { $("#ml-bling", m).textContent = er.message; });
    $("#ml-ok", m).onclick = (ev) => tentar(async () => {
      const body = { imposto: $("#ml-imp", m).value };
      if (bl && bl.categorias.length) { body.bling = {}; $$("#ml-bling select", m).forEach((sel) => { if (sel.value) body.bling[sel.dataset.cod] = sel.value; }); }
      await api(`/api/empresas/${id}/mlivre/config`, { method: "PUT", body });
      m.remove(); toast("Salvo."); rota();
    }, ev.target);
  };
  if (params.get("ml") === "ok") toast("Mercado Livre conectado. Agora atualize os dados do período.");
  if (params.get("ml") === "erro") toast(`Mercado Livre: ${params.get("msg") || "não foi possível conectar"}`, true);
  if (aba === "conexao") return mlConexao(e);
  if (aba === "produtos") return mlProdutos(e);
  if (aba === "vendas" || aba === "pedidos") return mlPainel(e);
  if (aba === "extrato") return mlExtrato(e);
  if (aba === "auditoria") return mlAuditoria(e);
  if (aba === "fora") return mlFora(e);
  if (aba === "custos") return mlCustos(e);
  if (aba === "tarifas") return mlTarifas(e);
  if (aba === "dre") return mlDre(e);
  if (aba === "posicao") return mlPosicao(e);
  return mlPainel(e);
}

function mlConexao(e) {
  const p = periodo();
  $("#aba").innerHTML = `<div class="card"><h2>Conta do Mercado Livre</h2>
      ${e.ml_conectado ? `<div class="linha"><span class="badge b-ok">Conectada</span><span class="suave peq">${esc(e.ml_apelido || "")} · desde ${dataHora(e.ml_conectado_em)}</span></div>`
        : `<div class="aviso">Clique em <b>Conectar Mercado Livre</b> e entre com a conta de vendedor desta empresa para autorizar a leitura. O aplicativo fica em Configurações.</div>`}
      <div class="suave peq" style="margin:10px 0">Última atualização: ${e.ml_sync_em ? `${dataHora(e.ml_sync_em)} (${esc(e.ml_sync_periodo)})` : "nunca"}</div>
      <div class="linha"><label>De <input type="month" id="m-ini" value="${p.inicio}"></label><label>Até <input type="month" id="m-fim" value="${p.fim}"></label>
        <label class="chk"><input type="checkbox" id="m-frete" checked> Frete de cada envio</label>
        <label class="chk"><input type="checkbox" id="m-notas" checked> Nota fiscal de cada venda</label>
        <label class="chk"><input type="checkbox" id="m-cobs" checked> Cobranças detalhadas (pedido a pedido)</label>
        <label class="chk"><input type="checkbox" id="m-ads" checked> Product Ads por anúncio</label></div>
      <div class="linha" style="margin-top:12px">
        <button class="btn ${e.ml_conectado ? "" : "pri"}" id="m-con">${e.ml_conectado ? "Reconectar" : "Conectar Mercado Livre"}</button>
        <button class="btn pri" id="m-sync" ${e.ml_conectado ? "" : "disabled"}>Atualizar do Mercado Livre</button>
        ${e.ml_conectado ? '<button class="btn perigo peq" id="m-des">Desconectar</button>' : ""}</div>
      <div class="suave peq" style="margin-top:10px">Lê os <b>pedidos</b> com os itens (SKU, anúncio, quantidade, preço e tarifa de venda), o <b>frete</b> pago pelo vendedor em cada envio e o <b>faturamento</b> do Mercado Livre e do Mercado Pago de cada mês (comissões, Mercado Envios, Product Ads, Full, bonificações). Somente leitura.</div></div>
    <div class="card"><h2>Atividades</h2><div id="jobs" class="suave">Carregando...</div></div>`;
  $("#m-con").onclick = (ev) => tentar(async () => { const r = await api(`/api/empresas/${e.id}/mlivre/conectar`, { method: "POST" }); location.href = r.url; }, ev.target);
  if ($("#m-des")) $("#m-des").onclick = (ev) => tentar(async () => {
    if (!confirm("Desconectar esta empresa do Mercado Livre? Os dados já copiados continuam.")) return;
    await api(`/api/empresas/${e.id}/mlivre/desconectar`, { method: "POST" }); rota();
  }, ev.target);
  $("#m-sync").onclick = (ev) => tentar(async () => {
    await api(`/api/empresas/${e.id}/mlivre/sincronizar`, { method: "POST", body: { inicio: $("#m-ini").value, fim: $("#m-fim").value, frete: $("#m-frete").checked, notas: $("#m-notas").checked, cobrancas: $("#m-cobs").checked, ads: $("#m-ads").checked } });
    toast("Atualização do Mercado Livre iniciada."); carregarJobs(e.id);
  }, ev.target);
  carregarJobs(e.id);
}

async function mlPosicao(e) {
  const hoje = new Date().toISOString().slice(0, 10);
  let data = hoje;
  try { data = localStorage.getItem("ib_posicao") || hoje; } catch (_) { /* */ }
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">
      <label>Posição em <input type="date" id="p-data" value="${data}" max="${hoje}"></label>
      <div class="linha"><button class="btn" id="p-pagar" ${e.bling_conectado ? "" : "disabled"}>Atualizar contas a pagar do Bling</button><button class="btn" id="p-xls">Baixar Excel</button></div></div>
    <div id="p-avisos" style="margin-top:12px"></div><div id="p-res" class="suave" style="margin-top:8px">Carregando...</div></div>
    <div class="card"><h2>Atividades</h2><div id="jobs" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => {
    data = $("#p-data").value || hoje;
    try { localStorage.setItem("ib_posicao", data); } catch (_) { /* */ }
    r = await api(`/api/empresas/${e.id}/posicao?data=${data}`); desenhar();
  };
  const salvarFora = async () => {
    const fora = $$("#p-res input.p-entra").filter((c) => !c.checked).map((c) => c.dataset.id);
    await api(`/api/empresas/${e.id}/posicao/config`, { method: "PUT", body: { fora } });
    await carregar();
  };
  const desenhar = () => {
    const t = r.totais, mp = r.mercado_pago;
    $("#p-avisos").innerHTML = r.avisos.map((a) => `<div class="aviso">${esc(a)}</div>`).join("");
    const linha = (id, nome, v, entra, extra = "") => `<tr><td><label class="chk"><input type="checkbox" class="p-entra" data-id="${esc(id)}" ${entra ? "checked" : ""}> ${esc(nome)}</label>${extra}</td>
      <td class="num ${v < 0 ? "neg" : ""} ${entra ? "" : "suave"}">${v == null ? "—" : brl(v)}</td></tr>`;
    $("#p-res").innerHTML = `
      <div class="kpi"><div>Mercado Pago<b>R$ ${brl(t.mercado_pago)}</b></div><div>Caixa e Bancos (Bling)<b class="${t.caixa_bancos < 0 ? "neg" : ""}">R$ ${brl(t.caixa_bancos)}</b></div>
        <div>Estoque<b>R$ ${brl(t.estoque)}</b></div><div>Contas a pagar em aberto<b class="neg">R$ ${brl(-t.contas_pagar)}</b></div>
        <div>Posição financeira<b class="${t.posicao < 0 ? "neg" : "pos"}">R$ ${brl(t.posicao)}</b></div></div>
      <div class="grade2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px;margin-top:14px">
        <div><h3>Saldos em ${dataBR(r.data)}</h3><table>
          ${linha("MP", "Mercado Pago (extrato)", mp.saldo, mp.entra, mp.em ? `<div class="suave peq" style="margin-left:24px">saldo após o movimento de ${dataHora(mp.em)}</div>` : "")}
          ${r.contas.map((c) => linha(c.id, c.nome, c.saldo, c.entra, '<span class="badge b-aviso" style="margin-left:6px">Bling</span>')).join("")}
          <tr class="destaque"><td><b>Disponível</b></td><td class="num"><b>${brl(t.caixa_bancos + t.mercado_pago)}</b></td></tr></table>
          <div class="suave peq" style="margin-top:6px">Desmarque as contas que não devem entrar na soma (ex.: a conta do Mercado Pago no Bling, se já usa o saldo do extrato).</div>
          <h3 style="margin-top:16px">Estoque em ${dataBR(r.data)}</h3>
          <div class="linha"><input id="p-est" placeholder="0,00" value="${r.estoque == null ? "" : brl(r.estoque)}" style="max-width:180px"><button class="btn" id="p-est-ok">Salvar estoque</button></div>
          <div class="suave peq" style="margin-top:6px">Valor do estoque nesta data (a custo). Fica guardado para esta data.</div>
          <h3 style="margin-top:16px">Resumo</h3><table>
          <tr><td>Caixa e Bancos (Bling)</td><td class="num">${brl(t.caixa_bancos)}</td></tr>
          <tr><td>(+) Mercado Pago</td><td class="num">${brl(t.mercado_pago)}</td></tr>
          <tr><td>(+) Estoque</td><td class="num">${brl(t.estoque)}</td></tr>
          <tr><td>(−) Contas a pagar em aberto</td><td class="num neg">${brl(-t.contas_pagar)}</td></tr>
          <tr class="destaque"><td><b>(=) Posição financeira</b></td><td class="num ${t.posicao < 0 ? "neg" : ""}"><b>${brl(t.posicao)}</b></td></tr></table>
          <div class="peq" style="margin-top:6px">${t.posicao < 0 ? '<span class="badge b-erro">Negativa</span> o que você tem em caixa, bancos e estoque não cobre as contas em aberto.' : '<span class="badge b-ok">Positiva</span> caixa, bancos e estoque cobrem as contas em aberto.'}${t.vencidas ? ` · Vencidas na data: R$ ${brl(t.vencidas)}.` : ""}</div></div>
        <div><h3>Contas a pagar em aberto em ${dataBR(r.data)} (${r.pagar.length})</h3>
          <div class="suave peq">Emitidas até a data e ainda não pagas nela (inclui as pagas depois). ${r.pagar_lido_ate ? `Bling lido até ${dataBR(r.pagar_lido_ate)}.` : ""}</div>
          <input id="p-q" placeholder="Fornecedor, documento, histórico..." style="width:100%;margin:6px 0">
          <div class="rolagem" style="max-height:58vh"><table id="p-tab"><tr><th>Vencimento</th><th>Fornecedor</th><th>Documento / histórico</th><th>Categoria</th><th class="num">Valor</th></tr>
          ${r.pagar.map((p) => `<tr data-q="${esc(`${p.fornecedor} ${p.documento} ${p.historico} ${p.categoria}`.toLowerCase())}"><td class="${p.vencida ? "neg" : ""}">${p.vencimento ? dataBR(p.vencimento) : "—"}${p.vencida ? '<div class="peq">vencida</div>' : ""}</td>
            <td class="peq">${esc(p.fornecedor)}</td><td class="peq">${esc(p.documento)}<div class="suave">${esc(p.historico)}</div></td><td class="peq suave">${esc(p.categoria)}</td>
            <td class="num">${brl(p.valor)}<div class="suave peq">${esc(p.situacao)}</div></td></tr>`).join("") || '<tr><td colspan="5" class="vazio">Nenhuma conta em aberto.</td></tr>'}</table></div></div></div>`;
    $("#p-res").classList.remove("suave");
    $$("#p-res input.p-entra").forEach((c) => c.onchange = () => tentar(salvarFora));
    $("#p-est-ok").onclick = (ev) => tentar(async () => {
      await api(`/api/empresas/${e.id}/posicao/config`, { method: "PUT", body: { data: r.data, estoque: $("#p-est").value } });
      toast("Estoque salvo."); await carregar();
    }, ev.target);
    $("#p-q").oninput = () => { const q = $("#p-q").value.toLowerCase(); $$("#p-tab tr[data-q]").forEach((tr) => { tr.style.display = tr.dataset.q.includes(q) ? "" : "none"; }); };
  };
  $("#p-data").onchange = () => tentar(carregar);
  $("#p-pagar").onclick = (ev) => tentar(async () => {
    await api(`/api/empresas/${e.id}/bling/pagar`, { method: "POST" });
    toast("Leitura das contas a pagar iniciada. Ao terminar, recarregue a posição."); carregarJobs(e.id);
  }, ev.target);
  $("#p-xls").onclick = () => { location.href = `/api/empresas/${e.id}/posicao.xlsx?data=${$("#p-data").value}`; };
  carregarJobs(e.id);
  await tentar(carregar);
}

const celML = (v) => `<td class="num ${v < 0 ? "neg" : ""}">${v ? brl(v) : '<span class="suave">–</span>'}</td>`;

async function mlDre(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><label class="chk"><input type="checkbox" id="av" checked> % sobre vendas líquidas</label><button class="btn" id="xls">Baixar Excel</button></div></div>
    <div id="dre-avisos" style="margin-top:12px"></div><div id="dre" style="margin-top:8px" class="suave">Carregando...</div></div>
    <div class="card" id="conf"></div>`;
  const abertas = new Set();
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/mlivre/dre?inicio=${p.inicio}&fim=${p.fim}`); desenhar(); };
  const desenhar = () => {
    const av = $("#av").checked;
    $("#dre-avisos").innerHTML = r.avisos.map((a) => `<div class="aviso">${esc(a)}</div>`).join("")
      + `<div class="suave peq">Vendas, reembolsos, impostos e custo pela data de fechamento dos pedidos; tarifas e bonificações pela data de cada lançamento nas faturas do Mercado Livre e do Mercado Pago; despesas do Bling pela data do pagamento. Percentuais sobre as vendas líquidas de cada mês (reembolsos e cancelamentos: sobre as vendas brutas). A coluna Origem mostra de onde vem cada linha. Clique numa linha para ver a composição.</div>`;
    const pc = (v) => (av ? `<td class="num suave peq">${pct(v)}</td>` : "");
    let html = `<div class="rolagem"><table class="dre"><tr><th>Linha</th><th>Origem</th>${r.meses.map((m) => `<th class="num">${mesBR(m)}</th>${av ? '<th class="num">%</th>' : ""}`).join("")}<th class="num">Total</th>${av ? '<th class="num">%</th>' : ""}</tr>`;
    for (const ln of r.linhas) {
      const temComp = ln.composicao.length > 0;
      const cls = ln.tipo === "GRUPO" ? "grupo" : ln.tipo === "TOTAL" ? "destaque" : "conta";
      html += `<tr class="${cls}" data-c="${ln.codigo}"><td class="${temComp ? "clicavel" : ""}" style="${ln.grupo ? "padding-left:22px" : ""}">${temComp ? (abertas.has(ln.codigo) ? "▾ " : "▸ ") : ""}${esc(ln.nome)}</td><td class="peq ${ln.origem === "Bling" ? "" : "suave"}">${ln.origem === "Bling" ? '<span class="badge b-aviso">Bling</span>' : esc(ln.origem || "")}</td>
        ${ln.valores.map((v, i) => celML(v) + pc(ln.av[i])).join("")}${celML(ln.total)}${pc(ln.av_total)}</tr>`;
      if (abertas.has(ln.codigo)) for (const c of ln.composicao) html += `<tr class="comp"><td style="padding-left:34px">${esc(c.descricao)}</td><td></td>${c.valores.map((v) => celML(v) + (av ? "<td></td>" : "")).join("")}${celML(c.total)}${av ? "<td></td>" : ""}</tr>`;
    }
    $("#dre").innerHTML = html + "</table></div>";
    $("#dre").classList.remove("suave");
    $$("#dre td.clicavel").forEach((td) => td.onclick = () => { const c = td.parentElement.dataset.c; if (abertas.has(c)) abertas.delete(c); else abertas.add(c); desenhar(); });
    const k = r.conferencia;
    $("#conf").innerHTML = `<h2>Conferência</h2><table><tr><th></th><th class="num">Nos pedidos</th><th class="num">No faturamento do ML</th><th class="num">Diferença</th></tr>
      <tr><td>Tarifa de venda (comissão)</td><td class="num">${brl(k.comissao_pedidos)}</td><td class="num">${brl(k.comissao_faturamento)}</td><td class="num">${brl(k.comissao_faturamento - k.comissao_pedidos)}</td></tr>
      <tr><td>Frete pago pelo vendedor</td><td class="num">${brl(k.frete_pedidos)}</td><td class="num">${brl(k.frete_faturamento)}</td><td class="num">${brl(k.frete_faturamento - k.frete_pedidos)}</td></tr></table>
      <div class="suave peq" style="margin-top:8px">Diferenças pequenas são normais: o faturamento do ML fecha em datas próprias, cobra tarifas de pedidos de outros meses e estorna as de vendas canceladas.</div>
      <div id="concil" style="margin-top:18px"><button class="btn" id="bt-concil">Conciliar com Vendas por pedido</button></div>`;
    $("#bt-concil").onclick = async () => {
      $("#concil").innerHTML = '<div class="suave">Calculando...</div>';
      const p = periodo();
      const c = await api(`/api/empresas/${e.id}/mlivre/conciliacao?inicio=${p.inicio}&fim=${p.fim}`);
      $("#concil").innerHTML = `<h2>Vendas por pedido × DRE</h2><table>
        <tr><td><b>Resultado na aba Vendas por pedido</b></td><td class="num"><b>${brl(c.resultado_painel)}</b></td><td></td></tr>
        <tr><td><b>Margem de contribuição na DRE</b></td><td class="num"><b>${brl(c.margem_dre)}</b></td><td></td></tr>
        <tr class="destaque"><td><b>Diferença</b></td><td class="num"><b>${brl(c.diferenca)}</b></td><td></td></tr>
        ${c.linhas.map((l) => `<tr><td>${esc(l.descricao)}</td><td class="num ${l.valor < 0 ? "neg" : ""}">${brl(l.valor)}</td><td class="suave peq">${esc(l.explicacao)}</td></tr>`).join("")}
        </table><div class="suave peq" style="margin-top:8px">Cada linha é o valor no painel menos o valor na DRE; a soma das linhas é a diferença.${Math.abs(c.conferencia) >= 0.01 ? ` Sem explicação: ${brl(c.conferencia)}.` : ""}</div>`;
    };
  };
  $("#av").onchange = () => r && desenhar();
  $("#xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/mlivre/dre.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  await tentar(carregar);
}

async function mlProdutos(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><input id="q" placeholder="Buscar produto ou SKU..." style="min-width:220px">
      <select id="ord"><option value="vendas">Ordenar por vendas</option><option value="margem">Maior margem (R$)</option><option value="pior">Menor margem (R$)</option><option value="pct">Margem %</option></select></div></div>
    <div id="res" style="margin-top:12px" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/mlivre/produtos?inicio=${p.inicio}&fim=${p.fim}`); desenhar(); };
  const desenhar = () => {
    const q = $("#q").value.toLowerCase();
    let its = r.itens.filter((x) => !q || x.titulo.toLowerCase().includes(q) || x.chave.toLowerCase().includes(q));
    const o = $("#ord").value;
    its = [...its].sort((a, b) => o === "margem" ? b.margem - a.margem : o === "pior" ? a.margem - b.margem : o === "pct" ? (b.margem_pct ?? -1e9) - (a.margem_pct ?? -1e9) : b.vendas - a.vendas);
    const t = its.reduce((a, x) => { for (const k of ["vendas", "devolvido", "imposto", "tarifa", "frete", "cmv", "publicidade", "margem"]) a[k] = (a[k] || 0) + x[k]; return a; }, {});
    const liq = (t.vendas || 0) - (t.devolvido || 0);
    $("#res").innerHTML = !r.itens.length ? '<div class="vazio">Nenhuma venda no período. Atualize na aba Conexão e dados.</div>' : `
      <div class="kpi"><div>Vendas<b>R$ ${brl(t.vendas)}</b></div><div>Product Ads rateado<b class="neg">R$ ${brl(-(t.publicidade || 0))}</b></div><div>Margem<b class="${t.margem < 0 ? "neg" : ""}">R$ ${brl(t.margem)}</b></div><div>Margem %<b>${liq ? pct(t.margem / liq * 100) : "—"}</b></div>
        <div>Produtos com prejuízo<b>${its.filter((x) => x.margem < 0).length}</b></div></div>
      <div class="suave peq" style="margin-bottom:8px">Por produto: vendas − reembolsos − impostos − tarifa de venda − frete do envio (rateado pelo valor dos itens do pedido) − custo. O Product Ads é rateado pelo custo de cada anúncio no mês (API de publicidade) entre as unidades vendidas daquele anúncio; anúncios sem venda no mês ficam em “Fora das vendas”. Outras tarifas mensais ficam só na DRE.</div>
      <div class="rolagem" style="max-height:65vh"><table><tr><th>Produto</th><th>Anúncio</th><th class="num">Qtd</th><th class="num">Vendas</th><th class="num">Reembolsos</th><th class="num">Impostos</th>
        <th class="num">Tarifa</th><th class="num">Frete</th><th class="num">Custo</th><th class="num">Margem antes do Ads</th><th class="num">Product Ads</th><th class="num">Margem</th><th class="num">%</th></tr>
      ${its.map((x) => `<tr><td>${esc(x.titulo)}<div class="suave peq mono">${esc(x.sku || x.anuncio)}</div></td><td class="peq">${esc(x.tipos)}</td><td class="num">${qtdBR(x.qtd)}</td><td class="num">${brl(x.vendas)}</td>
        <td class="num ${x.devolvido ? "neg" : "suave"}">${x.devolvido ? brl(-x.devolvido) : "–"}</td><td class="num neg">${brl(-x.imposto)}</td><td class="num neg">${brl(-x.tarifa)}</td><td class="num neg">${brl(-x.frete)}</td>
        <td class="num" title="${esc(x.origem_custo ? `Custo de: ${x.origem_custo}${x.estimado ? " (meses anteriores à 1ª vigência usam o primeiro custo)" : ""}` : "")}">${x.sem_custo ? '<span class="badge b-aviso">sem custo</span>' : `<span class="neg">${brl(-x.cmv)}</span>${x.estimado ? "*" : ""}`}<div class="suave peq">${esc(x.origem_custo || "")}</div></td>
        <td class="num ${x.margem_antes_ads < 0 ? "neg" : ""}">${brl(x.margem_antes_ads)}</td><td class="num ${x.publicidade ? "neg" : "suave"}">${x.publicidade ? brl(-x.publicidade) : "–"}</td>
        <td class="num ${x.margem < 0 ? "neg" : ""}"><b>${brl(x.margem)}</b></td><td class="num ${x.margem < 0 ? "neg" : ""}">${pct(x.margem_pct)}</td></tr>`).join("")}</table></div>`;
    $("#res").classList.remove("suave");
  };
  $("#q").oninput = () => r && desenhar();
  $("#ord").onchange = () => r && desenhar();
  await tentar(carregar);
}

async function mlCustos(e) {
  const p = periodo();
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">
      <div class="linha"><label>Custos vigentes em <input type="month" id="vig" value="${p.fim}"></label><input id="q" placeholder="Buscar produto ou SKU..." style="min-width:220px">
        <label class="chk"><input type="checkbox" id="sem"> Só sem custo</label></div>
      <button class="btn" id="copiar" title="Usa o custo cadastrado na aba Custo dos produtos da empresa quando o código do produto é igual ao SKU">Copiar da aba Custo dos produtos</button></div>
    <div class="suave peq" style="margin:10px 0">Custo unitário por SKU (ou pelo anúncio, quando o anúncio não tem SKU). Quando o SKU é igual ao código de um produto da aba <b>Custo dos produtos</b>, aquele custo é usado automaticamente (em cinza). Digite aqui só para usar outro custo no Mercado Livre: vale a partir do mês escolhido acima.</div>
    <div id="res" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => { r = await api(`/api/empresas/${e.id}/mlivre/custos?vigencia=${$("#vig").value}`); desenhar(); };
  const desenhar = () => {
    const q = $("#q").value.toLowerCase(), so = $("#sem").checked;
    const its = r.itens.filter((x) => (!so || x.custo == null) && (!q || x.titulo.toLowerCase().includes(q) || x.chave.toLowerCase().includes(q)));
    $("#res").innerHTML = `<div class="suave peq" style="margin-bottom:6px">${r.itens.filter((x) => x.custo == null).length} de ${r.itens.length} produto(s) sem custo em ${mesBR(r.vigencia)}.</div>
      <div class="rolagem" style="max-height:65vh"><table><tr><th>Produto</th><th>SKU / anúncio</th><th class="num">Qtd vendida</th><th class="num">Preço médio</th><th class="num" style="min-width:140px">Custo unitário</th><th>Origem do custo</th><th></th></tr>
      ${its.map((x) => `<tr data-k="${esc(x.chave)}"><td>${esc(x.titulo) || '<span class="suave">—</span>'}</td><td class="mono peq">${esc(x.sku || x.anuncio)}</td><td class="num">${qtdBR(x.qtd)}</td><td class="num">${brl(x.preco_medio)}</td>
        <td class="num"><input class="custo" inputmode="decimal" style="width:120px;text-align:right" value="${x.origem === "ML" ? brl4(x.custo) : ""}" placeholder="${x.origem === "CADASTRO" ? brl4(x.custo) : "informar"}"></td>
        <td class="peq">${x.origem === "ML" ? "Mercado Livre" : x.origem === "CADASTRO" ? '<span class="suave">Custo dos produtos (automático)</span>' : '<span class="badge b-aviso">sem custo</span>'}${x.estimado ? '<div class="suave">1º custo (antes da vigência)</div>' : ""}</td>
        <td>${x.vigencias ? `<button class="btn peq hist">Histórico (${x.vigencias})</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="7" class="vazio">Nada para mostrar. Atualize os pedidos na aba Conexão e dados.</td></tr>'}</table></div>`;
    $("#res").classList.remove("suave");
    $$("#res tr[data-k]").forEach((tr) => {
      const k = tr.dataset.k;
      $(".custo", tr).onchange = (ev) => tentar(async () => {
        if (!ev.target.value.trim()) return;
        await api(`/api/empresas/${e.id}/mlivre/custos`, { method: "PUT", body: { chave: k, custo: ev.target.value, vigencia: $("#vig").value } });
        const x = r.itens.find((i) => i.chave === k);
        x.custo = Number(ev.target.value.replace(/\./g, "").replace(",", ".")); x.origem = "ML"; x.vigencias = (x.vigencias || 0) + 1;
        tr.style.background = "#E3F5EF"; setTimeout(() => { tr.style.background = ""; }, 700);
      });
      if ($(".hist", tr)) $(".hist", tr).onclick = () => tentar(async () => {
        const h = await api(`/api/empresas/${e.id}/mlivre/custos/historico?chave=${encodeURIComponent(k)}`);
        const m = modal(`<h2>Histórico de custo</h2><div class="suave peq mono">${esc(k)}</div><table style="margin-top:10px"><tr><th>A partir de</th><th class="num">Custo</th><th>Por</th><th></th></tr>
          ${h.map((c) => `<tr><td>${mesBR(c.vigencia)}</td><td class="num">${brl4(c.custo)}</td><td class="peq suave">${esc(c.por)}</td><td><button class="btn peq perigo del" data-id="${c.id}">Excluir</button></td></tr>`).join("")}</table>
          <div class="linha" style="margin-top:14px"><button class="btn" data-fechar>Fechar</button></div>`, true);
        $$(".del", m).forEach((b) => b.onclick = (ev) => tentar(async () => {
          await api(`/api/empresas/${e.id}/mlivre/custos/${b.dataset.id}`, { method: "DELETE" }); m.remove(); carregar();
        }, ev.target));
      });
    });
  };
  $("#vig").onchange = () => tentar(carregar);
  $("#q").oninput = () => r && desenhar();
  $("#sem").onchange = () => r && desenhar();
  $("#copiar").onclick = (ev) => tentar(async () => {
    const x = await api(`/api/empresas/${e.id}/mlivre/custos/copiar`, { method: "POST", body: { vigencia: $("#vig").value } });
    toast(`${x.copiados} custo(s) copiado(s).`); carregar();
  }, ev.target);
  await tentar(carregar);
}

async function mlTarifas(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha">${seletorPeriodo(() => carregar())}</div><div id="res" style="margin-top:12px" class="suave">Carregando...</div></div>`;
  const carregar = async () => {
    const p = periodo();
    const ts = await api(`/api/empresas/${e.id}/mlivre/tarifas?inicio=${p.inicio}&fim=${p.fim}`);
    $("#res").innerHTML = `<div class="suave peq" style="margin-bottom:8px">Encargos e bonificações do faturamento oficial do Mercado Livre e do Mercado Pago, com a linha da DRE em que cada um entra. O período de faturamento pode não fechar no último dia do mês.</div>
      <div class="rolagem" style="max-height:65vh"><table><tr><th>Mês</th><th>Origem</th><th>Descrição</th><th>Tipo</th><th>Linha da DRE</th><th>Período</th><th class="num">Valor</th></tr>
      ${ts.map((t) => `<tr><td>${mesBR(t.periodo)}</td><td>${t.grupo === "ML" ? "Mercado Livre" : "Mercado Pago"}</td><td>${esc(t.rotulo)}</td><td class="mono peq">${esc(t.tipo)}</td>
        <td class="peq">${esc(t.linha)}</td><td class="peq">${t.de ? `${dataBR(t.de)} a ${dataBR(t.ate)}` : "—"}</td><td class="num ${t.valor < 0 ? "neg" : ""}">${brl(t.valor)}</td></tr>`).join("") || '<tr><td colspan="7" class="vazio">Nenhuma tarifa no período.</td></tr>'}</table></div>`;
    $("#res").classList.remove("suave");
  };
  await tentar(carregar);
}

// ------------------------------------------------------------------ rastreabilidade: vendas por pedido, extrato e auditoria
// link da venda no painel do vendedor do Mercado Livre (carrinho: pelo pacote)
const linkML = (oid, pack) => `https://www.mercadolivre.com.br/vendas/${pack || oid}/detalhe`;
const abreML = (oid, pack) => `<a href="${linkML(oid, pack)}" target="_blank" rel="noopener" title="Abrir a venda no Mercado Livre" onclick="event.stopPropagation()" class="peq">↗ ML</a>`;
const DOM_ST = { "escriturada": "b-ok", "não escriturada": "b-erro", "cancelada na Domínio": "b-erro", "sem nota": "b-aviso", "nota sem chave": "b-aviso", "Domínio não lida": "" };
const ACHADO = {
  COMISSAO_DIVERGENTE: "Comissão cobrada ≠ informada na venda", COMISSAO_ACIMA_ACORDADO: "Comissão acima da acordada",
  COMISSAO_FORA_PADRAO: "Comissão fora do padrão", FRETE_DIVERGENTE: "Frete cobrado ≠ custo do envio",
  TARIFA_NAO_ESTORNADA: "Tarifa não estornada na devolução", CUSTO_DEVOLUCAO: "Custo de devolução",
  SEM_NOTA: "Venda sem nota fiscal", NOTA_NAO_ESCRITURADA: "Nota não escriturada na Domínio", NOTA_CANCELADA_DOMINIO: "Nota cancelada na Domínio",
  NOTA_SEM_CHAVE: "Nota sem chave de acesso", NOTA_VALOR_DIFERENTE: "Valor da nota ≠ valor da venda", VENDA_SEM_EXTRATO: "Venda sem movimento no extrato",
  COMISSAO_FATURA_X_EXTRATO: "Tarifa na fatura ≠ descontada no Mercado Pago", VALOR_RETIDO: "Valor retido em disputa",
  DEVOLUCAO_SEM_NOTA_ENTRADA: "Devolução sem nota de entrada", ADS_FATURA_DIVERGENTE: "Product Ads: fatura ≠ API de publicidade",
  ADS_SEM_VENDA: "Product Ads sem venda no mês", FATURA_SEM_DETALHE: "Fatura com valor sem detalhamento", COBRANCA_SEM_VENDA: "Cobrança sem venda", EXTRATO_SEM_PEDIDO: "Extrato sem pedido",
};
const GRAV = { "alta": "b-erro", "média": "b-aviso", "info": "" };

function abrirPedidoML(eid, oid) {
  tentar(async () => {
    const d = await api(`/api/empresas/${eid}/mlivre/pedido/${oid}`);
    const p = d.pedido || {};
    const sinal = (v) => `<span class="${v < 0 ? "neg" : ""}">${brl(v)}</span>`;
    modal(`<div class="linha entre"><div><h2 style="margin:0">Pedido ${oid} <a class="btn peq" href="${linkML(oid, p.pack_id)}" target="_blank" rel="noopener">Abrir no Mercado Livre ↗</a></h2><div class="suave peq">${dataBR(p.data)} · ${esc(p.status || "")} · ${esc(p.comprador || "")}${p.pack_id ? ` · pacote ${p.pack_id}` : ""}</div></div><button class="btn" data-fechar>Fechar</button></div>
      <div class="linha" style="gap:18px;align-items:flex-start;margin-top:12px;flex-wrap:wrap">
        <table style="width:auto;min-width:320px"><tr><th colspan="2">Composição do resultado <span class="suave peq">(fonte: ${esc({ extrato: "extrato do Mercado Pago", faturamento: "faturamento do ML", pedido: "dados do pedido" }[p.fonte] || p.fonte)})</span></th></tr>
          ${d.componentes.filter((c) => c.valor || ["venda", "imposto", "cmv"].includes(c.chave)).map((c) => `<tr><td>${esc(c.nome)}</td><td class="num">${sinal(c.valor)}</td></tr>`).join("")}
          <tr class="destaque"><td>Resultado da venda</td><td class="num">${sinal(p.resultado)}</td></tr>
          ${p.retido ? `<tr><td class="suave">Ainda retido em disputa</td><td class="num suave">${brl(p.retido)}</td></tr>` : ""}</table>
        <div style="flex:1;min-width:240px">${p.devolucao_integral ? `<div class="aviso">Venda devolvida/cancelada: custo que ficou com o vendedor <b>R$ ${brl(p.custo_devolucao)}</b>.</div>` : ""}
          <div class="suave peq">${p.fonte === "extrato" ? "A composição vem do que de fato entrou e saiu no Mercado Pago. As retenções por disputa (bloqueia e libera o mesmo valor) não entram no resultado."
            : p.fonte === "faturamento" ? (p.devolucao_integral && !p.extrato_linhas && p.no_periodo_extrato ? "Sem movimento no extrato: a venda foi cancelada e reembolsada antes de o dinheiro ser liberado, então não passou pelo saldo do Mercado Pago. A composição vem do faturamento do ML (cobranças e estornos)." : "A composição vem do faturamento do ML (cobranças e estornos ligados ao pedido); o extrato do Mercado Pago ainda não tem movimento desta venda.")
            : "Sem extrato e sem cobranças detalhadas: valores estimados pelos dados do pedido."}</div></div></div>
      <h3>Itens</h3><table><tr><th>Produto</th><th>SKU</th><th>Anúncio</th><th class="num">Qtd</th><th class="num">Preço</th><th class="num">Tarifa unit.</th><th class="num">% tarifa</th><th class="num">Custo unit.</th></tr>
        ${d.itens.map((i) => `<tr><td>${esc(i.titulo)}<div class="suave peq mono">${esc(i.anuncio)} ${esc(i.categoria)}</div></td><td class="mono peq">${esc(i.sku)}</td><td>${esc(i.tipo)}</td><td class="num">${qtdBR(i.qtd)}</td><td class="num">${brl(i.preco)}</td><td class="num">${brl(i.tarifa_unit)}</td><td class="num">${pct(i.tarifa_pct)}</td><td class="num">${i.custo_unit == null ? '<span class="badge b-aviso">sem custo</span>' : brl4(i.custo_unit)}</td></tr>`).join("")}</table>
      <h3>Nota fiscal</h3>${d.notas.length ? `<table><tr><th>Tipo</th><th>Origem</th><th>Número</th><th>Chave</th><th class="num">Valor</th><th></th><th>Na Domínio</th></tr>
        ${d.notas.map((n) => `<tr><td>${n.tipo === "devolucao" ? "Devolução" : "Venda"}</td><td class="peq">${esc(n.origem)}</td><td>${esc(n.numero)}${n.serie ? `/${esc(n.serie)}` : ""}</td><td class="mono peq">${esc(n.chave)}</td><td class="num">${n.valor == null ? "—" : brl(n.valor)}</td>
          <td class="peq" style="white-space:nowrap"><a class="btn peq" target="_blank" href="/api/empresas/${eid}/mlivre/notas/${n.id}/danfe">DANFE</a> <a class="btn peq" href="/api/empresas/${eid}/mlivre/notas/${n.id}/xml">XML</a></td>
          <td class="peq">${n.dominio ? `${n.dominio.cancelada ? '<span class="badge b-erro">cancelada</span>' : '<span class="badge b-ok">escriturada</span>'} ${dataBR(n.dominio.data)} · CFOP ${n.dominio.cfop} · R$ ${brl(n.dominio.valor)}` : `<span class="badge">${esc(p.dominio || "não encontrada")}</span>`}</td></tr>`).join("")}</table>` : '<div class="aviso">Nenhuma nota encontrada no Mercado Livre para esta venda.</div>'}
      ${p.devolvido ? `<h3>Devolução</h3>${(() => {
        const ml = d.notas.filter((n) => n.tipo === "devolucao");
        const dom = d.dominio_devolucoes || [];
        let h = ml.length ? `<div class="peq">Nota de devolução no Mercado Livre: ${ml.map((n) => `<b>${esc(n.numero)}</b> <span class="mono suave">${esc(n.chave)}</span>`).join(", ")}</div>` : '<div class="peq suave">Nenhuma nota de devolução emitida pelo Mercado Livre para este pedido.</div>';
        if (!d.dominio_lida) h += '<div class="aviso">A lista de notas da Domínio ainda não foi lida para este mês (Ler da Domínio com o Agente 360 0.15.0 ou mais novo): não dá para conferir a devolução escriturada.</div>';
        else if (dom.length) h += `<table style="margin-top:6px"><tr><th>Nota de entrada na Domínio</th><th>Data</th><th>CFOP</th><th class="num">Valor</th><th>Encontrada por</th></tr>${dom.map((n) => `<tr><td>${esc(n.numero)}${n.serie ? `/${esc(n.serie)}` : ""}${n.cancelada ? ' <span class="badge b-erro">cancelada</span>' : ""}<div class="mono suave peq">${esc(n.chave)}</div></td><td>${dataBR(n.data)}</td><td>${n.cfop}</td><td class="num">${brl(n.valor)}</td><td class="peq">${esc(n.como)}</td></tr>`).join("")}</table>`;
        else h += '<div class="aviso">Nenhuma nota de devolução (entrada) correspondente na Domínio até 120 dias depois da venda.</div>';
        return h;
      })()}` : ""}
      <h3>Cobranças do Mercado Livre / Mercado Pago (faturamento)</h3>${d.cobrancas.length ? `<table><tr><th>Data</th><th>Documento</th><th>Descrição</th><th>Classe</th><th>Descontada na venda</th><th class="num">Valor</th></tr>
        ${d.cobrancas.map((c) => `<tr><td>${dataBR(c.data)}</td><td class="peq">${esc(c.documento)} · ${c.grupo}</td><td>${esc(c.descricao)} <span class="mono suave peq">${esc(c.tipo)}</span></td><td class="peq">${esc(c.classe)}</td><td class="peq">${c.debitada == null ? "—" : c.debitada ? "sim" : "não (fatura)"}</td><td class="num">${sinal(c.valor)}</td></tr>`).join("")}
        <tr class="destaque"><td colspan="5">Total</td><td class="num">${sinal(d.cobrancas.reduce((a, c) => a + c.valor, 0))}</td></tr></table>` : `<div class="suave peq">Sem cobranças detalhadas para este pedido${p.fonte === "pedido" ? " (usado o informado no pedido: tarifa e frete)" : ""}.</div>`}
      <h3>Extrato do Mercado Pago ${d.extrato.some((x) => x.retencao) ? '<label class="chk peq" style="font-weight:400;margin-left:10px"><input type="checkbox" id="ver-ret"> mostrar bloqueios/desbloqueios</label>' : ""}</h3>${d.extrato.length ? `<table id="tab-ext"><tr><th>Data</th><th>Movimento</th><th>Operação</th><th class="num">Bruto</th><th class="num">Tarifa MP</th><th class="num">Parcel.</th><th class="num">Frete</th><th class="num">Crédito</th><th class="num">Débito</th></tr>
        ${d.extrato.map((x) => `<tr class="${x.retencao ? "ret suave" : ""}" style="${x.retencao ? "display:none" : ""}"><td>${esc(x.data)}</td><td>${esc(x.descricao)}${x.retencao ? " <span class=\"peq\">(bloqueio/desbloqueio)</span>" : ""}</td><td class="mono peq">${esc(x.origem_id)}<div class="suave">por ${esc(x.como)}</div></td><td class="num">${brl(x.bruto)}</td><td class="num">${brl(x.tarifa_mp)}</td><td class="num">${brl(x.financiamento)}</td><td class="num">${brl(x.frete)}</td><td class="num">${x.credito ? brl(x.credito) : "–"}</td><td class="num neg">${x.debito ? brl(-x.debito) : "–"}</td></tr>`).join("")}
        <tr class="destaque"><td colspan="7">Líquido no extrato</td><td class="num" colspan="2">${brl(p.extrato_liquido)}</td></tr></table>`
        : `<div class="suave peq">${p.no_periodo_extrato ? (p.devolucao_integral ? "Nenhum movimento no extrato: venda cancelada antes da liberação do dinheiro (normal)." : "Nenhum movimento no extrato ligado a este pedido.") : "O extrato ainda não foi lido para a data desta venda."}</div>`}`);
    const vr = document.getElementById("ver-ret");
    if (vr) vr.onchange = () => document.querySelectorAll("#tab-ext tr.ret").forEach((tr) => { tr.style.display = vr.checked ? "" : "none"; });
  });
}

async function mlPainel(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><input id="q" placeholder="Pedido, produto, SKU, NF..." style="min-width:220px">
      <select id="f"><option value="">Todas as vendas</option><option value="dev">Com devolução</option><option value="nf">Nota com problema</option><option value="ret">Com valor retido em disputa</option><option value="sem">Sem extrato</option><option value="neg">Resultado negativo</option></select>
      <button class="btn" id="xls">Baixar Excel</button></div></div>
    <div id="res" style="margin-top:12px" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/mlivre/painel?inicio=${p.inicio}&fim=${p.fim}`); desenhar(); };
  const desenhar = () => {
    const q = $("#q").value.toLowerCase(), f = $("#f").value;
    const ps = r.pedidos.filter((p) => (!q || String(p.order_id).includes(q) || p.descricao.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.nota && (p.nota.numero.includes(q) || p.nota.chave.includes(q))))
      && (!f || (f === "dev" && p.devolvido) || (f === "nf" && !["escriturada", "Domínio não lida"].includes(p.dominio)) || (f === "ret" && p.retido) || (f === "sem" && p.fonte !== "extrato") || (f === "neg" && p.resultado < 0)));
    const C = (p, k) => p.componentes[k] || 0;
    const LIM = 2000;
    const soma = (k) => ps.reduce((a, p) => a + C(p, k), 0);
    const tot = ps.reduce((a, p) => a + p.resultado, 0);
    const outras = (p) => C(p, "parcelamento") + C(p, "outras");
    const cel = (v) => `<td class="num ${v < 0 ? "neg" : v ? "" : "suave"}">${v ? brl(v) : "–"}</td>`;
    $("#res").innerHTML = `<div class="kpi"><div>Vendas<b>R$ ${brl(soma("venda"))}</b></div><div>Frete pago pelos compradores<b>R$ ${brl(soma("frete_comprador"))}</b></div>
        <div>Devolvido aos compradores<b class="neg">R$ ${brl(soma("reembolso"))}</b></div><div>Tarifas e fretes<b class="neg">R$ ${brl(soma("tarifa") + soma("frete") + soma("frete_devolucao") + soma("parcelamento") + soma("outras"))}</b></div><div>Product Ads<b class="neg">R$ ${brl(soma("publicidade"))}</b></div>
        <div>Impostos e custo<b class="neg">R$ ${brl(soma("imposto") + soma("cmv"))}</b></div><div>Resultado<b class="${tot < 0 ? "neg" : ""}">R$ ${brl(tot)}</b></div></div>
      <div class="suave peq" style="margin-bottom:8px">${ps.length} de ${r.total} venda(s)${ps.length > LIM ? ` — os totais acima somam todas; a tabela mostra as ${LIM} mais recentes (o Excel traz todas)` : ""}. Com o extrato lido, os valores vêm do que entrou e saiu no Mercado Pago (retenções por disputa não entram); sem extrato, do faturamento do ML; sem os dois, do pedido. Clique numa venda para ver a composição, a nota, as cobranças e o extrato.</div>
      <div class="rolagem" style="max-height:62vh"><table><tr><th>Data</th><th>Pedido</th><th>Produto</th><th>Nota fiscal</th><th class="num">Venda</th><th class="num">Frete comprador</th><th class="num">Devolvido</th>
        <th class="num">Tarifa</th><th class="num">Frete</th><th class="num">Frete devolução</th><th class="num">Outras</th><th class="num">Product Ads</th><th class="num">Impostos</th><th class="num">Custo</th><th class="num">Resultado</th></tr>
      ${ps.slice(-LIM).map((p) => `<tr class="clicavel" data-o="${p.order_id}"><td>${dataBR(p.data)}</td><td class="mono peq">${p.order_id} ${abreML(p.order_id, p.pack_id)}<div class="suave">${esc(p.status)}</div></td>
        <td class="peq">${esc(p.descricao)}<div class="suave">${esc(p.sku)}${p.tipo_anuncio ? ` · ${esc(p.tipo_anuncio)}` : ""}</div></td>
        <td class="peq">${p.nota ? `${esc(p.nota.numero)}<div class="suave">${p.nota.origem === "EMISSOR_ML" ? "emissor ML" : "ERP"}</div>` : ""}<span class="badge ${DOM_ST[p.dominio] || ""}">${esc(p.dominio)}</span></td>
        ${cel(C(p, "venda"))}${cel(C(p, "frete_comprador"))}${cel(C(p, "reembolso"))}${cel(C(p, "tarifa"))}${cel(C(p, "frete"))}${cel(C(p, "frete_devolucao"))}${cel(outras(p))}${cel(C(p, "publicidade"))}${cel(C(p, "imposto"))}
        <td class="num">${p.sem_custo ? '<span class="badge b-aviso">sem custo</span>' : (C(p, "cmv") ? `<span class="neg">${brl(C(p, "cmv"))}</span>` : '<span class="suave">–</span>')}</td>
        <td class="num ${p.resultado < 0 ? "neg" : ""}"><b>${brl(p.resultado)}</b><div class="suave peq">${p.fonte === "extrato" ? "extrato" : p.fonte === "faturamento" ? "faturamento" : "estimado"}${p.retido ? " · retido" : ""}</div></td></tr>`).join("") || '<tr><td colspan="15" class="vazio">Nenhuma venda.</td></tr>'}</table></div>`;
    $("#res").classList.remove("suave");
    $$("#res tr[data-o]").forEach((tr) => tr.onclick = () => abrirPedidoML(e.id, tr.dataset.o));
  };
  $("#q").oninput = () => r && desenhar();
  $("#f").onchange = () => r && desenhar();
  $("#xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/mlivre/painel.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  await tentar(carregar);
}

async function mlExtrato(e) {
  const hoje = new Date().toISOString().slice(0, 10);
  let de = "2026-09-01", ate = hoje;
  try { const g = JSON.parse(localStorage.getItem("ib_extrato") || "{}"); de = g.de || de; ate = g.ate || ate; } catch (_) { /* */ }
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">
      <div class="linha"><label>De <input type="date" id="x-de" value="${de}"></label><label>Até <input type="date" id="x-ate" value="${ate}"></label>
        <select id="x-f"><option value="">Todos os movimentos</option><option value="ent">Só entradas</option><option value="sai">Só saídas</option><option value="ni">Não identificados</option></select>
        <input id="x-q" placeholder="Pedido, operação..." style="min-width:160px"></div>
      <div class="linha"><button class="btn pri" id="x-api" ${e.ml_conectado ? "" : "disabled"}>Atualizar pelo Mercado Pago</button><button class="btn" id="x-arq">Enviar arquivo</button><button class="btn" id="x-xls">Baixar Excel</button>
        <input type="file" id="x-file" accept=".csv,.xlsx" style="display:none"></div></div>
    <div class="suave peq" style="margin-top:8px">Extrato analítico do Mercado Pago (relatório de liberações): cada entrada e saída, ligada à venda pelo número do pedido, do pagamento, do pacote ou do envio. Se a atualização pela API não for liberada, baixe no Mercado Pago o <b>Relatório de liberações</b> do período (CSV ou Excel) e use <b>Enviar arquivo</b>.</div>
    <div id="x-res" style="margin-top:12px" class="suave">Carregando...</div></div>
    <div class="card"><h2>Atividades</h2><div id="jobs" class="suave">Carregando...</div></div>`;
  let r = null;
  const carregar = async () => {
    try { localStorage.setItem("ib_extrato", JSON.stringify({ de: $("#x-de").value, ate: $("#x-ate").value })); } catch (_) { /* */ }
    r = await api(`/api/empresas/${e.id}/mlivre/extrato?de=${$("#x-de").value}&ate=${$("#x-ate").value}`); desenhar();
  };
  const desenhar = () => {
    const f = $("#x-f").value, q = $("#x-q").value.toLowerCase();
    const ls = r.linhas.filter((x) => (!f || (f === "ent" && x.credito) || (f === "sai" && x.debito) || (f === "ni" && !x.order_id && !["payout", "withdrawal"].includes(String(x.tipo).toLowerCase())))
      && (!q || String(x.order_id || "").includes(q) || x.origem_id.includes(q) || x.referencia.toLowerCase().includes(q) || x.descricao.toLowerCase().includes(q)));
    $("#x-res").innerHTML = !r.linhas.length ? `<div class="vazio">Nenhum movimento no período. ${r.inicio_lido ? `Extrato lido de ${dataHora(r.inicio_lido)} a ${dataHora(r.fim_lido)}.` : "O extrato ainda não foi lido."}</div>` : `
      <div class="kpi"><div>Entradas<b>R$ ${brl(r.creditos)}</b></div><div>Saídas<b class="neg">R$ ${brl(-r.debitos)}</b></div><div>Líquido<b>R$ ${brl(r.liquido)}</b></div>
        <div>Saldo final<b>${r.saldo_final == null ? "—" : `R$ ${brl(r.saldo_final)}`}</b></div><div>Ligados a vendas<b>${r.identificados}</b></div><div>Sem venda identificada<b class="${r.nao_identificados ? "neg" : ""}">${r.nao_identificados}</b></div></div>
      <details><summary><b>Resumo por tipo de movimento</b></summary><table><tr><th>Movimento</th><th class="num">Qtd</th><th class="num">Entradas</th><th class="num">Saídas</th></tr>
        ${r.resumo.map((x) => `<tr><td>${esc(x.descricao)}</td><td class="num">${x.qtd}</td><td class="num">${brl(x.credito)}</td><td class="num neg">${brl(-x.debito)}</td></tr>`).join("")}</table></details>
      <div class="rolagem" style="max-height:60vh;margin-top:10px"><table><tr><th>Data</th><th>Movimento</th><th>Venda</th><th class="num">Bruto</th><th class="num">Tarifa MP</th><th class="num">Parcel.</th><th class="num">Frete</th><th class="num">Entrada</th><th class="num">Saída</th><th class="num">Saldo</th></tr>
      ${ls.map((x) => `<tr ${x.order_id ? `class="clicavel" data-o="${x.order_id}"` : ""}><td class="peq">${esc(x.data)}</td><td>${esc(x.descricao)}<div class="suave peq mono">${esc(x.origem_id)}${x.meio ? ` · ${esc(x.meio)}` : ""}</div></td>
        <td class="peq">${x.order_id ? `<span class="mono">${x.order_id}</span> ${abreML(x.order_id)}<div class="suave">${esc((x.venda || {}).descricao || "")} · por ${esc(x.como)}</div>` : (["payout", "withdrawal"].includes(String(x.tipo).toLowerCase()) ? '<span class="suave">saque</span>' : '<span class="badge b-aviso">não identificado</span>')}</td>
        <td class="num">${x.bruto ? brl(x.bruto) : "–"}</td><td class="num">${x.tarifa_mp ? brl(x.tarifa_mp) : "–"}</td><td class="num">${x.financiamento ? brl(x.financiamento) : "–"}</td><td class="num">${x.frete ? brl(x.frete) : "–"}</td>
        <td class="num">${x.credito ? brl(x.credito) : "–"}</td><td class="num neg">${x.debito ? brl(-x.debito) : "–"}</td><td class="num suave">${x.saldo == null ? "" : brl(x.saldo)}</td></tr>`).join("")}</table></div>`;
    $("#x-res").classList.remove("suave");
    $$("#x-res tr[data-o]").forEach((tr) => tr.onclick = () => abrirPedidoML(e.id, tr.dataset.o));
  };
  $("#x-de").onchange = $("#x-ate").onchange = () => tentar(carregar);
  $("#x-f").onchange = $("#x-q").oninput = () => r && desenhar();
  $("#x-api").onclick = (ev) => tentar(async () => {
    await api(`/api/empresas/${e.id}/mlivre/extrato/atualizar`, { method: "POST", body: { de: $("#x-de").value, ate: $("#x-ate").value } });
    toast("Pedido ao Mercado Pago enviado. O relatório leva alguns minutos."); carregarJobs(e.id);
  }, ev.target);
  $("#x-arq").onclick = () => $("#x-file").click();
  $("#x-file").onchange = () => {
    const f = $("#x-file").files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => tentar(async () => {
      const res = await api(`/api/empresas/${e.id}/mlivre/extrato/arquivo`, { method: "POST", body: { arquivo: String(rd.result).split(",")[1], nome: f.name } });
      toast(`${res.movimentos} movimentos de ${dataBR(res.de)} a ${dataBR(res.ate)}; ${res.identificados} ligados a vendas.`);
      $("#x-file").value = ""; carregar();
    });
    rd.readAsDataURL(f);
  };
  $("#x-xls").onclick = () => { location.href = `/api/empresas/${e.id}/mlivre/extrato.xlsx?de=${$("#x-de").value}&ate=${$("#x-ate").value}`; };
  carregarJobs(e.id);
  await tentar(carregar);
}

async function mlAuditoria(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}
    <div class="linha"><select id="a-g"><option value="">Todas as gravidades</option><option value="alta">Alta</option><option value="média">Média</option><option value="info">Informativo</option></select>
      <select id="a-c"><option value="">Todos os achados</option>${Object.entries(ACHADO).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <button class="btn" id="a-regras">Comissão acordada</button><button class="btn" id="a-xls">Baixar Excel</button></div></div>
    <div id="a-res" style="margin-top:12px" class="suave">Carregando...</div></div><div class="card" id="a-dom" style="display:none"></div>`;
  let r = null;
  const carregar = async () => { const p = periodo(); r = await api(`/api/empresas/${e.id}/mlivre/auditoria?inicio=${p.inicio}&fim=${p.fim}`); desenhar(); };
  const desenhar = () => {
    const g = $("#a-g").value, c = $("#a-c").value;
    const as = r.achados.filter((a) => (!g || a.gravidade === g) && (!c || a.codigo === c));
    const faltas = [];
    if (!r.tem_cobrancas) faltas.push("as cobranças pedido a pedido (atualize em Conexão e dados com “Cobranças detalhadas”)");
    if (!r.tem_extrato) faltas.push("o extrato do Mercado Pago do período (aba Extrato)");
    if (!r.dominio_lida) faltas.push("a lista de notas da Domínio (Ler da Domínio na empresa, com o Agente 360 0.15.0 ou mais novo)");
    $("#a-res").innerHTML = `${faltas.length ? `<div class="aviso">Para a auditoria completa ainda falta ler: ${faltas.join("; ")}.</div>` : ""}
      <div class="suave peq" style="margin-bottom:8px">${r.pedidos} venda(s) conferida(s). Comissão comparada com ${r.regras.classico_pct != null || r.regras.premium_pct != null ? "a comissão acordada cadastrada" : "o padrão do mesmo tipo de anúncio e categoria (cadastre a comissão acordada para conferir contra o contrato)"}.</div>
      <div class="grade" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr));margin-bottom:12px">${Object.entries(r.resumo).map(([k, v]) => `<div class="card clicavel" data-c="${k}" style="margin:0;padding:10px"><div class="peq">${esc(ACHADO[k] || k)}</div><b>${v.qtd}</b>${v.valor ? ` <span class="suave peq">R$ ${brl(v.valor)}</span>` : ""}</div>`).join("") || '<div class="vazio">Nenhuma divergência encontrada.</div>'}</div>
      <div class="rolagem" style="max-height:60vh"><table><tr><th></th><th>Achado</th><th>Data</th><th>Pedido</th><th>Detalhe</th><th class="num">Esperado</th><th class="num">Cobrado / lançado</th><th class="num">Diferença</th></tr>
      ${as.map((a) => `<tr ${a.order_id ? `class="clicavel" data-o="${a.order_id}"` : ""}><td><span class="badge ${GRAV[a.gravidade] || ""}">${esc(a.gravidade)}</span></td><td class="peq">${esc(ACHADO[a.codigo] || a.codigo)}</td><td class="peq">${a.data ? dataBR(a.data) : ""}</td>
        <td class="mono peq">${a.order_id ? `${a.order_id} ${abreML(a.order_id)}` : ""}</td><td class="peq">${esc(a.texto)}${a.descricao ? `<div class="suave">${esc(a.descricao)}</div>` : ""}</td>
        <td class="num">${a.esperado == null ? "" : brl(a.esperado)}</td><td class="num">${a.cobrado == null ? "" : brl(a.cobrado)}</td><td class="num ${a.diferenca > 0 ? "neg" : ""}">${a.diferenca == null ? "" : brl(a.diferenca)}</td></tr>`).join("")}</table></div>`;
    $("#a-res").classList.remove("suave");
    $$("#a-res tr[data-o]").forEach((tr) => tr.onclick = () => abrirPedidoML(e.id, tr.dataset.o));
    $$("#a-res [data-c]").forEach((d) => d.onclick = () => { $("#a-c").value = d.dataset.c; desenhar(); });
    const dm = $("#a-dom");
    if (r.dominio_sem_ml.length) {
      dm.style.display = "";
      dm.innerHTML = `<details><summary><b>Notas de venda na Domínio sem venda no Mercado Livre (${r.dominio_sem_ml.length})</b> <span class="suave peq">— informativo: podem ser de outros canais</span></summary>
        <div class="rolagem" style="max-height:40vh"><table><tr><th>Data</th><th>Número</th><th>Chave</th><th>CFOP</th><th class="num">Valor</th></tr>
        ${r.dominio_sem_ml.map((n) => `<tr><td>${dataBR(n.data)}</td><td>${esc(n.numero)}${n.serie ? `/${esc(n.serie)}` : ""}</td><td class="mono peq">${esc(n.chave)}</td><td>${n.cfop}</td><td class="num">${brl(n.valor)}</td></tr>`).join("")}</table></div></details>`;
    } else dm.style.display = "none";
  };
  $("#a-g").onchange = $("#a-c").onchange = () => r && desenhar();
  $("#a-xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/mlivre/auditoria.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  $("#a-regras").onclick = () => {
    const rg = e.ml_regras || {};
    const v = (k) => (rg[k] == null ? "" : brl4(rg[k]).replace(/,?0+$/, ""));
    const m = modal(`<h2>Comissão acordada com o Mercado Livre</h2>
      <div class="suave peq">Usada pela auditoria para apontar tarifas acima do combinado. Deixe em branco para comparar com o padrão do mesmo tipo de anúncio e categoria.</div>
      <div class="form" style="margin-top:10px"><label>Clássico (% do preço) <input id="r-c" value="${v("classico_pct")}"></label><label>Premium (% do preço) <input id="r-p" value="${v("premium_pct")}"></label>
        <label>Tarifa fixa por unidade (R$) <input id="r-f" value="${v("fixa_valor")}"></label><label>Aplicada abaixo de (R$) <input id="r-l" value="${v("fixa_limite")}"></label>
        <label>Tolerância (R$) <input id="r-t" value="${v("tolerancia")}"></label><label>Desvio do padrão (pontos %) <input id="r-d" value="${v("desvio_pp")}"></label></div>
      <div class="linha" style="margin-top:14px"><button class="btn pri" id="r-ok">Salvar</button><button class="btn" data-fechar>Cancelar</button></div>`, true);
    $("#r-ok", m).onclick = (ev) => tentar(async () => {
      const regras = { classico_pct: $("#r-c", m).value, premium_pct: $("#r-p", m).value, fixa_valor: $("#r-f", m).value, fixa_limite: $("#r-l", m).value, tolerancia: $("#r-t", m).value, desvio_pp: $("#r-d", m).value };
      const x = await api(`/api/empresas/${e.id}/mlivre/config`, { method: "PUT", body: { regras } });
      e.ml_regras = x.ml_regras; m.remove(); toast("Salvo."); carregar();
    }, ev.target);
  };
  await tentar(carregar);
}

async function mlFora(e) {
  $("#aba").innerHTML = `<div class="card"><div class="linha entre" style="align-items:flex-end">${seletorPeriodo(() => carregar())}<button class="btn" id="f-xls">Baixar Excel</button></div>
    <div class="suave peq" style="margin-top:8px">Tudo o que o Mercado Livre / Mercado Pago cobrou ou movimentou que <b>não está ligado a uma venda</b>: movimentos do extrato sem pedido, cobranças da fatura sem pedido, valor da fatura sem detalhamento e o Product Ads (API de publicidade × fatura; rateado nas vendas × anúncios sem venda).</div>
    <div id="f-res" style="margin-top:12px" class="suave">Carregando...</div></div>`;
  const carregar = async () => {
    const p = periodo();
    const r = await api(`/api/empresas/${e.id}/mlivre/fora?inicio=${p.inicio}&fim=${p.fim}`);
    const cel = (v, alerta) => `<td class="num ${v < 0 ? "neg" : ""} ${alerta ? "b-erro" : ""}">${v ? brl(v) : '<span class="suave">–</span>'}</td>`;
    const ads = (m) => r.tem_ads && !m.ads_estimado && m.ads_api && Math.abs(m.ads_fatura - m.ads_api) > Math.max(1, 0.02 * Math.max(m.ads_api, m.ads_fatura));
    $("#f-res").innerHTML = `<h3>Por mês</h3><div class="rolagem"><table><tr><th>Mês</th><th class="num">Fatura (resumo)</th><th class="num">Fatura (detalhe)</th><th class="num">Sem detalhamento</th>
        <th class="num">Ads na fatura</th><th class="num">Ads pela API</th><th class="num">Ads rateado nas vendas</th><th class="num">Ads sem venda</th><th class="num">Extrato: saídas sem venda</th><th class="num">Extrato: entradas sem venda</th></tr>
      ${r.meses.map((m) => `<tr><td>${mesBR(m.mes)}</td>${cel(m.fatura_resumo)}${cel(m.fatura_detalhe)}${cel(m.sem_detalhe, Math.abs(m.sem_detalhe) > 1)}
        ${cel(-m.ads_fatura, ads(m))}${cel(-m.ads_api, ads(m))}${m.ads_estimado ? `<td class="num neg">${brl(-m.ads_rateado)}<div class="suave peq">pela fatura</div></td>` : cel(-m.ads_rateado)}${cel(-m.ads_sem_venda)}${cel(-m.extrato_debitos_sem_venda)}${cel(m.extrato_creditos_sem_venda)}</tr>`).join("")}</table></div>
      ${r.tem_ads ? "" : '<div class="aviso">O Product Ads por anúncio ainda não foi lido (ou a conta não anuncia / o aplicativo não tem permissão de publicidade). Atualize em Conexão e dados com “Product Ads por anúncio”.</div>'}
      <h3 style="margin-top:16px">Extrato sem venda (por tipo)</h3>
      <table><tr><th>Mês</th><th>Movimento</th><th class="num">Qtd</th><th class="num">Entradas</th><th class="num">Saídas</th></tr>
        ${r.extrato_grupos.map((g) => `<tr class="${g.saque ? "suave" : ""}"><td>${mesBR(g.mes)}</td><td>${esc(g.descricao)} <span class="mono suave peq">${esc(g.tipo)}</span>${g.saque ? " <span class=\"peq\">(saque)</span>" : ""}</td><td class="num">${g.qtd}</td><td class="num">${g.credito ? brl(g.credito) : "–"}</td><td class="num neg">${g.debito ? brl(-g.debito) : "–"}</td></tr>`).join("") || '<tr><td colspan="5" class="vazio">Nenhum movimento sem venda.</td></tr>'}</table>
      <details style="margin-top:8px"><summary>Ver os movimentos (${r.extrato_linhas.length})</summary><div class="rolagem" style="max-height:45vh"><table><tr><th>Data</th><th>Movimento</th><th>Operação / referência</th><th class="num">Entrada</th><th class="num">Saída</th></tr>
        ${r.extrato_linhas.map((x) => `<tr><td class="peq">${esc(x.data)}</td><td>${esc(x.descricao)}</td><td class="mono peq">${esc(x.origem_id)} ${esc(x.referencia)}</td><td class="num">${x.credito ? brl(x.credito) : "–"}</td><td class="num neg">${x.debito ? brl(-x.debito) : "–"}</td></tr>`).join("")}</table></div></details>
      <h3 style="margin-top:16px">Cobranças da fatura sem pedido</h3>
      <table><tr><th>Mês</th><th>Origem</th><th>Descrição</th><th class="num">Qtd</th><th class="num">Valor</th></tr>
        ${r.faturamento_sem_pedido.map((x) => `<tr><td>${mesBR(x.mes)}</td><td>${x.grupo === "ML" ? "Mercado Livre" : "Mercado Pago"}</td><td>${esc(x.descricao)} <span class="mono suave peq">${esc(x.tipo)}</span></td><td class="num">${x.qtd}</td><td class="num ${x.valor < 0 ? "neg" : ""}">${brl(x.valor)}</td></tr>`).join("") || '<tr><td colspan="5" class="vazio">Nenhuma.</td></tr>'}</table>
      ${r.ads_sem_venda.length ? `<h3 style="margin-top:16px">Product Ads de anúncios sem venda no mês</h3><table><tr><th>Mês</th><th>Anúncio</th><th class="num">Cliques</th><th class="num">Impressões</th><th class="num">Custo</th></tr>
        ${r.ads_sem_venda.map((x) => `<tr><td>${mesBR(x.mes)}</td><td>${esc(x.titulo)}<div class="mono suave peq">${esc(x.anuncio)}</div></td><td class="num">${x.cliques}</td><td class="num">${x.impressoes}</td><td class="num neg">${brl(-x.custo)}</td></tr>`).join("")}</table>` : ""}`;
    $("#f-res").classList.remove("suave");
  };
  $("#f-xls").onclick = () => { const p = periodo(); location.href = `/api/empresas/${e.id}/mlivre/fora.xlsx?inicio=${p.inicio}&fim=${p.fim}`; };
  await tentar(carregar);
}

// ------------------------------------------------------------------ rotina automática (Configurações)
async function carregarRotina() {
  const el = $("#rotina");
  if (!el) return;
  const r = await api("/api/rotina");
  const ST = { OK: "b-ok", COM_FALHAS: "b-erro", EXECUTANDO: "b-aviso", INTERROMPIDA: "b-aviso" };
  const rodando = r.execucoes.find((x) => x.status === "EXECUTANDO");
  el.innerHTML = `<h2>Rotina automática</h2>
    <div class="info peq">Todo dia às <b>${r.hora}</b> (horário de Brasília) o sistema importa sozinho, para as empresas marcadas: Mercado Livre (pedidos, itens, frete, notas, cobranças), extrato do Mercado Pago e Domínio (incluindo a lista de notas). Na primeira vez busca tudo desde o mês inicial; depois, os últimos meses e o que ficou para trás. Confere a quantidade de pedidos de cada mês com o ML e as vendas sem extrato, e reimporta o que não bater. Cada etapa tenta 3 vezes; o que não der certo fica abaixo em <b>Falhas abertas</b> (para o desenvolvedor) e é tentado de novo na noite seguinte. As atualizações manuais continuam funcionando.</div>
    <div class="linha" style="margin-top:10px"><label class="chk"><input type="checkbox" id="rt-ativa" ${r.ativa ? "checked" : ""}> Rotina ligada</label>
      <label>Importar desde <input type="month" id="rt-ini" value="${r.inicio}"></label>
      <button class="btn" id="rt-salvar">Salvar</button><button class="btn pri" id="rt-agora" ${rodando ? "disabled" : ""}>${rodando ? "Em execução..." : "Rodar agora"}</button></div>
    ${rodando ? `<div class="aviso" style="margin-top:8px">Em execução desde ${dataHora(rodando.inicio)}: ${esc(rodando.etapa || "")}</div>` : ""}
    <h3>Empresas</h3><table><tr><th></th><th>Empresa</th><th>Mercado Livre (meses importados)</th><th>Extrato</th><th>Domínio (meses)</th></tr>
      ${r.empresas.map((e) => `<tr><td><input type="checkbox" class="rt-emp" data-id="${e.id}" ${e.ativa ? "checked" : ""}></td><td>${esc(e.nome)}</td>
        <td class="peq">${e.ml ? (e.ml_meses.length ? `${e.ml_meses.length} (${mesBR(e.ml_meses[0])} a ${mesBR(e.ml_meses[e.ml_meses.length - 1])})` : "ainda não") : '<span class="suave">não conectada</span>'}</td>
        <td class="peq">${e.extrato_ate ? `${dataBR(e.extrato_de)} a ${dataBR(e.extrato_ate)}` : (e.ml ? "ainda não" : "—")}</td>
        <td class="peq">${e.dominio ? (e.dominio_meses.length ? `${e.dominio_meses.length} (${mesBR(e.dominio_meses[0])} a ${mesBR(e.dominio_meses[e.dominio_meses.length - 1])})` : "ainda não") : '<span class="suave">sem CNPJ/código</span>'}</td></tr>`).join("")}</table>
    <h3>Falhas abertas ${r.falhas.length ? `<span class="badge b-erro">${r.falhas.length}</span>` : '<span class="badge b-ok">nenhuma</span>'}</h3>
    ${r.falhas.length ? `<table><tr><th>Empresa</th><th>Etapa</th><th>Mensagem</th><th>Tentativas</th><th>Desde</th><th></th></tr>
      ${r.falhas.map((f) => `<tr><td>${esc(f.empresa)}</td><td class="mono peq">${esc(f.etapa)}${f.tipo === "AVISO" ? ' <span class="badge b-aviso">aviso</span>' : ""}</td>
        <td class="peq">${esc(f.mensagem)}${f.detalhe ? `<details><summary class="suave">detalhe técnico</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:240px;overflow:auto">${esc(f.detalhe)}</pre></details>` : ""}</td>
        <td class="num">${f.tentativas} · ${f.noites} noite(s)</td><td class="peq">${dataHora(f.primeira)}</td><td><button class="btn peq rt-res" data-id="${f.id}">Marcar resolvida</button></td></tr>`).join("")}</table>` : ""}
    <details style="margin-top:12px"><summary><b>Últimas execuções</b></summary><table><tr><th>Início</th><th>Fim</th><th>Origem</th><th>Situação</th><th>Resumo</th></tr>
      ${r.execucoes.map((x) => `<tr><td class="peq">${dataHora(x.inicio)}</td><td class="peq">${x.fim ? dataHora(x.fim) : ""}</td><td>${esc(x.origem)}</td><td><span class="badge ${ST[x.status] || ""}">${esc(x.status)}</span></td><td class="peq" style="white-space:pre-line">${esc(x.resumo || x.etapa)}</td></tr>`).join("") || '<tr><td colspan="5" class="vazio">Ainda não rodou.</td></tr>'}</table></details>`;
  $("#rt-salvar").onclick = (ev) => tentar(async () => {
    await api("/api/rotina", { method: "PUT", body: { ativa: $("#rt-ativa").checked, inicio: $("#rt-ini").value, empresas: $$(".rt-emp").map((c) => ({ id: Number(c.dataset.id), ativa: c.checked })) } });
    toast("Rotina salva."); carregarRotina();
  }, ev.target);
  $("#rt-agora").onclick = (ev) => tentar(async () => {
    if (!confirm("Rodar a rotina agora? Na primeira vez ela importa tudo desde o mês inicial e pode levar horas.")) return;
    await api("/api/rotina/executar", { method: "POST" }); toast("Rotina iniciada."); setTimeout(carregarRotina, 1500);
  }, ev.target);
  $$(".rt-res").forEach((b) => b.onclick = (ev) => tentar(async () => { await api(`/api/rotina/falhas/${b.dataset.id}/resolver`, { method: "POST" }); carregarRotina(); }, ev.target));
}

// ------------------------------------------------------------------ rotas
async function rota() {
  if (pendenteModelo) { const p = pendenteModelo(); pendenteModelo = null; if (p) await p; }
  $$(".modal-fundo").forEach((m) => m.remove());
  window.onbeforeunload = null;
  const [caminho, qs] = (location.hash.slice(1) || "/empresas").split("?");
  const params = new URLSearchParams(qs || "");
  const p = caminho.split("/").filter(Boolean);
  try {
    // a cada tela: perfil atualizado (quem virou administrador vê Configurações sem sair) e versão nova recarrega a página
    const est = await api("/api/estado");
    if (VERSAO_TELA && est.versao !== VERSAO_TELA) { location.reload(); return; }
    VERSAO_TELA = est.versao;
    EU = est.usuario;
    if (!EU) return telaLogin(est.precisa_setup);
    if (p[0] === "login") { location.hash = "#/empresas"; return; }
    if (p[0] === "empresa" && p[1]) return await telaEmpresa(Number(p[1]), p[2] || "conexoes", params);
    if (p[0] === "modelos") return await telaModelos();
    if (p[0] === "modelo" && p[1]) return await telaModelo(Number(p[1]));
    if (p[0] === "config") return await telaConfig();
    if (p[0] === "ml" && p[1]) return await telaML(Number(p[1]), p[2] || "vendas", params);
    if (p[0] === "ml") return await telaMLEmpresas();
    return await telaEmpresas();
  } catch (e) {
    if (!EU) return;
    toast(e.message, true);
  }
}
window.addEventListener("hashchange", rota);
rota();
