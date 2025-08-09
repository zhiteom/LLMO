import { 
  type User, 
  type InsertUser, 
  type Model, 
  type InsertModel,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type Dataset,
  type InsertDataset,
  type SystemMetrics,
  type InsertSystemMetrics
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Model methods
  getModels(): Promise<Model[]>;
  getModel(id: string): Promise<Model | undefined>;
  createModel(model: InsertModel): Promise<Model>;
  updateModel(id: string, updates: Partial<Model>): Promise<Model | undefined>;
  deleteModel(id: string): Promise<boolean>;
  setActiveModel(id: string): Promise<boolean>;

  // Conversation methods
  getConversations(userId: string): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | undefined>;

  // Message methods
  getMessages(conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Dataset methods
  getDatasets(): Promise<Dataset[]>;
  getDataset(id: string): Promise<Dataset | undefined>;
  createDataset(dataset: InsertDataset): Promise<Dataset>;
  deleteDataset(id: string): Promise<boolean>;

  // System metrics methods
  getSystemMetrics(limit?: number): Promise<SystemMetrics[]>;
  createSystemMetrics(metrics: InsertSystemMetrics): Promise<SystemMetrics>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private models: Map<string, Model> = new Map();
  private conversations: Map<string, Conversation> = new Map();
  private messages: Map<string, Message> = new Map();
  private datasets: Map<string, Dataset> = new Map();
  private systemMetrics: SystemMetrics[] = [];

  constructor() {
    // Initialize with some default models
    const defaultModels: Model[] = [
      {
        id: randomUUID(),
        name: "Llama-2-7B-Chat-GGUF",
        path: "/models/llama-2-7b-chat.q4_k_m.gguf",
        backend: "llama-cpp-python",
        parameters: 7,
        quantization: "Q4_K_M",
        contextLength: 4096,
        isActive: true,
        isLoaded: true,
        config: {
          gpuLayers: 32,
          temperature: 0.7,
          topP: 0.9,
          topK: 40,
          repeatPenalty: 1.1
        },
        performance: {
          tokensPerSecond: 47.3,
          memoryUsage: 4.2,
          gpuLayers: 24
        },
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "CodeLlama-13B-Instruct-GGUF",
        path: "/models/codellama-13b-instruct.q5_k_m.gguf",
        backend: "ctransformers",
        parameters: 13,
        quantization: "Q5_K_M",
        contextLength: 4096,
        isActive: false,
        isLoaded: false,
        config: {
          temperature: 0.1,
          topP: 0.95,
          topK: 50,
          repeatPenalty: 1.05
        },
        performance: null,
        createdAt: new Date(),
      }
    ];

    defaultModels.forEach(model => {
      this.models.set(model.id, model);
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async getModels(): Promise<Model[]> {
    return Array.from(this.models.values());
  }

  async getModel(id: string): Promise<Model | undefined> {
    return this.models.get(id);
  }

  async createModel(insertModel: InsertModel): Promise<Model> {
    const id = randomUUID();
    const model: Model = {
      ...insertModel,
      id,
      createdAt: new Date(),
      parameters: insertModel.parameters ?? null,
      quantization: insertModel.quantization ?? null,
      contextLength: insertModel.contextLength ?? null,
      isActive: insertModel.isActive ?? false,
      isLoaded: insertModel.isLoaded ?? false,
      config: insertModel.config ?? {},
      performance: insertModel.performance ?? {}
    };
    this.models.set(id, model);
    return model;
  }

  async updateModel(id: string, updates: Partial<Model>): Promise<Model | undefined> {
    const model = this.models.get(id);
    if (!model) return undefined;

    const updatedModel = { ...model, ...updates };
    this.models.set(id, updatedModel);
    return updatedModel;
  }

  async deleteModel(id: string): Promise<boolean> {
    return this.models.delete(id);
  }

  async setActiveModel(id: string): Promise<boolean> {
    // Deactivate all models
    for (const model of this.models.values()) {
      model.isActive = false;
    }

    // Activate the specified model
    const model = this.models.get(id);
    if (model) {
      model.isActive = true;
      return true;
    }
    return false;
  }

  async getConversations(userId: string): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).filter(conv => conv.userId === userId);
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }

  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = randomUUID();
    const conversation: Conversation = {
      ...insertConversation,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      config: insertConversation.config ?? {},
      userId: insertConversation.userId ?? null,
      modelId: insertConversation.modelId ?? null
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation | undefined> {
    const conversation = this.conversations.get(id);
    if (!conversation) return undefined;

    const updatedConversation = { 
      ...conversation, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.conversations.set(id, updatedConversation);
    return updatedConversation;
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(msg => msg.conversationId === conversationId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      createdAt: new Date(),
      metadata: insertMessage.metadata ?? {},
      conversationId: insertMessage.conversationId ?? null
    };
    this.messages.set(id, message);
    return message;
  }

  async getDatasets(): Promise<Dataset[]> {
    return Array.from(this.datasets.values());
  }

  async getDataset(id: string): Promise<Dataset | undefined> {
    return this.datasets.get(id);
  }

  async createDataset(insertDataset: InsertDataset): Promise<Dataset> {
    const id = randomUUID();
    const dataset: Dataset = {
      ...insertDataset,
      id,
      createdAt: new Date(),
      size: insertDataset.size ?? null,
      rows: insertDataset.rows ?? null,
      description: insertDataset.description ?? null,
      columns: insertDataset.columns ?? {}
    };
    this.datasets.set(id, dataset);
    return dataset;
  }

  async deleteDataset(id: string): Promise<boolean> {
    return this.datasets.delete(id);
  }

  async getSystemMetrics(limit: number = 100): Promise<SystemMetrics[]> {
    return this.systemMetrics
      .sort((a, b) => b.timestamp!.getTime() - a.timestamp!.getTime())
      .slice(0, limit);
  }

  async createSystemMetrics(insertMetrics: InsertSystemMetrics): Promise<SystemMetrics> {
    const id = randomUUID();
    const metrics: SystemMetrics = {
      ...insertMetrics,
      id,
      timestamp: new Date(),
      cpuUsage: insertMetrics.cpuUsage ?? null,
      memoryUsage: insertMetrics.memoryUsage ?? null,
      gpuUsage: insertMetrics.gpuUsage ?? null,
      gpuMemory: insertMetrics.gpuMemory ?? null,
      tokensPerSecond: insertMetrics.tokensPerSecond ?? null,
      queueLength: insertMetrics.queueLength ?? null,
      activeConnections: insertMetrics.activeConnections ?? null
    };
    this.systemMetrics.push(metrics);
    
    // Keep only the last 1000 metrics
    if (this.systemMetrics.length > 1000) {
      this.systemMetrics = this.systemMetrics.slice(-1000);
    }
    
    return metrics;
  }
}

export const storage = new MemStorage();
