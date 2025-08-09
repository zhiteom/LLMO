import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { securityMonitor } from "./security-monitor";
import { modelSelector } from "./ai-selector";
import { 
  insertModelSchema, 
  insertConversationSchema, 
  insertMessageSchema,
  insertSystemMetricsSchema
} from "@shared/schema";

export function createRoutes() {
  const app = express();
  const httpServer = createServer(app);

  // Middleware
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  // Security middleware
  app.use(async (req, res, next) => {
    const isSecure = await securityMonitor.isSecure("api_request", {
      path: req.path,
      method: req.method,
      userAgent: req.get("User-Agent")
    });

    if (!isSecure) {
      return res.status(403).json({ error: "Access denied by security policy" });
    }

    next();
  });

  // Logging middleware
  app.use((req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      const logData = `${req.method} ${req.originalUrl} ${res.statusCode} in ${duration}ms`;
      
      if (req.body && Object.keys(req.body).length > 0) {
        const bodyPreview = JSON.stringify(req.body).substring(0, 100);
        console.log(`${Date.now().toString().slice(-8)} [express] ${logData} :: ${bodyPreview}${Object.keys(req.body).length > 100 ? '...' : ''}`);
      } else {
        console.log(`${Date.now().toString().slice(-8)} [express] ${logData}`);
      }
    });
    
    next();
  });

  // Models endpoints
  app.get("/api/models", async (req, res) => {
    try {
      const models = await storage.getModels();
      res.json(models);
    } catch (error) {
      console.error("Get models error:", error);
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.get("/api/models/:id", async (req, res) => {
    try {
      const model = await storage.getModel(req.params.id);
      if (!model) {
        return res.status(404).json({ error: "Model not found" });
      }
      res.json(model);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch model" });
    }
  });

  app.post("/api/models", async (req, res) => {
    try {
      const modelData = insertModelSchema.parse(req.body);
      const model = await storage.createModel(modelData);
      res.status(201).json(model);
    } catch (error) {
      console.error("Create model error:", error);
      res.status(400).json({ error: "Invalid model data" });
    }
  });

  app.post("/api/models/:id/activate", async (req, res) => {
    try {
      const success = await storage.setActiveModel(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Model not found" });
      }
      
      const model = await storage.getModel(req.params.id);
      res.json(model);
    } catch (error) {
      res.status(500).json({ error: "Failed to activate model" });
    }
  });

  app.post("/api/models/:id/load", async (req, res) => {
    try {
      const model = await storage.updateModel(req.params.id, { isLoaded: true });
      if (!model) {
        return res.status(404).json({ error: "Model not found" });
      }
      res.json(model);
    } catch (error) {
      res.status(500).json({ error: "Failed to load model" });
    }
  });

  app.post("/api/models/:id/unload", async (req, res) => {
    try {
      const model = await storage.updateModel(req.params.id, { 
        isLoaded: false, 
        isActive: false 
      });
      if (!model) {
        return res.status(404).json({ error: "Model not found" });
      }
      res.json(model);
    } catch (error) {
      res.status(500).json({ error: "Failed to unload model" });
    }
  });

  app.post("/api/models/:id/restart", async (req, res) => {
    try {
      // Simulate restart by updating model timestamp
      const model = await storage.updateModel(req.params.id, { 
        config: { ...req.body.config, lastRestart: new Date() }
      });
      if (!model) {
        return res.status(404).json({ error: "Model not found" });
      }
      res.json(model);
    } catch (error) {
      res.status(500).json({ error: "Failed to restart model" });
    }
  });

  // Conversations endpoints
  app.get("/api/conversations", async (req, res) => {
    try {
      const userId = req.query.userId as string || "default-user";
      const conversations = await storage.getConversations(userId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:id", async (req, res) => {
    try {
      const conversation = await storage.getConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.post("/api/conversations", async (req, res) => {
    try {
      const conversationData = insertConversationSchema.parse(req.body);
      const conversation = await storage.createConversation(conversationData);
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Create conversation error:", error);
      res.status(400).json({ error: "Invalid conversation data" });
    }
  });

  // Messages endpoints
  app.get("/api/conversations/:id/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      console.error("Create message error:", error);
      res.status(400).json({ error: "Invalid message data" });
    }
  });

  // System metrics endpoint
  app.get("/api/metrics", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const metrics = await storage.getSystemMetrics(limit);
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  // AI Model Selection endpoint
  app.post("/api/ai/select-model", async (req, res) => {
    try {
      const { prompt, options } = req.body;
      const models = await storage.getModels();
      
      const taskAnalysis = await modelSelector.analyzeTask(prompt, options);
      const recommendation = await modelSelector.recommendModel(taskAnalysis, models);
      
      res.json({
        taskAnalysis,
        recommendation,
        availableModels: models.length
      });
    } catch (error) {
      console.error("Model selection error:", error);
      res.status(500).json({ error: "Failed to select optimal model" });
    }
  });

  // Security endpoints
  app.get("/api/security/events", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const events = securityMonitor.getSecurityEvents(limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch security events" });
    }
  });

  app.get("/api/security/approvals", async (req, res) => {
    try {
      const approvals = securityMonitor.getPendingApprovals();
      res.json(approvals);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch pending approvals" });
    }
  });

  app.post("/api/security/approvals/:id", async (req, res) => {
    try {
      const { approved, userResponse } = req.body;
      const success = await securityMonitor.handleApprovalResponse(
        req.params.id, 
        approved, 
        userResponse
      );
      res.json({ success });
    } catch (error) {
      res.status(500).json({ error: "Failed to handle approval" });
    }
  });

  // File upload and processing endpoint
  app.post("/api/files/process", async (req, res) => {
    try {
      // This would handle file uploads in a real implementation
      // For now, return a mock response
      res.json({
        id: `file-${Date.now()}`,
        status: "processing",
        message: "File processing started"
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to process file" });
    }
  });

  // Generate text endpoint (streaming)
  app.post("/api/generate", async (req, res) => {
    try {
      const { prompt, model_id, parameters } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Check for prompt injection
      const injectionCheck = securityMonitor.checkPromptInjection(prompt);
      if (injectionCheck.detected && injectionCheck.confidence > 0.8) {
        securityMonitor.logEvent({
          type: "suspicious_prompt",
          severity: "high",
          source: "generate_endpoint",
          details: {
            action: "prompt_blocked",
            reason: "High confidence prompt injection detected",
            blocked: true
          }
        });
        
        return res.status(400).json({ 
          error: "Prompt contains potentially harmful content",
          threats: injectionCheck.threats
        });
      }

      // Set up Server-Sent Events
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      });

      // Auto-select model if enabled
      let activeModel;
      if (model_id) {
        activeModel = await storage.getModel(model_id);
      } else {
        const models = await storage.getModels();
        activeModel = models.find(m => m.isActive);
      }

      if (!activeModel) {
        res.write(`data: ${JSON.stringify({ error: "No active model available", done: true })}\n\n`);
        res.end();
        return;
      }

      // Simulate streaming response (in production, integrate with actual LLM backend)
      const words = prompt.split(' ');
      const response = `Based on your request: "${prompt.slice(0, 100)}...", here's a helpful response from ${activeModel.name}. This would be generated by the actual model in production.`;
      const responseWords = response.split(' ');
      
      for (let i = 0; i < responseWords.length; i++) {
        const word = responseWords[i];
        res.write(`data: ${JSON.stringify({ 
          token: word + (i < responseWords.length - 1 ? ' ' : ''), 
          done: false,
          model: activeModel.name,
          tokensPerSecond: 25
        })}\n\n`);
        await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
      }

      res.write(`data: ${JSON.stringify({ token: '', done: true })}\n\n`);
      res.end();

    } catch (error) {
      console.error("Generation error:", error);
      res.status(500).json({ error: "Failed to generate text" });
    }
  });

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection');

    // Send initial system status
    ws.send(JSON.stringify({
      type: 'system_status',
      data: {
        connected: true,
        timestamp: new Date().toISOString()
      }
    }));

    // Simulate real-time metrics updates
    const metricsInterval = setInterval(async () => {
      if (ws.readyState === WebSocket.OPEN) {
        const metrics = {
          cpuUsage: Math.random() * 100,
          memoryUsage: Math.random() * 32,
          gpuUsage: Math.random() * 100,
          gpuMemory: 5 + Math.random() * 3,
          tokensPerSecond: 10 + Math.random() * 40,
          queueLength: Math.floor(Math.random() * 5),
          activeConnections: Math.floor(Math.random() * 10) + 1
        };

        // Store metrics
        const insertMetrics = insertSystemMetricsSchema.parse(metrics);
        await storage.createSystemMetrics(insertMetrics);

        ws.send(JSON.stringify({
          type: 'metrics_update',
          data: metrics
        }));
      }
    }, 2000);

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('WebSocket message:', data);

        // Handle different message types
        switch (data.type) {
          case 'ping':
            ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
            break;
          
          case 'model_switch':
            // Broadcast model switch to all clients
            wss.clients.forEach(client => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({
                  type: 'model_switched',
                  data: { modelId: data.modelId, timestamp: new Date().toISOString() }
                }));
              }
            });
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      clearInterval(metricsInterval);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clearInterval(metricsInterval);
    });
  });

  return { app, httpServer };
}