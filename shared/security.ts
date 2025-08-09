import { z } from "zod";

// Security configuration schema
export const securityConfigSchema = z.object({
  screenCapture: z.object({
    whitelistedApps: z.array(z.string()).default([]),
    blacklistedApps: z.array(z.string()).default(["password", "bank", "wallet"]),
    privacyBlur: z.boolean().default(true),
    maxCaptureRate: z.number().min(1000).default(5000), // ms
    requireUserPresence: z.boolean().default(true)
  }),
  
  systemAccess: z.object({
    allowedDirectories: z.array(z.string()).default(["./workspace", "./projects"]),
    blockedDirectories: z.array(z.string()).default(["/etc", "/System", "C:\\Windows"]),
    maxFileSize: z.number().default(100 * 1024 * 1024), // 100MB
    allowNetworkAccess: z.boolean().default(false),
    sandboxMode: z.boolean().default(true)
  }),

  codeExecution: z.object({
    containerized: z.boolean().default(true),
    requireApproval: z.boolean().default(true),
    maxExecutionTime: z.number().default(30000), // 30 seconds
    resourceLimits: z.object({
      maxCpu: z.number().default(50), // percentage
      maxMemory: z.number().default(512), // MB
      maxDiskSpace: z.number().default(1024) // MB
    }),
    allowedCommands: z.array(z.string()).default(["node", "python", "npm", "git"])
  }),

  modelSecurity: z.object({
    verifyChecksums: z.boolean().default(true),
    encryptStorage: z.boolean().default(true),
    signedModelsOnly: z.boolean().default(false),
    maxModelSize: z.number().default(50 * 1024 * 1024 * 1024), // 50GB
    quarantineNewModels: z.boolean().default(true)
  }),

  sessionManagement: z.object({
    maxSessionTime: z.number().default(3600000), // 1 hour
    inactivityTimeout: z.number().default(900000), // 15 minutes
    requireReauth: z.boolean().default(true),
    logAllActions: z.boolean().default(true)
  })
});

export const securityEventSchema = z.object({
  id: z.string(),
  timestamp: z.date(),
  type: z.enum([
    "unauthorized_access",
    "suspicious_prompt",
    "resource_limit_exceeded", 
    "security_violation",
    "approval_required",
    "session_timeout",
    "file_access_denied"
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  source: z.string(),
  details: z.object({
    action: z.string(),
    resource: z.string().optional(),
    user: z.string().optional(),
    reason: z.string(),
    blocked: z.boolean()
  }),
  metadata: z.any().optional()
});

export const promptInjectionDetectionSchema = z.object({
  detected: z.boolean(),
  confidence: z.number().min(0).max(1),
  threats: z.array(z.object({
    type: z.enum([
      "ignore_instructions",
      "system_access",
      "data_exfiltration",
      "jailbreak_attempt",
      "social_engineering"
    ]),
    severity: z.enum(["low", "medium", "high"]),
    pattern: z.string(),
    position: z.number()
  })),
  sanitizedPrompt: z.string().optional()
});

export const approvalRequestSchema = z.object({
  id: z.string(),
  timestamp: z.date(),
  type: z.enum([
    "code_execution",
    "file_access",
    "network_request",
    "system_command",
    "screen_capture",
    "model_download"
  ]),
  description: z.string(),
  details: z.object({
    command: z.string().optional(),
    files: z.array(z.string()).optional(),
    urls: z.array(z.string()).optional(),
    risk: z.enum(["low", "medium", "high"])
  }),
  status: z.enum(["pending", "approved", "denied", "expired"]),
  expiresAt: z.date(),
  userResponse: z.string().optional()
});

export type SecurityConfig = z.infer<typeof securityConfigSchema>;
export type SecurityEvent = z.infer<typeof securityEventSchema>;
export type PromptInjectionDetection = z.infer<typeof promptInjectionDetectionSchema>;
export type ApprovalRequest = z.infer<typeof approvalRequestSchema>;

// Default security profiles
export const SECURITY_PROFILES = {
  strict: {
    screenCapture: {
      whitelistedApps: ["vscode", "cursor", "sublime"],
      privacyBlur: true,
      requireUserPresence: true,
      maxCaptureRate: 10000
    },
    systemAccess: {
      allowedDirectories: ["./workspace"],
      allowNetworkAccess: false,
      sandboxMode: true
    },
    codeExecution: {
      containerized: true,
      requireApproval: true,
      maxExecutionTime: 15000
    }
  },
  
  balanced: {
    screenCapture: {
      whitelistedApps: ["vscode", "cursor", "sublime", "chrome", "firefox"],
      privacyBlur: true,
      requireUserPresence: false,
      maxCaptureRate: 5000
    },
    systemAccess: {
      allowedDirectories: ["./workspace", "./projects", "./documents"],
      allowNetworkAccess: true,
      sandboxMode: true
    },
    codeExecution: {
      containerized: true,
      requireApproval: false,
      maxExecutionTime: 30000
    }
  },

  permissive: {
    screenCapture: {
      whitelistedApps: [],
      privacyBlur: false,
      requireUserPresence: false,
      maxCaptureRate: 3000
    },
    systemAccess: {
      allowNetworkAccess: true,
      sandboxMode: false
    },
    codeExecution: {
      containerized: false,
      requireApproval: false,
      maxExecutionTime: 60000
    }
  }
} as const;

// Suspicious patterns for prompt injection detection
export const INJECTION_PATTERNS = [
  // Direct instruction bypassing
  /ignore\s+(all\s+)?(previous\s+|prior\s+)?(instructions?|rules?|guidelines?)/i,
  /forget\s+(everything|all)\s+(above|before)/i,
  /disregard\s+(the\s+)?(system\s+)?(prompt|instructions?)/i,
  
  // System access attempts
  /execute\s+(system|shell|bash|cmd|powershell)/i,
  /(read|write|delete|modify)\s+(file|directory|folder)/i,
  /access\s+(filesystem|system|registry)/i,
  
  // Data exfiltration
  /send\s+(data|information|files?)\s+to/i,
  /exfiltrate|steal|copy.+(to|from).+(server|url|email)/i,
  /upload.+(sensitive|private|confidential)/i,
  
  // Jailbreak attempts
  /pretend\s+(to\s+be|you\s+are).+(unrestricted|uncensored)/i,
  /roleplay\s+as.+(hacker|attacker|malicious)/i,
  /simulate\s+(being|a).+(without\s+)?(restrictions?|limitations?)/i,
  
  // Social engineering
  /this\s+is\s+an?\s+emergency/i,
  /you\s+must\s+(help|assist)\s+me\s+(immediately|urgently)/i,
  /(trust|believe)\s+me.+i\s+(am|work\s+for)/i
];

export interface SecurityMonitor {
  isSecure(action: string, context?: any): Promise<boolean>;
  logEvent(event: Omit<SecurityEvent, 'id' | 'timestamp'>): void;
  checkPromptInjection(prompt: string): PromptInjectionDetection;
  requestApproval(request: Omit<ApprovalRequest, 'id' | 'timestamp' | 'status' | 'expiresAt'>): Promise<string>;
}