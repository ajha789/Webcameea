import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertConversationSchema, insertMessageSchema, insertCodeSnippetSchema } from "@shared/schema";
import { z } from "zod";
import { GoogleGenerativeAI } from "@google/generative-ai";

const openRouterApiKey = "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";
// Read the Gemini API key from an environment variable if available.
// Falling back to a built‑in default makes it easier to run the app without
// additional configuration. The default below has been replaced with the
// user‑supplied key provided via the project specification.
const geminiApiKey = process.env.GEMINI_API_KEY || "AIzaSyCHO5bAoNxUe_EznjZ4fruGlsSET-oIvSg";
const genAI = new GoogleGenerativeAI(geminiApiKey);

async function callGemini(userMessage: string) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(userMessage);
    const response = await result.response;
    return response.text();
  } catch (error) {
    if (error.toString().includes("quota") || error.toString().includes("429")) {
      throw new Error("Gemini API quota exceeded. Please try GPT-4 or wait for quota reset.");
    }
    throw new Error(`Gemini API error: ${error}`);
  }
}

async function callOpenRouter(model: string, messages: Array<{ role: string; content: string }>) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openRouterApiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.REPLIT_DOMAINS?.split(',')[0] || "http://localhost:5000",
      "X-Title": "AI Code Assistant"
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 500,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Get conversations for a user (for now, we'll use a mock user)
  app.get("/api/conversations", async (req, res) => {
    try {
      // For simplicity, using a mock user ID
      const mockUserId = "mock-user-1";
      const conversations = await storage.getConversationsByUser(mockUserId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Create a new conversation
  app.post("/api/conversations", async (req, res) => {
    try {
      const data = insertConversationSchema.parse(req.body);
      const mockUserId = "mock-user-1";
      
      const conversation = await storage.createConversation({
        ...data,
        userId: mockUserId,
      });
      
      res.json(conversation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid conversation data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create conversation" });
      }
    }
  });

  // Get messages for a conversation
  app.get("/api/conversations/:id/messages", async (req, res) => {
    try {
      const conversationId = req.params.id;
      const messages = await storage.getMessagesByConversation(conversationId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send a message and get AI response
  app.post("/api/conversations/:id/messages", async (req, res) => {
    try {
      const conversationId = req.params.id;
      const { content, model } = req.body;

      if (!content || typeof content !== 'string') {
        return res.status(400).json({ error: "Message content is required" });
      }

      // Save user message
      const userMessage = await storage.createMessage({
        conversationId,
        role: "user",
        content,
      });

      // Get conversation history
      const messages = await storage.getMessagesByConversation(conversationId);
      const conversation = await storage.getConversation(conversationId);
      
      const aiModel = model || conversation?.model || "google/gemini-1.5-flash";

      console.log(`Using AI model: ${aiModel}`);

      let aiContent: string;
      
      if (aiModel === "google/gemini-1.5-pro") {
        // Use Gemini API directly
        console.log("Calling Gemini API directly");
        aiContent = await callGemini(content);
      } else if (aiModel === "deepseek/deepseek-r1") {
        // Use Gemini API for DeepSeek with deep research prompt
        console.log("Calling Gemini API for DeepSeek with deep research prompt");
        const deepResearchPrompt = `You are an AI assistant specializing in deep research and comprehensive analysis. Provide detailed, well-researched responses with thorough explanations and multiple perspectives when relevant. 

User query: ${content}`;
        aiContent = await callGemini(deepResearchPrompt);
      } else {
        // Use OpenRouter for other models
        console.log("Calling OpenRouter API");
        
        // Prepare messages for OpenRouter
        const openRouterMessages = messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        }));

        // Add system message for coding context
        const systemMessage = {
          role: "system",
          content: "You are a helpful AI coding assistant. Provide clear, concise answers about programming, code examples, and technical solutions. Format code blocks with proper syntax highlighting when applicable."
        };

        const aiResponse = await callOpenRouter(aiModel, [systemMessage, ...openRouterMessages]);
        aiContent = aiResponse.choices?.[0]?.message?.content;
        if (!aiContent) {
          throw new Error("No response from AI model");
        }
      }

      // Save AI response
      const aiMessage = await storage.createMessage({
        conversationId,
        role: "assistant",
        content: aiContent,
      });

      // Update conversation timestamp
      await storage.updateConversation(conversationId, { updatedAt: new Date() });

      res.json({
        userMessage,
        aiMessage,
      });
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ 
        error: "Failed to process message",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Save code snippet
  app.post("/api/conversations/:id/code", async (req, res) => {
    try {
      const conversationId = req.params.id;
      const data = insertCodeSnippetSchema.parse({
        ...req.body,
        conversationId,
      });
      
      const snippet = await storage.createCodeSnippet(data);
      res.json(snippet);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid code snippet data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to save code snippet" });
      }
    }
  });

  // Get code snippets for a conversation
  app.get("/api/conversations/:id/code", async (req, res) => {
    try {
      const conversationId = req.params.id;
      const snippets = await storage.getCodeSnippetsByConversation(conversationId);
      res.json(snippets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch code snippets" });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "OK", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
