const API_URL = (window.APP_CONFIG?.API_URL || "").replace(/\/$/, "");
const loginCard = document.querySelector("#login-card");
const section = document.querySelector("#messages-section");
const loginForm = document.querySelector("#login-form");
const feedback = document.querySelector("#login-feedback");
const logoutButton = document.querySelector("#logout-button");
const list = document.querySelector("#messages");
const total = document.querySelector("#total");
const search = document.querySelector("#search");
const connectionStatus = document.querySelector("#connection-status");
let token = "";
let allMessages = [];
let socket = null;

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  feedback.className = "feedback";
  token = document.querySelector("#token").value;
  if (!API_URL || API_URL.includes("COLOQUE-SUA-URL")) {
    feedback.textContent = "Configure primeiro a URL do Render em config.js.";
    feedback.className = "feedback error";
    return;
  }
  try {
    const response = await fetch(`${API_URL}/api/messages`, { headers: { "x-admin-token": token } });
    if (!response.ok) throw new Error(response.status === 401 ? "Senha incorreta." : "Erro ao consultar o servidor.");
    allMessages = await response.json();
    loginCard.classList.add("hidden");
    section.classList.remove("hidden");
    logoutButton.classList.remove("hidden");
    render();
    connectRealtime();
  } catch (error) {
    feedback.textContent = error.message;
    feedback.className = "feedback error";
  }
});

function connectRealtime() {
  if (socket) socket.disconnect();
  socket = io(API_URL, { transports: ["websocket", "polling"], auth: { token } });
  socket.on("connect", () => {
    connectionStatus.textContent = "Conectado — recebendo novas mensagens em tempo real";
    connectionStatus.className = "connection-status online";
  });
  socket.on("disconnect", () => {
    connectionStatus.textContent = "Conexão interrompida. Tentando reconectar...";
    connectionStatus.className = "connection-status";
  });
  socket.on("connect_error", error => {
    connectionStatus.textContent = "Não foi possível conectar ao modo em tempo real.";
    connectionStatus.className = "connection-status offline";
    console.error(error.message);
  });
  socket.on("new-message", item => {
    allMessages.unshift(item);
    render();
  });
}

logoutButton.addEventListener("click", () => {
  if (socket) socket.disconnect();
  token = "";
  allMessages = [];
  document.querySelector("#token").value = "";
  section.classList.add("hidden");
  logoutButton.classList.add("hidden");
  loginCard.classList.remove("hidden");
  feedback.textContent = "Você saiu do painel.";
});
search.addEventListener("input", render);

function render() {
  total.textContent = allMessages.length;
  const term = search.value.trim().toLocaleLowerCase("pt-BR");
  const filtered = allMessages.filter(item => (item.message || "").toLocaleLowerCase("pt-BR").includes(term));
  if (!filtered.length) {
    list.innerHTML = '<p class="empty">Nenhuma mensagem encontrada.</p>';
    return;
  }
  list.replaceChildren(...filtered.map(item => {
    const card = document.createElement("article");
    card.className = "message-card";
    const meta = document.createElement("div");
    meta.className = "message-meta";
    const date = document.createElement("span");
    date.textContent = new Date(item.createdAt).toLocaleString("pt-BR");
    const id = document.createElement("span");
    id.textContent = `Registro #${item.id}`;
    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = item.message;
    meta.append(date, id);
    card.append(meta, body);
    return card;
  }));
}