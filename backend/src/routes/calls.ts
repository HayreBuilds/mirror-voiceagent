import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { generateAgentResponse, checkTopicRelevance, detectJailbreak } from "../services/nvidia";
import { db } from "../index";

const router = Router();
const activeCalls = new Map<string, Array<{ role: string; content: string }>>();

// POST /api/calls/start - Start a call session
router.post("/start", async (req: Request, res: Response) => {
  try {
    const { agentId, callerNumber } = req.body;
    if (!agentId) return res.status(400).json({ error: "agentId required" });

    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(agentId) as any;
    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const callId = uuidv4();
    activeCalls.set(callId, []);
    db.prepare("INSERT INTO calls (id, agent_id, caller_number) VALUES (?, ?, ?)").run(callId, agentId, callerNumber ?? "unknown");

    res.json({ callId, agentName: agent.name, greeting: `Hello! You've reached ${agent.name}. How can I help you today?` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/calls/:id/message - Send a message in an active call
router.post("/:id/message", async (req: Request, res: Response) => {
  try {
    const { message, agentId } = req.body;
    if (!message || !agentId) return res.status(400).json({ error: "message and agentId required" });

    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(agentId) as any;
    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const history = activeCalls.get(req.params.id) ?? [];

    // Safety checks
    const isJailbreak = await detectJailbreak(message).catch(() => false);
    if (isJailbreak) return res.json({ response: "I'm sorry, I can only help with legitimate inquiries. How can I assist you today?", flagged: true });

    const isOnTopic = await checkTopicRelevance(message, agent.allowed_topics ?? agent.business_type).catch(() => true);
    if (!isOnTopic) return res.json({ response: `I specialize in ${agent.business_type} topics. Is there something specific I can help you with?`, flagged: false });

    // Generate response
    const response = await generateAgentResponse(message, {
      name: agent.name,
      businessType: agent.business_type,
      instructions: agent.instructions,
      faqContext: agent.faq_context,
    }, history);

    // Update history
    history.push({ role: "user", content: message }, { role: "assistant", content: response });
    activeCalls.set(req.params.id, history.slice(-20)); // Keep last 20 turns

    // Check for escalation intent
    const needsEscalation = response.toLowerCase().includes("transfer") || response.toLowerCase().includes("human agent");

    res.json({ response, needsEscalation, turnCount: history.length / 2 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/calls/:id/end
router.post("/:id/end", (req: Request, res: Response) => {
  const history = activeCalls.get(req.params.id) ?? [];
  const transcript = history.map(m => `${m.role}: ${m.content}`).join("\n");
  db.prepare("UPDATE calls SET transcript = ?, duration_seconds = ? WHERE id = ?").run(transcript, history.length * 15, req.params.id);
  activeCalls.delete(req.params.id);
  res.json({ success: true, transcript, turnCount: history.length / 2 });
});

// GET /api/calls
router.get("/", (_req: Request, res: Response) => {
  const calls = db.prepare("SELECT id, agent_id, caller_number, duration_seconds, escalated, created_at FROM calls ORDER BY created_at DESC LIMIT 50").all();
  res.json({ calls });
});

export default router;
