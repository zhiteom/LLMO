import { z } from "zod";

// Workspace layout and panel configuration
export const panelTypeSchema = z.enum([
  "chat",
  "code_editor", 
  "file_explorer",
  "terminal",
  "documentation",
  "model_manager",
  "performance_dashboard",
  "security_monitor",
  "prompt_builder",
  "session_history",
  "tools_panel"
]);

export const panelConfigSchema = z.object({
  id: z.string(),
  type: panelTypeSchema,
  title: z.string(),
  position: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number()
  }),
  isVisible: z.boolean().default(true),
  isMinimized: z.boolean().default(false),
  canClose: z.boolean().default(true),
  canResize: z.boolean().default(true),
  settings: z.any().optional()
});

export const workspaceLayoutSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  panels: z.array(panelConfigSchema),
  activePanel: z.string().optional(),
  splitConfiguration: z.object({
    type: z.enum(["horizontal", "vertical", "grid"]),
    ratios: z.array(z.number()).optional()
  }).optional(),
  theme: z.enum(["light", "dark", "auto"]).default("dark"),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const promptTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.enum([
    "coding",
    "research", 
    "analysis",
    "creative",
    "debugging",
    "documentation",
    "optimization",
    "testing"
  ]),
  template: z.string(),
  variables: z.array(z.object({
    name: z.string(),
    type: z.enum(["text", "number", "boolean", "select", "file"]),
    description: z.string().optional(),
    required: z.boolean().default(false),
    defaultValue: z.any().optional(),
    options: z.array(z.string()).optional() // for select type
  })),
  tags: z.array(z.string()).default([]),
  usage: z.number().default(0),
  rating: z.number().min(0).max(5).optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const sessionStateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  workspace: workspaceLayoutSchema,
  activeModel: z.string().optional(),
  conversationHistory: z.array(z.object({
    id: z.string(),
    messages: z.array(z.any()),
    context: z.any().optional()
  })),
  openFiles: z.array(z.object({
    path: z.string(),
    content: z.string().optional(),
    language: z.string().optional(),
    unsaved: z.boolean().default(false)
  })),
  terminalSessions: z.array(z.object({
    id: z.string(),
    cwd: z.string(),
    history: z.array(z.string())
  })),
  notes: z.string().optional(),
  metadata: z.any().optional(),
  createdAt: z.date(),
  lastActiveAt: z.date()
});

export const toolchainToolSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum([
    "development",
    "analysis",
    "visualization", 
    "communication",
    "automation",
    "security"
  ]),
  enabled: z.boolean().default(false),
  config: z.object({
    command: z.string().optional(),
    endpoint: z.string().optional(),
    apiKey: z.string().optional(),
    parameters: z.any().optional()
  }).optional(),
  permissions: z.array(z.enum([
    "file_read",
    "file_write", 
    "network_access",
    "system_command",
    "screen_capture"
  ])).default([]),
  version: z.string().optional(),
  lastUsed: z.date().optional()
});

export const fileProcessingResultSchema = z.object({
  id: z.string(),
  filename: z.string(),
  type: z.enum(["pdf", "csv", "json", "md", "txt", "code", "image", "document"]),
  size: z.number(),
  processed: z.boolean(),
  content: z.object({
    text: z.string().optional(),
    metadata: z.any().optional(),
    structure: z.any().optional(),
    embeddings: z.array(z.number()).optional()
  }).optional(),
  error: z.string().optional(),
  processingTime: z.number().optional(),
  createdAt: z.date()
});

export type PanelType = z.infer<typeof panelTypeSchema>;
export type PanelConfig = z.infer<typeof panelConfigSchema>;
export type WorkspaceLayout = z.infer<typeof workspaceLayoutSchema>;
export type PromptTemplate = z.infer<typeof promptTemplateSchema>;
export type SessionState = z.infer<typeof sessionStateSchema>;
export type ToolchainTool = z.infer<typeof toolchainToolSchema>;
export type FileProcessingResult = z.infer<typeof fileProcessingResultSchema>;

// Default workspace layouts
export const DEFAULT_LAYOUTS: Record<string, Omit<WorkspaceLayout, 'id' | 'createdAt' | 'updatedAt'>> = {
  development: {
    name: "Development Workspace",
    description: "Optimized for coding and development tasks",
    panels: [
      {
        id: "chat-panel",
        type: "chat",
        title: "AI Assistant",
        position: { x: 0, y: 0, width: 40, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      },
      {
        id: "editor-panel", 
        type: "code_editor",
        title: "Code Editor",
        position: { x: 40, y: 0, width: 40, height: 70 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      },
      {
        id: "terminal-panel",
        type: "terminal", 
        title: "Terminal",
        position: { x: 40, y: 70, width: 40, height: 30 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      },
      {
        id: "explorer-panel",
        type: "file_explorer",
        title: "File Explorer", 
        position: { x: 80, y: 0, width: 20, height: 50 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      },
      {
        id: "tools-panel",
        type: "tools_panel",
        title: "Tools",
        position: { x: 80, y: 50, width: 20, height: 50 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      }
    ],
    activePanel: "chat-panel",
    splitConfiguration: {
      type: "grid",
      ratios: [0.4, 0.4, 0.2]
    },
    theme: "dark"
  },

  research: {
    name: "Research Workspace",
    description: "Optimized for research and analysis",
    panels: [
      {
        id: "chat-panel",
        type: "chat", 
        title: "Research Assistant",
        position: { x: 0, y: 0, width: 50, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      },
      {
        id: "docs-panel",
        type: "documentation",
        title: "Documentation",
        position: { x: 50, y: 0, width: 30, height: 60 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      },
      {
        id: "history-panel",
        type: "session_history",
        title: "Session History",
        position: { x: 50, y: 60, width: 30, height: 40 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      },
      {
        id: "prompt-builder-panel",
        type: "prompt_builder",
        title: "Prompt Builder",
        position: { x: 80, y: 0, width: 20, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: true,
        canResize: true
      }
    ],
    activePanel: "chat-panel",
    theme: "light"
  },

  monitoring: {
    name: "System Monitoring",
    description: "Monitor models and system performance",
    panels: [
      {
        id: "models-panel",
        type: "model_manager",
        title: "Model Manager", 
        position: { x: 0, y: 0, width: 33, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      },
      {
        id: "performance-panel",
        type: "performance_dashboard",
        title: "Performance",
        position: { x: 33, y: 0, width: 33, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      },
      {
        id: "security-panel",
        type: "security_monitor",
        title: "Security Monitor",
        position: { x: 66, y: 0, width: 34, height: 100 },
        isVisible: true,
        isMinimized: false,
        canClose: false,
        canResize: true
      }
    ],
    activePanel: "models-panel",
    theme: "dark"
  }
};

// Default prompt templates
export const DEFAULT_PROMPT_TEMPLATES: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt' | 'usage' | 'rating'>[] = [
  {
    name: "Code Review",
    description: "Comprehensive code review with suggestions",
    category: "coding",
    template: `Please review the following {{language}} code and provide feedback on:

1. Code quality and best practices
2. Performance optimizations
3. Security considerations  
4. Bug fixes and improvements

{{#if context}}
Context: {{context}}
{{/if}}

Code to review:
\`\`\`{{language}}
{{code}}
\`\`\`

Please provide specific, actionable feedback.`,
    variables: [
      {
        name: "language",
        type: "select",
        description: "Programming language",
        required: true,
        options: ["javascript", "python", "typescript", "java", "cpp", "rust", "go"]
      },
      {
        name: "code",
        type: "text",
        description: "Code to review",
        required: true
      },
      {
        name: "context", 
        type: "text",
        description: "Additional context about the code",
        required: false
      }
    ],
    tags: ["code-review", "quality", "best-practices"]
  },

  {
    name: "Debug Analysis",
    description: "Analyze and debug code issues",
    category: "debugging", 
    template: `I'm encountering an issue with my {{language}} code. Here are the details:

**Problem Description:** {{problem}}

**Error Message:** {{error}}

**Code:**
\`\`\`{{language}}
{{code}}  
\`\`\`

{{#if steps}}
**Steps to Reproduce:** {{steps}}
{{/if}}

{{#if expected}}
**Expected Behavior:** {{expected}}
{{/if}}

Please help me identify the issue and provide a solution with explanation.`,
    variables: [
      {
        name: "language",
        type: "select", 
        description: "Programming language",
        required: true,
        options: ["javascript", "python", "typescript", "java", "cpp", "rust", "go"]
      },
      {
        name: "problem",
        type: "text",
        description: "Description of the problem", 
        required: true
      },
      {
        name: "error",
        type: "text",
        description: "Error message or stack trace",
        required: false
      },
      {
        name: "code",
        type: "text", 
        description: "Relevant code snippet",
        required: true
      },
      {
        name: "steps",
        type: "text",
        description: "Steps to reproduce the issue",
        required: false
      },
      {
        name: "expected",
        type: "text",
        description: "Expected behavior",
        required: false
      }
    ],
    tags: ["debugging", "troubleshooting", "error-analysis"]
  },

  {
    name: "Research Analysis",
    description: "Structured research and analysis template",
    category: "research",
    template: `Please conduct a comprehensive analysis of: {{topic}}

**Research Scope:**
{{scope}}

**Key Questions to Address:**
{{questions}}

{{#if sources}}
**Sources to Consider:**
{{sources}}
{{/if}}

**Output Format:**
- Executive Summary
- Key Findings  
- Supporting Evidence
- Recommendations
- Areas for Further Investigation

{{#if depth}}
**Analysis Depth:** {{depth}}
{{/if}}

Please provide a well-structured, evidence-based analysis.`,
    variables: [
      {
        name: "topic",
        type: "text",
        description: "Research topic or question",
        required: true
      },
      {
        name: "scope", 
        type: "text",
        description: "Research scope and boundaries",
        required: true
      },
      {
        name: "questions",
        type: "text",
        description: "Specific questions to address",
        required: true
      },
      {
        name: "sources",
        type: "text", 
        description: "Relevant sources or data",
        required: false
      },
      {
        name: "depth",
        type: "select",
        description: "Analysis depth level",
        required: false,
        options: ["overview", "detailed", "comprehensive", "expert-level"]
      }
    ],
    tags: ["research", "analysis", "structured"]
  }
];