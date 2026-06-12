import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Persistent Prospects File Location
const PROSPECTS_FILE = path.join(process.cwd(), "prospects.json");

// Helper to read prospects
function readProspects(): any[] {
  try {
    if (fs.existsSync(PROSPECTS_FILE)) {
      const data = fs.readFileSync(PROSPECTS_FILE, "utf-8");
      return JSON.parse(data || "[]");
    }
  } catch (err) {
    console.error("Error reading prospects.json:", err);
  }
  return [];
}

// Helper to write prospects
function writeProspects(prospects: any[]): boolean {
  try {
    fs.writeFileSync(PROSPECTS_FILE, JSON.stringify(prospects, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error writing prospects.json:", err);
    return false;
  }
}

// Lazy Gemini API Client Initialization
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set. Please add it via Settings > Secrets.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

// API Routes
// 1. Get prospects database
app.get("/api/prospects", (req, res) => {
  const prospects = readProspects();
  res.json({ prospects });
});

// 2. Save prospects database
app.post("/api/prospects", (req, res) => {
  const { prospects } = req.body;
  if (!Array.isArray(prospects)) {
    return res.status(400).json({ error: "Invalid data format. Expected an array of prospects." });
  }
  const success = writeProspects(prospects);
  if (success) {
    res.json({ success: true, count: prospects.length });
  } else {
    res.status(500).json({ error: "Failed to persist database to prospects.json" });
  }
});

// 3. Reset/Clear prospects database
app.delete("/api/prospects", (req, res) => {
  const success = writeProspects([]);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: "Failed to clear prospects database." });
  }
});

// 4. Analyze individual domain using Gemini 3.5 Flash
app.post("/api/analyze-domain", async (req, res) => {
  try {
    const { 
      domain, 
      websiteName, 
      da, 
      traffic, 
      notes: userNotes,
      campaignBrandName,
      campaignBrandDomain,
      campaignBrandDesc
    } = req.body;

    if (!domain) {
      return res.status(400).json({ error: "Domain parameter is required." });
    }

    const ai = getGeminiClient();

    const brandName = campaignBrandName || "Putchlinkr";
    const brandDomain = campaignBrandDomain || "putchlinkr.com";
    const brandDesc = campaignBrandDesc || "Putchlinkr is a premium backlink prospecting and partnership program focused on high authority guest blogging, expert features, and digital marketing collaborations.";

    // Prompt engineered to handle classification, priority, contact discovery, and draft emails.
    const prompt = `Perform a comprehensive backlink prospecting and outreach analysis for the domain: "${domain}" (Website Name hint: "${websiteName || 'Unknown'}").
We are designing this outreach on behalf of our company/client campaign:
- Brand Name: "${brandName}"
- Brand Domain: "${brandDomain}"
- Brand/Offer Description: "${brandDesc}"

Your instructions are:
1. Niche & Industry Focus: Find out what this website focuses on (e.g., Mom/Parenting blog, Veterinary care, Tech startup, Lifestyle travel, Gardening, General business magazine, directory, etc.).
2. Relevance to "${brandName}" (${brandDomain}): Rate it on a scale of 1 to 10. Explain specifically how its audience or content links or aligns with our brand offer and target customer profile (e.g., overlapping audience interest, complementary resources, direct niche crossover, etc.).
3. Outreach Category Fit: Map it to one or most of these opportunities: Guest Post, Resource Page, Link Insertion, Partnership, Product Review, Directory Listing, Other. Pick the best fitting ones.
4. Priority Score calculation: Generate a score from 1 to 100. Weigh relevance highly (e.g. relevance * 7), plus small factors for authority (Domain Authority parameter was provided as: ${da || 30}) and estimated traffic (${traffic || 'Unknown'}).
5. Contact Discovery: Use search or your internal knowledge to suggest the most appropriate outreach target contact page URL (e.g., "${domain}/write-for-us", "${domain}/contact", "/about"), contact name (e.g., editor name, owner, or Editorial Director), and likely contact email address. If no specific email is found, guess/suggest standard ones like "editor@${domain}", "info@${domain}", "hello@${domain}" or leave placeholder.
6. Prospecting Notes: Give bulleted feedback on what makes them a good prospect, and propose a specific blog topic, content asset, or section of their site that they could link to us from (for instance, a helpful resource guide, a joint research topic, an expert guest essay, or specific services list).
7. Draft customized Outreach Email: Draft a highly professional, inviting, and personalized email pitching a partnership from "${brandName}" representing "${brandDomain}". Suggest a collaboration relevant to the chosen outreach category (e.g., if Guest Post, suggest 3 tailored article titles. If Resource Page, mention our detailed guides. If Product Review or Partnership, offer to send a premium service demo/access or high value resource). Ensure the email reads organically, is short, and contains brackets [like this] for any parts to review or customise.
8. Subject Lines: Provide exactly 3 compelling, click-worthy subject line options.
9. Domain Authority Estimate: Provide your best professional, realistic estimate of the domain's Domain Authority (DA/DR) on a scale of 1 to 100 based on its relative brand power, historical profile, backlinks, and popularity. If you're highly familiar with the domain, use a precise estimate; otherwise, estimate a sensible niche value (e.g. 50-80 for popular sites, 20-40 for smaller blogs).
10. Estimated Search Traffic: Provide your best estimate of the domain's estimated monthly organic search traffic, e.g. "120K", "15K", "2.1M", or "Low (under 5k)".

Analyze using Google Search grounding to retrieve real and up-to-date information about the domain.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "websiteName",
            "niche",
            "relevanceScore",
            "relevanceExplanation",
            "categories",
            "priorityScore",
            "contactName",
            "contactEmail",
            "contactPageUrl",
            "notes",
            "emailSubjectOptions",
            "emailBody",
            "estimatedDomainAuthority",
            "estimatedTraffic"
          ],
          properties: {
            websiteName: { type: Type.STRING, description: "Normalized user-friendly name of the blog or business" },
            niche: { type: Type.STRING, description: "Niche category (e.g., Business Operations, Tech & Software, Family & Lifestyle, Veterinary Health)" },
            relevanceScore: { type: Type.INTEGER, description: "Relativity score from 1 (unrelated) to 10 (perfect fit)" },
            relevanceExplanation: { type: Type.STRING, description: "Short explanation for campaign and company relevance" },
            categories: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Opportunities chosen from [Guest Post, Resource Page, Link Insertion, Partnership, Product Review, Directory Listing, Other]"
            },
            priorityScore: { type: Type.INTEGER, description: "A calculated rating out of 100" },
            contactName: { type: Type.STRING, description: "Discovered name, owner, or position title of contact" },
            contactEmail: { type: Type.STRING, description: "Discovered email address or standard contact endpoint" },
            contactPageUrl: { type: Type.STRING, description: "The relative or absolute contact/about webpage link" },
            notes: { type: Type.STRING, description: "Brief bullet points detailing the pitch angle and editorial hooks" },
            emailSubjectOptions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly three compelling subject line formulations"
            },
            emailBody: { type: Type.STRING, description: "The copy-ready personalized email outreach text containing brackets [like this] for any parts to review or customise" },
            estimatedDomainAuthority: { type: Type.INTEGER, description: "Your best professional estimate of the domain's Domain Authority (DA/DR) from 1 to 100" },
            estimatedTraffic: { type: Type.STRING, description: "Your best estimate of the domain's monthly organic search traffic, e.g. '15K', '120K', '2.5M', or 'Low (under 5k)'" }
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini API");
    }

    const data = JSON.parse(text);
    res.json(data);
  } catch (error: any) {
    console.error("Gemini domain analysis failed:", error);
    res.status(500).json({ error: error.message || "Failed to analyze target domain" });
  }
});

// Configure Vite middleware or serve static files
async function setupServer() {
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
    console.log(`Putchlinkr CRM server booting up on port ${PORT}`);
  });
}

setupServer();
