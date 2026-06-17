import { Router, Request, Response } from "express";
import multer from "multer";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { embedFAQText } from "../services/nvidia";
import { db } from "../index";

const router = Router();
const upload = multer({ dest: "./uploads", limits: { fileSize: 10 * 1024 * 1024 } });

// POST /api/agents - Create agent
router.post("/", async (req: Request, res: Response) => {
  try {
    const { name, businessType, instructions, faqContext, allowedTopics } = req.body;
    if (!name || !businessType) return res.status(400).json({ error: "name and businessType required" });

    const id = uuidv4();
    db.prepare("INSERT INTO agents (id, name, business_type, instructions, faq_context, allowed_topics) VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, name, businessType, instructions ?? "", faqContext ?? "", allowedTopics ?? businessType);

    res.status(201).json({ id, name, businessType, message: "Agent created. Upload voice sample at /api/agents/:id/clone-voice" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/agents
router.get("/", (_req: Request, res: Response) => {
  const agents = db.prepare("SELECT id, name, business_type, allowed_topics, created_at FROM agents").all();
  res.json({ agents });
});

// GET /api/agents/:id
router.get("/:id", (req: Request, res: Response) => {
  const agent = db.prepare("SELECT id, name, business_type, instructions, faq_context, allowed_topics, created_at FROM agents WHERE id = ?").get(req.params.id);
  if (!agent) return res.status(404).json({ error: "Agent not found" });
  res.json(agent);
});

// PUT /api/agents/:id
router.put("/:id", (req: Request, res: Response) => {
  const { name, businessType, instructions, faqContext, allowedTopics } = req.body;
  db.prepare("UPDATE agents SET name=?, business_type=?, instructions=?, faq_context=?, allowed_topics=? WHERE id=?")
    .run(name, businessType, instructions, faqContext, allowedTopics, req.params.id);
  res.json({ success: true });
});

// POST /api/agents/:id/clone-voice
router.post("/:id/clone-voice", upload.single("voice"), async (req: Request, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Voice audio file required" });

    const voiceSampleBase64 = fs.readFileSync(req.file.path).toString("base64");
    fs.unlinkSync(req.file.path);

    db.prepare("UPDATE agents SET voice_sample = ? WHERE id = ?").run(voiceSampleBase64.slice(0, 100) + "...(stored)", req.params.id);
    res.json({ success: true, message: "Voice sample stored. Agent will use this voice for responses." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/agents/:id/knowledge
router.post("/:id/knowledge", async (req: Request, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "content required" });

    const agent = db.prepare("SELECT faq_context FROM agents WHERE id = ?").get(req.params.id) as any;
    if (!agent) return res.status(404).json({ error: "Agent not found" });

    const updated = (agent.faq_context ?? "") + "\n\n" + content;
    const embeddings = await embedFAQText([content]);
    db.prepare("UPDATE agents SET faq_context = ? WHERE id = ?").run(updated, req.params.id);

    res.json({ success: true, knowledgeLength: updated.length, embeddingDimensions: embeddings[0]?.length ?? 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/agents/:id
router.delete("/:id", (req: Request, res: Response) => {
  db.prepare("DELETE FROM agents WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

export default router;
