const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { Pool } = require("pg");
const rateLimit = require("express-rate-limit");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const DATABASE_URL = process.env.DATABASE_URL;
const FRONTEND_URL = process.env.FRONTEND_URL;

if (!ADMIN_TOKEN || ADMIN_TOKEN.length < 16) {
  console.error("Configure ADMIN_TOKEN no Render com uma senha aleatória de pelo menos 16 caracteres.");
  process.exit(1);
}
if (!DATABASE_URL) {
  console.error("Configure DATABASE_URL com a connection string do Neon.");
  process.exit(1);
}

const allowedOrigins = (FRONTEND_URL || "").split(",").map(s => s.trim()).filter(Boolean);
const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000
});

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      callback(new Error("Origem não permitida"));
    },
    methods: ["GET", "POST"]
  }
});

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost(:\\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    callback(new Error("Origem não permitida"));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "x-admin-token"]
}));
app.use(express.json({ limit: "10kb" }));

function safeTokenMatch(candidate) {
  if (typeof candidate !== "string") return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(ADMIN_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function isAdmin(req) {
  return safeTokenMatch(req.get("x-admin-token"));
}

const sendLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Muitas tentativas. Aguarde um minuto e tente novamente." }
});

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.post("/api/messages", sendLimiter, async (req, res) => {
  const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
  if (!message) return res.status(400).json({ error: "Digite uma mensagem." });
  if (message.length > 3000) return res.status(400).json({ error: "Máximo de 3000 caracteres." });

  try {
    const result = await pool.query(
      "INSERT INTO messages (message) VALUES ($1) RETURNING id, message, created_at",
      [message]
    );
    const row = result.rows[0];
    const entry = {
      id: row.id,
      message: row.message,
      createdAt: row.created_at
    };
    io.to("admins").emit("new-message", entry);
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Erro ao salvar mensagem:", error.message);
    res.status(500).json({ error: "Não foi possível salvar a mensagem." });
  }
});

app.get("/api/messages", async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "Não autorizado." });
  try {
    const result = await pool.query(
      "SELECT id, message, created_at FROM messages ORDER BY created_at DESC LIMIT 1000"
    );
    res.json(result.rows.map(row => ({
      id: row.id,
      message: row.message,
      createdAt: row.created_at
    })));
  } catch (error) {
    console.error("Erro ao consultar mensagens:", error.message);
    res.status(500).json({ error: "Não foi possível carregar as mensagens." });
  }
});

io.use((socket, next) => {
  if (safeTokenMatch(socket.handshake.auth?.token)) return next();
  next(new Error("Não autorizado"));
});
io.on("connection", socket => socket.join("admins"));

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id BIGSERIAL PRIMARY KEY,
      message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 3000),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  server.listen(PORT, "0.0.0.0", () => console.log(`API online na porta ${PORT}`));
}
start().catch(error => {
  console.error("Falha ao iniciar:", error);
  process.exit(1);
});

process.on("SIGTERM", async () => {
  server.close();
  await pool.end();
  process.exit(0);
});
