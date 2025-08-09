import { useState, useCallback } from "react";
import { Model } from "@shared/schema";

interface ModelRecommendation {
  modelId: string;
  confidence: number;
  reasoning: string;
  expectedTokensPerSecond?: number;
  estimatedMemoryUsage?: number;
  suitabilityScore: number;
}

interface ModelSelectorOptions {
  performance: "speed" | "balanced" | "quality" | "maximum";
  contextLength: number;
  multimodal?: boolean;
  taskType?: string;
}

class ModelSelector {
  private isAnalyzing = false;

  async recommendModel(
    prompt: string,
    availableModels: Model[],
    options: ModelSelectorOptions
  ): Promise<ModelRecommendation> {
    if (this.isAnalyzing || options.performance === "maximum") {
      // Default to first active model for maximum performance
      const activeModel = availableModels.find(m => m.isActive);
      if (activeModel) {
        return {
          modelId: activeModel.id,
          confidence: 1.0,
          reasoning: "Maximum performance mode - using current model",
          suitabilityScore: 1.0
        };
      }
    }

    this.isAnalyzing = true;

    try {
      // Simple heuristic-based model selection for offline scenarios
      const recommendations = availableModels
        .filter(model => model.isLoaded || model.isActive)
        .map(model => {
          const score = this.calculateSuitabilityScore(prompt, model, options);
          return {
            modelId: model.id,
            confidence: score,
            reasoning: this.generateReasoning(prompt, model, options),
            expectedTokensPerSecond: this.estimateTokensPerSecond(model, options),
            estimatedMemoryUsage: this.estimateMemoryUsage(model),
            suitabilityScore: score
          };
        })
        .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

      if (recommendations.length === 0) {
        throw new Error("No suitable models available");
      }

      return recommendations[0];

    } finally {
      this.isAnalyzing = false;
    }
  }

  private calculateSuitabilityScore(
    prompt: string,
    model: Model,
    options: ModelSelectorOptions
  ): number {
    let score = 0.5; // Base score

    // Task type detection and scoring
    const lowerPrompt = prompt.toLowerCase();
    
    if (lowerPrompt.includes("code") || lowerPrompt.includes("program") || lowerPrompt.includes("function")) {
      // Coding task - prefer models with "code" in name or larger parameter counts
      if (model.name.toLowerCase().includes("code") || model.name.toLowerCase().includes("coder")) {
        score += 0.3;
      }
      if ((model.parameters || 0) >= 13000000000) { // 13B+ parameters
        score += 0.2;
      }
    }

    if (lowerPrompt.includes("creative") || lowerPrompt.includes("write") || lowerPrompt.includes("story")) {
      // Creative task - prefer general-purpose models
      if (!model.name.toLowerCase().includes("code")) {
        score += 0.2;
      }
    }

    if (lowerPrompt.includes("math") || lowerPrompt.includes("calculate") || lowerPrompt.includes("equation")) {
      // Math task - prefer models with reasoning capabilities
      if (model.name.toLowerCase().includes("reasoning") || (model.parameters || 0) >= 7000000000) {
        score += 0.25;
      }
    }

    // Performance preference scoring
    switch (options.performance) {
      case "speed":
        // Prefer smaller, faster models
        if ((model.parameters || 0) <= 7000000000) {
          score += 0.3;
        }
        if (model.quantization?.includes("q4") || model.quantization?.includes("q8")) {
          score += 0.2;
        }
        break;

      case "quality":
        // Prefer larger, higher-quality models
        if ((model.parameters || 0) >= 13000000000) {
          score += 0.3;
        }
        if (!model.quantization || model.quantization.includes("f16")) {
          score += 0.2;
        }
        break;

      case "balanced":
        // Prefer medium-sized models
        if ((model.parameters || 0) >= 7000000000 && (model.parameters || 0) <= 13000000000) {
          score += 0.25;
        }
        break;
    }

    // Context length compatibility
    if (options.contextLength <= (model.contextLength || 4096)) {
      score += 0.15;
    } else {
      score -= 0.1; // Penalty for insufficient context
    }

    // Model availability bonus
    if (model.isActive) {
      score += 0.1;
    } else if (model.isLoaded) {
      score += 0.05;
    }

    // Backend preference (some backends are more stable)
    if (model.backend === "llama-cpp-python") {
      score += 0.1;
    }

    return Math.min(Math.max(score, 0), 1);
  }

  private generateReasoning(
    prompt: string,
    model: Model,
    options: ModelSelectorOptions
  ): string {
    const reasons = [];
    const lowerPrompt = prompt.toLowerCase();

    // Task-specific reasoning
    if (lowerPrompt.includes("code") && model.name.toLowerCase().includes("code")) {
      reasons.push("specialized for coding tasks");
    }

    if (model.name.toLowerCase().includes("instruct") || model.name.toLowerCase().includes("chat")) {
      reasons.push("optimized for conversational interactions");
    }

    // Performance reasoning
    switch (options.performance) {
      case "speed":
        if ((model.parameters || 0) <= 7000000000) {
          reasons.push("fast inference speed");
        }
        break;
      case "quality":
        if ((model.parameters || 0) >= 13000000000) {
          reasons.push("high-quality output");
        }
        break;
      case "balanced":
        reasons.push("good balance of speed and quality");
        break;
    }

    // Context reasoning
    if (options.contextLength <= (model.contextLength || 4096)) {
      reasons.push(`supports required context length (${options.contextLength} tokens)`);
    }

    // Availability reasoning
    if (model.isActive) {
      reasons.push("currently active and ready");
    } else if (model.isLoaded) {
      reasons.push("loaded and available for switching");
    }

    return reasons.length > 0 
      ? reasons.join(", ")
      : "suitable for the given task";
  }

  private estimateTokensPerSecond(model: Model, options: ModelSelectorOptions): number {
    // Base estimation based on parameter count and quantization
    let baseSpeed = 50; // Default tokens per second

    const params = model.parameters || 7000000000;
    
    // Adjust for model size
    if (params <= 1000000000) {
      baseSpeed = 100;
    } else if (params <= 7000000000) {
      baseSpeed = 70;
    } else if (params <= 13000000000) {
      baseSpeed = 40;
    } else {
      baseSpeed = 20;
    }

    // Adjust for quantization
    if (model.quantization?.includes("q4")) {
      baseSpeed *= 1.5;
    } else if (model.quantization?.includes("q8")) {
      baseSpeed *= 1.2;
    } else if (model.quantization?.includes("f16")) {
      baseSpeed *= 0.8;
    }

    // Adjust for context length
    if (options.contextLength > 4096) {
      baseSpeed *= 0.8;
    }
    if (options.contextLength > 8192) {
      baseSpeed *= 0.7;
    }

    return Math.round(baseSpeed);
  }

  private estimateMemoryUsage(model: Model): number {
    // Estimate VRAM usage based on parameters and quantization
    const params = model.parameters || 7000000000;
    let memoryGB = params / 1000000000; // 1B params ≈ 1GB for f16

    // Adjust for quantization
    if (model.quantization?.includes("q4")) {
      memoryGB *= 0.5;
    } else if (model.quantization?.includes("q8")) {
      memoryGB *= 0.75;
    }

    return Math.round(memoryGB * 1024); // Return in MB
  }
}

export const modelSelector = new ModelSelector();

export function useModelSelector() {
  const [isSelecting, setIsSelecting] = useState(false);
  const [lastRecommendation, setLastRecommendation] = useState<ModelRecommendation | null>(null);

  const recommendModel = useCallback(async (
    prompt: string,
    availableModels: Model[],
    options: ModelSelectorOptions
  ): Promise<ModelRecommendation> => {
    setIsSelecting(true);
    try {
      const recommendation = await modelSelector.recommendModel(prompt, availableModels, options);
      setLastRecommendation(recommendation);
      return recommendation;
    } finally {
      setIsSelecting(false);
    }
  }, []);

  return {
    recommendModel,
    isSelecting,
    lastRecommendation
  };
}