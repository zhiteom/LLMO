import { z } from "zod";

// Screen capture configuration
export const screenCaptureConfigSchema = z.object({
  enabled: z.boolean().default(false),
  captureInterval: z.number().min(1000).max(60000).default(5000), // ms
  quality: z.enum(["low", "medium", "high"]).default("medium"),
  format: z.enum(["jpeg", "png", "webp"]).default("jpeg"),
  maxStorageSize: z.number().default(100), // MB
  autoAnalyze: z.boolean().default(true),
  privacyMode: z.boolean().default(true), // Blur sensitive content
  onlyWhenActive: z.boolean().default(true) // Only capture when app is active
});

export const screenAnalysisSchema = z.object({
  id: z.string(),
  timestamp: z.date(),
  screenshotPath: z.string(),
  analysis: z.object({
    detectedActivity: z.enum([
      "coding",
      "browsing", 
      "documentation",
      "terminal",
      "design",
      "debugging",
      "research",
      "planning",
      "idle"
    ]),
    codeLanguage: z.string().optional(),
    context: z.string(),
    suggestions: z.array(z.string()),
    confidence: z.number().min(0).max(1)
  }),
  metadata: z.object({
    windowTitle: z.string().optional(),
    activeApplication: z.string().optional(),
    resolution: z.string().optional(),
    systemInfo: z.any().optional()
  }).optional()
});

export const codingAssistanceSchema = z.object({
  type: z.enum([
    "error_detection",
    "code_suggestion", 
    "optimization",
    "documentation",
    "refactoring",
    "debugging",
    "testing"
  ]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  message: z.string(),
  codeSnippet: z.string().optional(),
  line: z.number().optional(),
  file: z.string().optional(),
  actionable: z.boolean().default(true)
});

export type ScreenCaptureConfig = z.infer<typeof screenCaptureConfigSchema>;
export type ScreenAnalysis = z.infer<typeof screenAnalysisSchema>;
export type CodingAssistance = z.infer<typeof codingAssistanceSchema>;

// Offline model capabilities for screen analysis
export interface OfflineAnalysisModel {
  id: string;
  name: string;
  type: "vision" | "text" | "code";
  size: number; // MB
  capabilities: string[];
  performance: {
    speed: number; // ms per analysis
    accuracy: number; // 0-1
    memoryUsage: number; // MB
  };
}

export const DEFAULT_OFFLINE_MODELS: OfflineAnalysisModel[] = [
  {
    id: "llava-7b-q4",
    name: "LLaVA 7B (Quantized)",
    type: "vision",
    size: 4200,
    capabilities: ["screen_analysis", "code_detection", "ui_understanding"],
    performance: {
      speed: 2000,
      accuracy: 0.85,
      memoryUsage: 6000
    }
  },
  {
    id: "codellama-7b-instruct",
    name: "CodeLlama 7B Instruct", 
    type: "code",
    size: 3800,
    capabilities: ["code_analysis", "error_detection", "suggestions"],
    performance: {
      speed: 1500,
      accuracy: 0.9,
      memoryUsage: 5000
    }
  }
];