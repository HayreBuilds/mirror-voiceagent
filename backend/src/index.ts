import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import Database from "better-sqlite3";
import { WebSocketServer } from "ws";
import http from "http";

dotenv.config();

import agentRoutes from "./routes/agents";
import callRoutes from "./routes/calls";

const app = express();
const PORT = parseInt(process.env.PORT ?? "3001");

const db = new Database(process.env.DB_PATH ?? "./db.sqlite");
db.exec(`
  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    business_type TEXT,
    instructions TEXT,
    faq_context TEXT,
    voice_sample TEXT,
    allowed_topics TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS calls (
    id TEXT PRIMARY KEY,
    agent_id TEXT,
    caller_number TEXT,
    duration_seconds INTEGER DEFAULT 0,
    transcript TEXT,
    resolution TEXT,
    escalated INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id)
  );
`);
export { db };

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*", credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(morgan("combined"));
app.use("/api/", rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use("/api/agents", agentRoutes);
app.use("/api/calls", callRoutes);

app.get("/api/health", (_req, res) => {
  const agents = (db.prepare("SELECT COUNT(*) as c FROM agents").get() as any).c;
  const calls = (db.prepare("SELECT COUNT(*) as c FROM calls").get() as any).c;
  res.json({ status: "ok", service: "VoiceAgent Builder API", agents, calls });
});

const server = http.createServer(app);

// WebSocket for real-time call simulation
const wss = new WebSocketServer({ server, path: "/ws/call" });
wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "connected", message: "Real-time call WebSocket ready" }));
  ws.on("message", (data) => {
    ws.send(JSON.stringify({ type: "echo", data: data.toString() }));
  });
});

server.listen(PORT, () => {
  console.log(`\n📞 VoiceAgent Builder API running on port ${PORT}`);
  console.log(`   NVIDIA Key: ${process.env.NVIDIA_API_KEY ? "✓ Configured" : "✗ Missing"}\n`);
});

export default app;
