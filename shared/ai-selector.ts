import { z } from "zod";

// Task classification schema
export const taskTypeSchema = z.enum([
  "coding",
  "creative_writing", 
  "analysis",
  "math",
  "conversation",
  "translation",
  "summarization",
  "question_answering",
  "image_analysis",
  "document_processing"
]);

export const taskComplexitySchema = z.enum([
  "simple",
  "moderate", 
  "complex",
  "expert"
]);

export const performanceRequirementSchema = z.enum([
  "speed", // Fast response, lower quality OK
  "balanced", // Balance of speed and quality
  "quality", // Best quality, speed less important
  "maximum" // Maximum performance mode
]);

export const taskAnalysisSchema = z.object({
  type: taskTypeSchema,
  complexity: taskComplexitySchema,
  performance: performanceRequirementSchema,
  contextLength: z.number().min(0).max(128000),
  multimodal: z.boolean(),
  reasoning: z.string(),
  confidence: z.number().min(0).max(1)
});

export const modelRecommendationSchema = z.object({
  modelId: z.string(),
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
  expectedTokensPerSecond: z.number().optional(),
  estimatedMemoryUsage: z.number().optional(), // in GB
  suitabilityScore: z.number().min(0).max(1)
});

export const autoSelectorConfigSchema = z.object({
  enabled: z.boolean().default(true),
  selectorModel: z.string().default("gpt-4o-mini"), // Small, fast model for selection
  maxAnalysisTime: z.number().default(2000), // Max ms to spend on analysis
  fallbackModel: z.string().optional(),
  performanceMode: performanceRequirementSchema.default("balanced"),
  autoSwitch: z.boolean().default(true), // Auto switch models mid-conversation
  learningEnabled: z.boolean().default(true), // Learn from user feedback
  stopOnMaxPerformance: z.boolean().default(true) // Stop selector when max performance mode
});

export type TaskType = z.infer<typeof taskTypeSchema>;
export type TaskComplexity = z.infer<typeof taskComplexitySchema>;
export type PerformanceRequirement = z.infer<typeof performanceRequirementSchema>;
export type TaskAnalysis = z.infer<typeof taskAnalysisSchema>;
export type ModelRecommendation = z.infer<typeof modelRecommendationSchema>;
export type AutoSelectorConfig = z.infer<typeof autoSelectorConfigSchema>;

// Model capability profiles
export interface ModelCapabilities {
  id: string;
  name: string;
  strengths: TaskType[];
  weaknesses?: TaskType[];
  maxContextLength: number;
  averageTokensPerSecond: number;
  memoryUsage: number; // GB
  supportsMultimodal: boolean;
  costPerToken?: number;
  qualityScore: number; // 0-1
  speedScore: number; // 0-1
}

// Pre-defined model profiles (expandable)
export const DEFAULT_MODEL_PROFILES: ModelCapabilities[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    strengths: ["coding", "analysis", "creative_writing", "math", "question_answering"],
    maxContextLength: 128000,
    averageTokensPerSecond: 25,
    memoryUsage: 0.5,
    supportsMultimodal: true,
    qualityScore: 0.95,
    speedScore: 0.7
  },
  {
    id: "gpt-4o-mini", 
    name: "GPT-4o Mini",
    strengths: ["conversation", "translation", "summarization", "question_answering"],
    maxContextLength: 128000,
    averageTokensPerSecond: 85,
    memoryUsage: 0.2,
    supportsMultimodal: true,
    qualityScore: 0.8,
    speedScore: 0.9
  },
  {
    id: "claude-3-5-sonnet",
    name: "Claude 3.5 Sonnet", 
    strengths: ["coding", "analysis", "creative_writing", "document_processing"],
    maxContextLength: 200000,
    averageTokensPerSecond: 20,
    memoryUsage: 0.6,
    supportsMultimodal: true,
    qualityScore: 0.98,
    speedScore: 0.6
  },
  {
    id: "llama-3.1-70b",
    name: "Llama 3.1 70B",
    strengths: ["coding", "math", "analysis"],
    weaknesses: ["creative_writing"],
    maxContextLength: 128000,
    averageTokensPerSecond: 15,
    memoryUsage: 140,
    supportsMultimodal: false,
    qualityScore: 0.9,
    speedScore: 0.4
  }
];