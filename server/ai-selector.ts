import OpenAI from "openai";
import { 
  TaskAnalysis, 
  ModelRecommendation, 
  AutoSelectorConfig,
  DEFAULT_MODEL_PROFILES,
  ModelCapabilities,
  TaskType,
  PerformanceRequirement
} from "@shared/ai-selector";
import { Model } from "@shared/schema";

export class IntelligentModelSelector {
  private openai: OpenAI;
  private config: AutoSelectorConfig;
  private modelProfiles: Map<string, ModelCapabilities> = new Map();
  private userFeedback: Map<string, number> = new Map(); // modelId -> satisfaction score
  private isAnalyzing = false;

  constructor(config: AutoSelectorConfig = {
    enabled: true,
    selectorModel: "gpt-4o-mini",
    maxAnalysisTime: 2000,
    performanceMode: "balanced",
    autoSwitch: true,
    learningEnabled: true,
    stopOnMaxPerformance: true
  }) {
    this.openai = new OpenAI({ 
      apiKey: process.env.OPENAI_API_KEY 
    });
    this.config = config;
    
    // Initialize with default profiles
    DEFAULT_MODEL_PROFILES.forEach(profile => {
      this.modelProfiles.set(profile.id, profile);
    });
  }

  async analyzeTask(prompt: string, context?: {
    conversationHistory?: Array<{role: string, content: string}>;
    attachments?: Array<{type: string, name: string}>;
    userPreferences?: any;
  }): Promise<TaskAnalysis> {
    if (!this.config.enabled || this.isAnalyzing) {
      throw new Error("Model selector is disabled or already analyzing");
    }

    // Stop analysis if max performance mode is enabled
    if (this.config.stopOnMaxPerformance && this.config.performanceMode === "maximum") {
      return {
        type: "conversation",
        complexity: "simple", 
        performance: "maximum",
        contextLength: 4000,
        multimodal: false,
        reasoning: "Maximum performance mode - skipping analysis",
        confidence: 1.0
      };
    }

    this.isAnalyzing = true;
    const startTime = Date.now();

    try {
      const analysisPrompt = this.buildAnalysisPrompt(prompt, context);
      
      const response = await Promise.race([
        this.openai.chat.completions.create({
          model: this.config.selectorModel,
          messages: [
            {
              role: "system",
              content: `You are an intelligent AI task classifier. Analyze the user's request and classify it according to these categories:

Task Types: coding, creative_writing, analysis, math, conversation, translation, summarization, question_answering, image_analysis, document_processing

Complexity Levels: simple, moderate, complex, expert

Performance Requirements: speed (fast response), balanced, quality (best results), maximum (no limits)

Respond with JSON in this exact format:
{
  "type": "task_type",
  "complexity": "complexity_level", 
  "performance": "performance_requirement",
  "contextLength": estimated_context_needed,
  "multimodal": true/false,
  "reasoning": "brief explanation of classification",
  "confidence": 0.0-1.0
}`
            },
            {
              role: "user",
              content: analysisPrompt
            }
          ],
          response_format: { type: "json_object" },
          max_tokens: 300,
          temperature: 0.1
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error("Analysis timeout")), this.config.maxAnalysisTime)
        )
      ]) as OpenAI.Chat.Completions.ChatCompletion;

      const analysis = JSON.parse(response.choices[0].message.content || "{}");
      
      return {
        type: analysis.type || "conversation",
        complexity: analysis.complexity || "moderate",
        performance: this.config.performanceMode,
        contextLength: Math.min(analysis.contextLength || 4000, 128000),
        multimodal: analysis.multimodal || false,
        reasoning: analysis.reasoning || "Automatic classification",
        confidence: Math.min(Math.max(analysis.confidence || 0.8, 0), 1)
      };

    } catch (error) {
      console.error("Task analysis failed:", error);
      
      // Fallback analysis based on simple heuristics
      return this.getFallbackAnalysis(prompt);
      
    } finally {
      this.isAnalyzing = false;
      const analysisTime = Date.now() - startTime;
      console.log(`Task analysis completed in ${analysisTime}ms`);
    }
  }

  async recommendModel(
    taskAnalysis: TaskAnalysis, 
    availableModels: Model[]
  ): Promise<ModelRecommendation> {
    
    const recommendations: Array<ModelRecommendation & { model: Model }> = [];
    
    for (const model of availableModels) {
      if (!model.isLoaded || !model.isActive) continue;
      
      const profile = this.modelProfiles.get(model.id) || this.modelProfiles.get(model.name);
      if (!profile) continue;

      const score = this.calculateSuitabilityScore(taskAnalysis, profile, model);
      const userFeedback = this.userFeedback.get(model.id) || 0.5;
      
      recommendations.push({
        modelId: model.id,
        confidence: score * taskAnalysis.confidence * (0.7 + 0.3 * userFeedback),
        reasoning: this.generateRecommendationReasoning(taskAnalysis, profile),
        expectedTokensPerSecond: this.estimateTokensPerSecond(profile, taskAnalysis),
        estimatedMemoryUsage: profile.memoryUsage,
        suitabilityScore: score,
        model
      });
    }

    // Sort by confidence score
    recommendations.sort((a, b) => b.confidence - a.confidence);
    
    if (recommendations.length === 0) {
      throw new Error("No suitable models available");
    }

    const best = recommendations[0];
    return {
      modelId: best.modelId,
      confidence: best.confidence,
      reasoning: best.reasoning,
      expectedTokensPerSecond: best.expectedTokensPerSecond,
      estimatedMemoryUsage: best.estimatedMemoryUsage,
      suitabilityScore: best.suitabilityScore
    };
  }

  private buildAnalysisPrompt(prompt: string, context?: any): string {
    let analysisPrompt = `Task to analyze: "${prompt.slice(0, 1000)}"`;
    
    if (context?.conversationHistory?.length) {
      analysisPrompt += `\n\nConversation context: Last ${Math.min(3, context.conversationHistory.length)} messages`;
      context.conversationHistory.slice(-3).forEach((msg: any, i: number) => {
        analysisPrompt += `\n${msg.role}: ${msg.content.slice(0, 200)}`;
      });
    }
    
    if (context?.attachments?.length) {
      analysisPrompt += `\n\nAttachments: ${context.attachments.map((a: any) => `${a.type} (${a.name})`).join(", ")}`;
    }
    
    return analysisPrompt;
  }

  private getFallbackAnalysis(prompt: string): TaskAnalysis {
    const lowerPrompt = prompt.toLowerCase();
    
    // Simple keyword-based classification
    let type: TaskType = "conversation";
    let complexity = "moderate";
    
    if (lowerPrompt.includes("code") || lowerPrompt.includes("program") || lowerPrompt.includes("function")) {
      type = "coding";
      complexity = "complex";
    } else if (lowerPrompt.includes("math") || lowerPrompt.includes("calculate") || lowerPrompt.includes("solve")) {
      type = "math";
    } else if (lowerPrompt.includes("analyze") || lowerPrompt.includes("review") || lowerPrompt.includes("examine")) {
      type = "analysis";
      complexity = "complex";
    } else if (lowerPrompt.includes("write") || lowerPrompt.includes("create") || lowerPrompt.includes("story")) {
      type = "creative_writing";
    }
    
    return {
      type,
      complexity: complexity as any,
      performance: this.config.performanceMode,
      contextLength: Math.min(prompt.length * 4, 8000),
      multimodal: false,
      reasoning: "Fallback heuristic analysis",
      confidence: 0.6
    };
  }

  private calculateSuitabilityScore(
    task: TaskAnalysis, 
    profile: ModelCapabilities, 
    model: Model
  ): number {
    let score = 0;
    
    // Task type match (40% of score)
    const taskTypeBonus = profile.strengths.includes(task.type) ? 0.4 : 0.1;
    const taskTypePenalty = profile.weaknesses?.includes(task.type) ? -0.2 : 0;
    score += taskTypeBonus + taskTypePenalty;
    
    // Context length compatibility (20% of score)
    if (task.contextLength <= profile.maxContextLength) {
      score += 0.2;
    } else {
      score += 0.1 * (profile.maxContextLength / task.contextLength);
    }
    
    // Performance requirements (25% of score)
    switch (task.performance) {
      case "speed":
        score += 0.25 * profile.speedScore;
        break;
      case "quality":
        score += 0.25 * profile.qualityScore;
        break;
      case "balanced":
        score += 0.25 * (profile.speedScore * 0.4 + profile.qualityScore * 0.6);
        break;
      case "maximum":
        score += 0.25; // All models equal for maximum mode
        break;
    }
    
    // Multimodal requirement (10% of score)
    if (task.multimodal) {
      score += profile.supportsMultimodal ? 0.1 : -0.1;
    } else {
      score += 0.05; // Small bonus for not needing multimodal
    }
    
    // Model availability bonus (5% of score)
    if (model.isLoaded && model.isActive) {
      score += 0.05;
    }
    
    return Math.min(Math.max(score, 0), 1);
  }

  private generateRecommendationReasoning(task: TaskAnalysis, profile: ModelCapabilities): string {
    const reasons = [];
    
    if (profile.strengths.includes(task.type)) {
      reasons.push(`excels at ${task.type} tasks`);
    }
    
    if (task.contextLength <= profile.maxContextLength) {
      reasons.push(`supports required context length (${task.contextLength})`);
    }
    
    if (task.multimodal && profile.supportsMultimodal) {
      reasons.push(`supports multimodal inputs`);
    }
    
    switch (task.performance) {
      case "speed":
        reasons.push(`optimized for speed (${profile.averageTokensPerSecond} tokens/sec)`);
        break;
      case "quality":
        reasons.push(`high quality output (${Math.round(profile.qualityScore * 100)}% quality score)`);
        break;
      case "maximum":
        reasons.push(`maximum performance mode enabled`);
        break;
    }
    
    return reasons.join(", ");
  }

  private estimateTokensPerSecond(profile: ModelCapabilities, task: TaskAnalysis): number {
    let baseSpeed = profile.averageTokensPerSecond;
    
    // Adjust based on complexity
    switch (task.complexity) {
      case "simple":
        baseSpeed *= 1.2;
        break;
      case "expert":
        baseSpeed *= 0.7;
        break;
    }
    
    // Adjust for context length
    if (task.contextLength > 32000) {
      baseSpeed *= 0.8;
    }
    
    return Math.round(baseSpeed);
  }

  // User feedback methods
  recordFeedback(modelId: string, satisfactionScore: number) {
    if (!this.config.learningEnabled) return;
    
    satisfactionScore = Math.min(Math.max(satisfactionScore, 0), 1);
    
    // Use exponential moving average for feedback
    const existing = this.userFeedback.get(modelId) || 0.5;
    const newScore = existing * 0.7 + satisfactionScore * 0.3;
    this.userFeedback.set(modelId, newScore);
  }

  // Configuration management
  updateConfig(newConfig: Partial<AutoSelectorConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  getConfig(): AutoSelectorConfig {
    return { ...this.config };
  }

  // Model profile management
  addModelProfile(profile: ModelCapabilities) {
    this.modelProfiles.set(profile.id, profile);
  }

  updateModelProfile(id: string, updates: Partial<ModelCapabilities>) {
    const existing = this.modelProfiles.get(id);
    if (existing) {
      this.modelProfiles.set(id, { ...existing, ...updates });
    }
  }
}

// Export singleton instance
export const modelSelector = new IntelligentModelSelector();