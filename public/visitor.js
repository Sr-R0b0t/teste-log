const API_URL = (window.APP_CONFIG?.API_URL || "").replace(/\/$/, "");
const form = document.querySelector("#message-form");
const field = document.querySelector("#message");
const button = document.querySelector("#send-button");
const feedback = document.querySelector("#feedback");
const counter = document.querySelector("#counter");

field.addEventListener("input", () => counter.textContent = `${field.value.length}/3000`);
form.addEventListener("submit", async event => {
  event.preventDefault();
  const message = field.value.trim();
  feedback.className = "feedback";
  if (!API_URL || API_URL.includes("COLOQUE-SUA-URL")) {
    feedback.textContent = "O site ainda não foi conectado ao servidor. Configure a URL do Render em config.js.";
    feedback.className = "feedback error";
    return;
  }
  if (!message) { feedback.textContent = "Digite uma mensagem."; return; }
  button.disabled = true;
  button.textContent = "Enviando...";
  try {
    const response = await fetch(`${API_URL}/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Falha no envio.");
    form.reset();
    counter.textContent = "0/3000";
    feedback.textContent = "Mensagem enviada com sucesso.";
    feedback.className = "feedback success";
  } catch (error) {
    feedback.textContent = error.message || "Não foi possível conectar ao servidor.";
    feedback.className = "feedback error";
  } finally {
    button.disabled = false;
    button.textContent = "Enviar mensagem";
  }
});