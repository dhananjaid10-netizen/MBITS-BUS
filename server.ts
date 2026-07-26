import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini Client server-side with user agent telemetry
let ai: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!ai && process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "College Bus Tracker API" });
});

// AI Endpoint 1: Campus Transit Assistant Chatbot
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, history, currentRouteContext } = req.body;
    const client = getGeminiClient();

    if (!client) {
      return res.status(503).json({
        reply: "AI Service is operating in offline mode. Please ensure GEMINI_API_KEY is configured in Secrets.",
      });
    }

    const systemInstruction = `You are "TransitBot", the official AI Assistant for the College Campus Bus Tracker.
Your job is to answer student and staff queries about bus schedules, routes, stops, traffic conditions, alternate boarding recommendations, and campus transport policies.
Be friendly, accurate, concise, and helpful. Use bullet points or short paragraphs.

Current Campus Context:
${currentRouteContext ? JSON.stringify(currentRouteContext) : "Standard college bus routes operating: Route 1 (City Express), Route 2 (West Campus Shuttle), Route 3 (Metro Link)."}`;

    const response = await client.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        { role: "user", parts: [{ text: `${systemInstruction}\n\nUser Question: ${message}` }] }
      ]
    });

    res.json({ reply: response.text || "I'm sorry, I couldn't generate a response." });
  } catch (err: any) {
    console.error("AI Chat Error:", err);
    res.status(500).json({ error: "Failed to query AI Assistant", details: err?.message });
  }
});

// AI Endpoint 2: Predictive ETA & Delay Analyzer
app.post("/api/ai/predict-eta", async (req, res) => {
  try {
    const { busNumber, routeName, currentStop, targetStop, trafficLevel, weather, historicalDelayMins } = req.body;
    const client = getGeminiClient();

    if (!client) {
      return res.json({
        predictedExtraMins: trafficLevel === 'heavy' ? 8 : trafficLevel === 'moderate' ? 4 : 0,
        confidence: "Medium (Offline Rule-Based)",
        reasoning: "Rule-based estimation based on traffic conditions.",
        alternateStopSuggestion: "Campus South Gate (5 min walk)"
      });
    }

    const prompt = `Calculate intelligent ETA prediction and alternate boarding stop suggestions for campus bus.
Data:
- Bus: ${busNumber} (${routeName})
- From: ${currentStop} -> To: ${targetStop}
- Current Traffic: ${trafficLevel}
- Weather: ${weather}
- Past Average Delay: ${historicalDelayMins} minutes

Respond in raw JSON format matching this schema:
{
  "predictedExtraMins": number,
  "confidence": "High" | "Medium" | "Low",
  "reasoning": "brief 1-2 sentence explanation",
  "alternateStopSuggestion": "recommended stop or None"
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (err: any) {
    console.error("AI Predict ETA Error:", err);
    res.json({
      predictedExtraMins: 3,
      confidence: "Estimated",
      reasoning: "Estimated using baseline travel parameters.",
      alternateStopSuggestion: "Main Gate Bus Shelter"
    });
  }
});

// AI Endpoint 3: Maintenance Risk Predictor for Admin
app.post("/api/ai/predict-maintenance", async (req, res) => {
  try {
    const { busData } = req.body;
    const client = getGeminiClient();

    if (!client) {
      return res.json({
        riskLevel: "Moderate",
        recommendations: ["Check tire pressure", "Schedule oil change within 500 km"],
        healthScore: 82
      });
    }

    const prompt = `Analyze this college bus's telemetry and trip logs to predict maintenance requirements:
${JSON.stringify(busData)}

Return JSON format:
{
  "riskLevel": "Low" | "Moderate" | "High" | "Critical",
  "healthScore": number (0 to 100),
  "recommendations": ["list of key maintenance actions"]
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (err: any) {
    res.json({
      riskLevel: "Low",
      healthScore: 88,
      recommendations: ["Routine 10,000 km inspection due soon", "Brake pad thickness check"]
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚌 College Bus Tracker server listening on port ${PORT}`);
  });
}

startServer();
