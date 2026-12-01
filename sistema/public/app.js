let token = "";
let tutores = [],
  pets = [],
  agendas = [];
const $ = (s) => document.querySelector(s);
async function api(path, options = {}) {
  options.headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) options.headers.Authorization = "Bearer " + token;
  const r = await fetch(path, options);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Erro na operação");
  return d;
}
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#loginError").textContent = "";
  try {
    const d = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        email: $("#email").value,
        senha: $("#senha").value,
      }),
    });
    token = d.token;
    $("#username").textContent = d.user.nome;
    $("#avatar").textContent = d.user.nome
      .split(" ")
      .map((x) => x[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    $("#login").style.display = "none";
    $("#app").style.display = "block";
    await loadAll();
    showPage("inicio");
  } catch (e) {
    $("#loginError").textContent = e.message;
  }
});
$("#logout").onclick = async () => {
  try {
    await api("/api/logout", { method: "POST" });
  } catch (e) {}
  token = "";
  $("#app").style.display = "none";
  $("#login").style.display = "grid";
};
function showPage(name) {
  document
    .querySelectorAll('[id^="page-"]')
    .forEach((x) => x.classList.add("hidden"));
  $("#page-" + name).classList.remove("hidden");
  document
    .querySelectorAll(".nav-item")
    .forEach((x) => x.classList.toggle("active", x.dataset.page === name));
  if (name === "tutores") renderTutors();
  if (name === "pets") renderPets();
  if (name === "agendamentos") renderAgendas();
}
document
  .querySelectorAll(".nav-item")
  .forEach((b) => (b.onclick = () => showPage(b.dataset.page)));
async function loadAll() {
  tutores = await api("/api/tutores");
  pets = await api("/api/pets");
  agendas = await api("/api/agendamentos");
  $("#countTutors").textContent = tutores.length;
  $("#countPets").textContent = pets.length;
  $("#countAgenda").textContent = agendas.length;
  $("#today").textContent = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  renderHome();
  renderTutors();
  renderPets();
  renderAgendas();
}
function renderHome() {
  const rows = agendas
    .slice(0, 5)
    .map(
      (a) =>
        `<tr><td>${formatDate(a.data)}</td><td>${a.hora}</td><td>${a.tutor_nome}</td><td>${a.pet_nome}</td><td>${a.tipo}</td><td><span class="status ${a.status === "Confirmado" ? "confirmado" : ""}">${a.status}</span></td></tr>`,
    )
    .join("");
  $("#homeAgenda").innerHTML =
    rows || '<tr><td colspan="6">Nenhum agendamento cadastrado</td></tr>';
}
function formatDate(s) {
  if (!s) return "";
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
}
function renderTutors(rows = tutores) {
  $("#tutorRows").innerHTML =
    rows
      .map(
        (t) =>
          `<tr><td><strong>${esc(t.nome)}</strong></td><td>${cpfMask(t.cpf)}</td><td>${esc(t.telefone || "-")}</td><td>${esc(t.email || "-")}</td><td><button class="table-action" onclick="openTutor(${t.id})">Editar</button></td></tr>`,
      )
      .join("") || '<tr><td colspan="5">Nenhum tutor encontrado</td></tr>';
}
function renderPets() {
  $("#petRows").innerHTML =
    pets
      .map(
        (p) =>
          `<tr><td><strong>${esc(p.nome)}</strong></td><td>${esc(p.especie)}</td><td>${esc(p.raca || "-")}</td><td>${p.idade || "-"} anos</td><td>${esc(p.tutor_nome || tutores.find((t) => t.id === p.tutor_id)?.nome || "-")}</td><td><button class="table-action" onclick="openPet(${p.id})">Editar</button></td></tr>`,
      )
      .join("") || '<tr><td colspan="6">Nenhum pet encontrado</td></tr>';
}
function renderAgendas() {
  $("#agendaRows").innerHTML =
    agendas
      .map(
        (a) =>
          `<tr><td>${formatDate(a.data)}</td><td>${a.hora}</td><td>${esc(a.tutor_nome)}</td><td>${esc(a.pet_nome)}</td><td>${esc(a.tipo)}</td><td><span class="status ${a.status === "Confirmado" ? "confirmado" : ""}">${esc(a.status)}</span></td><td><button class="table-action" onclick="openAgenda(${a.id})">Editar</button></td></tr>`,
      )
      .join("") ||
    '<tr><td colspan="7">Nenhum agendamento encontrado</td></tr>';
}
$("#searchTutor").addEventListener("input", async (e) => {
  const q = e.target.value.trim();
  tutores = await api(
    "/api/tutores" + (q ? "?q=" + encodeURIComponent(q) : ""),
  );
  renderTutors(tutores);
});
function esc(v) {
  return String(v ?? "").replace(
    /[&<>'"]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        c
      ],
  );
}
function cpfMask(v) {
  const s = String(v || "").replace(/\D/g, "");
  return s.length === 11
    ? s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
    : v;
}
function modal(title, body, actions = "") {
  $("#modal").innerHTML =
    `<div class="modal"><h2>${title}</h2>${body}<div class="modal-actions"><button class="btn btn-light" onclick="closeModal()">Cancelar</button>${actions}</div></div>`;
  $("#modal").classList.remove("hidden");
}
function closeModal() {
  $("#modal").classList.add("hidden");
}
function openTutor(id) {
  const t = id ? tutores.find((x) => x.id === id) : null;
  modal(
    t ? "Editar tutor" : "Novo tutor",
    `<div class="grid-form"><div class="field full"><label>Nome completo</label><input id="tmNome" value="${esc(t?.nome || "")}"></div><div class="field"><label>CPF</label><input id="tmCpf" value="${esc(t ? cpfMask(t.cpf) : "")}"></div><div class="field"><label>Telefone</label><input id="tmTel" value="${esc(t?.telefone || "")}"></div><div class="field full"><label>E-mail</label><input id="tmEmail" type="email" value="${esc(t?.email || "")}"></div></div>`,
    `<button class="btn btn-primary" onclick="saveTutor(${id || 0})">Salvar</button>`,
  );
}
async function saveTutor(id) {
  const data = {
    nome: $("#tmNome").value,
    cpf: $("#tmCpf").value,
    telefone: $("#tmTel").value,
    email: $("#tmEmail").value,
  };
  if (!data.nome) return;
  try {
    if (id)
      await api("/api/tutores/" + id, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    else
      await api("/api/tutores", { method: "POST", body: JSON.stringify(data) });
    closeModal();
    await loadAll();
    showPage("tutores");
  } catch (e) {
    alert(e.message);
  }
}
function openPet(id) {
  const p = id ? pets.find((x) => x.id === id) : null;
  modal(
    p ? "Editar pet" : "Novo pet",
    `<div class="grid-form"><div class="field"><label>Nome</label><input id="pmNome" value="${esc(p?.nome || "")}"></div><div class="field"><label>Espécie</label><select id="pmEsp"><option ${p?.especie === "Cão" ? "selected" : ""}>Cão</option><option ${p?.especie === "Gato" ? "selected" : ""}>Gato</option><option ${p?.especie === "Ave" ? "selected" : ""}>Ave</option><option ${p?.especie === "Outro" ? "selected" : ""}>Outro</option></select></div><div class="field"><label>Raça</label><input id="pmRaca" value="${esc(p?.raca || "")}"></div><div class="field"><label>Idade</label><input id="pmIdade" type="number" value="${p?.idade || ""}"></div><div class="field full"><label>Tutor</label><select id="pmTutor">${tutores.map((t) => `<option value="${t.id}" ${p?.tutor_id === t.id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></div></div>`,
    `<button class="btn btn-primary" onclick="savePet(${id || 0})">Salvar</button>`,
  );
}
async function savePet(id) {
  const data = {
    nome: $("#pmNome").value,
    especie: $("#pmEsp").value,
    raca: $("#pmRaca").value,
    idade: $("#pmIdade").value,
    tutor_id: $("#pmTutor").value,
  };
  try {
    if (id)
      await api("/api/pets/" + id, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    else await api("/api/pets", { method: "POST", body: JSON.stringify(data) });
    closeModal();
    await loadAll();
    showPage("pets");
  } catch (e) {
    alert(e.message);
  }
}
function openAgenda(id) {
  const a = id ? agendas.find((x) => x.id === id) : null;
  modal(
    a ? "Editar agendamento" : "Novo agendamento",
    `<div class="grid-form"><div class="field full"><label>Pet</label><select id="amPet" ${a ? "disabled" : ""}>${pets.map((p) => `<option value="${p.id}" ${a?.pet_id === p.id ? "selected" : ""}>${esc(p.nome)} — ${esc(p.tutor_nome || "")}</option>`).join("")}</select></div><div class="field"><label>Data</label><input id="amData" type="date" value="${a?.data || ""}"></div><div class="field"><label>Horário</label><input id="amHora" type="time" value="${a?.hora || "09:00"}"></div><div class="field full"><label>Tipo</label><select id="amTipo"><option ${a?.tipo === "Consulta" ? "selected" : ""}>Consulta</option><option ${a?.tipo === "Vacinação" ? "selected" : ""}>Vacinação</option><option ${a?.tipo === "Retorno" ? "selected" : ""}>Retorno</option></select></div><div class="field full"><label>Status</label><select id="amStatus"><option ${a?.status === "Agendado" ? "selected" : ""}>Agendado</option><option ${a?.status === "Confirmado" ? "selected" : ""}>Confirmado</option></select></div></div>`,
    `<button class="btn btn-primary" onclick="saveAgenda(${id || 0})">Salvar</button>`,
  );
}
async function saveAgenda(id) {
  const data = {
    pet_id: $("#amPet").value,
    data: $("#amData").value,
    hora: $("#amHora").value,
    tipo: $("#amTipo").value,
    status: $("#amStatus").value,
  };
  try {
    if (id)
      await api("/api/agendamentos/" + id, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    else
      await api("/api/agendamentos", {
        method: "POST",
        body: JSON.stringify(data),
      });
    closeModal();
    await loadAll();
    showPage("agendamentos");
  } catch (e) {
    alert(e.message);
  }
}
