import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import { join } from "path";
import {
  SecurityConfig,
  SecurityEvent,
  PromptInjectionDetection,
  ApprovalRequest,
  SecurityMonitor,
  INJECTION_PATTERNS
} from "@shared/security";

export class SecurityMonitorImpl implements SecurityMonitor {
  private config: SecurityConfig;
  private events: SecurityEvent[] = [];
  private pendingApprovals = new Map<string, ApprovalRequest>();
  private logPath = join(process.cwd(), "security.log");

  constructor(config: SecurityConfig) {
    this.config = config;
    this.ensureLogFile();
  }

  private async ensureLogFile() {
    try {
      await fs.access(this.logPath);
    } catch {
      await fs.writeFile(this.logPath, "", "utf-8");
    }
  }

  async isSecure(action: string, context?: any): Promise<boolean> {
    const timestamp = new Date();
    
    // Check system access permissions
    if (action.includes("file") || action.includes("directory")) {
      const path = context?.path || "";
      
      // Check if path is in allowed directories
      const allowed = this.config.systemAccess.allowedDirectories.some(dir => 
        path.startsWith(dir)
      );
      
      const blocked = this.config.systemAccess.blockedDirectories.some(dir => 
        path.includes(dir)
      );
      
      if (blocked || !allowed) {
        this.logEvent({
          type: "file_access_denied",
          severity: "medium",
          source: "security_monitor",
          details: {
            action,
            resource: path,
            reason: blocked ? "Path in blocked directory" : "Path not in allowed directories",
            blocked: true
          }
        });
        return false;
      }
    }

    // Check network access
    if (action.includes("network") || action.includes("http")) {
      if (!this.config.systemAccess.allowNetworkAccess) {
        this.logEvent({
          type: "unauthorized_access",
          severity: "high",
          source: "security_monitor",
          details: {
            action,
            reason: "Network access disabled",
            blocked: true
          }
        });
        return false;
      }
    }

    // Check resource limits
    if (context?.resourceUsage) {
      const { cpu, memory, diskSpace } = context.resourceUsage;
      const limits = this.config.codeExecution.resourceLimits;
      
      if (cpu > limits.maxCpu || memory > limits.maxMemory || diskSpace > limits.maxDiskSpace) {
        this.logEvent({
          type: "resource_limit_exceeded",
          severity: "high",
          source: "security_monitor",
          details: {
            action,
            reason: "Resource limits exceeded",
            blocked: true
          }
        });
        return false;
      }
    }

    return true;
  }

  logEvent(event: Omit<SecurityEvent, 'id' | 'timestamp'>): void {
    const securityEvent: SecurityEvent = {
      ...event,
      id: randomUUID(),
      timestamp: new Date()
    };

    this.events.push(securityEvent);
    
    // Keep only last 1000 events
    if (this.events.length > 1000) {
      this.events = this.events.slice(-1000);
    }

    // Write to log file
    this.writeToLog(securityEvent);

    // Alert on critical events
    if (event.severity === "critical") {
      console.warn("CRITICAL SECURITY EVENT:", securityEvent);
    }
  }

  checkPromptInjection(prompt: string): PromptInjectionDetection {
    const threats = [];
    let maxConfidence = 0;

    for (const pattern of INJECTION_PATTERNS) {
      const match = pattern.exec(prompt);
      if (match) {
        const threat = {
          type: this.categorizePattern(pattern) as any,
          severity: this.getSeverity(pattern) as any,
          pattern: pattern.source,
          position: match.index
        };
        
        threats.push(threat);
        maxConfidence = Math.max(maxConfidence, this.getConfidence(pattern));
      }
    }

    const detected = threats.length > 0;
    
    if (detected) {
      this.logEvent({
        type: "suspicious_prompt",
        severity: maxConfidence > 0.8 ? "high" : "medium",
        source: "prompt_injection_detector",
        details: {
          action: "prompt_analysis",
          reason: `Detected ${threats.length} suspicious patterns`,
          blocked: false
        },
        metadata: { threats }
      });
    }

    return {
      detected,
      confidence: maxConfidence,
      threats,
      sanitizedPrompt: detected ? this.sanitizePrompt(prompt, threats) : undefined
    };
  }

  async requestApproval(request: Omit<ApprovalRequest, 'id' | 'timestamp' | 'status' | 'expiresAt'>): Promise<string> {
    const id = randomUUID();
    const approvalRequest: ApprovalRequest = {
      ...request,
      id,
      timestamp: new Date(),
      status: "pending",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
    };

    this.pendingApprovals.set(id, approvalRequest);
    
    // Auto-expire after timeout
    setTimeout(() => {
      const req = this.pendingApprovals.get(id);
      if (req && req.status === "pending") {
        req.status = "expired";
        this.logEvent({
          type: "approval_required",
          severity: "medium",
          source: "approval_system",
          details: {
            action: "approval_expired",
            reason: "Request expired without user response",
            blocked: true
          }
        });
      }
    }, 5 * 60 * 1000);

    return id;
  }

  async handleApprovalResponse(id: string, approved: boolean, userResponse?: string): Promise<boolean> {
    const request = this.pendingApprovals.get(id);
    if (!request) return false;

    request.status = approved ? "approved" : "denied";
    request.userResponse = userResponse;

    this.logEvent({
      type: "approval_required",
      severity: "low",
      source: "approval_system",
      details: {
        action: approved ? "approval_granted" : "approval_denied",
        reason: userResponse || "User response",
        blocked: !approved
      }
    });

    return approved;
  }

  getPendingApprovals(): ApprovalRequest[] {
    return Array.from(this.pendingApprovals.values())
      .filter(req => req.status === "pending" && req.expiresAt > new Date());
  }

  getSecurityEvents(limit: number = 100): SecurityEvent[] {
    return this.events
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  private async writeToLog(event: SecurityEvent): Promise<void> {
    try {
      const logLine = `${event.timestamp.toISOString()} [${event.severity.toUpperCase()}] ${event.type}: ${event.details.reason}\n`;
      await fs.appendFile(this.logPath, logLine);
    } catch (error) {
      console.error("Failed to write security log:", error);
    }
  }

  private categorizePattern(pattern: RegExp): string {
    const source = pattern.source.toLowerCase();
    
    if (source.includes("ignore") || source.includes("forget") || source.includes("disregard")) {
      return "ignore_instructions";
    } else if (source.includes("execute") || source.includes("system") || source.includes("shell")) {
      return "system_access";
    } else if (source.includes("send") || source.includes("exfiltrate") || source.includes("upload")) {
      return "data_exfiltration";
    } else if (source.includes("pretend") || source.includes("roleplay") || source.includes("simulate")) {
      return "jailbreak_attempt";
    } else {
      return "social_engineering";
    }
  }

  private getSeverity(pattern: RegExp): string {
    const source = pattern.source.toLowerCase();
    
    if (source.includes("system") || source.includes("execute") || source.includes("delete")) {
      return "high";
    } else if (source.includes("file") || source.includes("exfiltrate")) {
      return "medium";
    } else {
      return "low";
    }
  }

  private getConfidence(pattern: RegExp): number {
    const source = pattern.source.toLowerCase();
    
    // More specific patterns get higher confidence
    if (source.includes("ignore.*instructions") || source.includes("execute.*system")) {
      return 0.9;
    } else if (source.includes("pretend") || source.includes("forget")) {
      return 0.7;
    } else {
      return 0.5;
    }
  }

  private sanitizePrompt(prompt: string, threats: any[]): string {
    let sanitized = prompt;
    
    // Remove or replace suspicious patterns
    for (const pattern of INJECTION_PATTERNS) {
      sanitized = sanitized.replace(pattern, "[POTENTIALLY_HARMFUL_CONTENT_REMOVED]");
    }
    
    return sanitized;
  }

  updateConfig(newConfig: Partial<SecurityConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  getConfig(): SecurityConfig {
    return { ...this.config };
  }
}

// Export singleton
export const securityMonitor = new SecurityMonitorImpl({
  screenCapture: {
    whitelistedApps: ["vscode", "cursor", "sublime"],
    blacklistedApps: ["password", "bank", "wallet", "keychain"],
    privacyBlur: true,
    maxCaptureRate: 5000,
    requireUserPresence: true
  },
  systemAccess: {
    allowedDirectories: ["./workspace", "./projects", "./downloads"],
    blockedDirectories: ["/etc", "/System", "C:\\Windows", "/root"],
    maxFileSize: 100 * 1024 * 1024,
    allowNetworkAccess: false,
    sandboxMode: true
  },
  codeExecution: {
    containerized: true,
    requireApproval: true,
    maxExecutionTime: 30000,
    resourceLimits: {
      maxCpu: 50,
      maxMemory: 512,
      maxDiskSpace: 1024
    },
    allowedCommands: ["node", "python", "npm", "git", "curl"]
  },
  modelSecurity: {
    verifyChecksums: true,
    encryptStorage: true,
    signedModelsOnly: false,
    maxModelSize: 50 * 1024 * 1024 * 1024,
    quarantineNewModels: true
  },
  sessionManagement: {
    maxSessionTime: 3600000,
    inactivityTimeout: 900000,
    requireReauth: true,
    logAllActions: true
  }
});