import OpenAI from "openai";
import { promises as fs } from "fs";
import { join } from "path";
import {
  ScreenCaptureConfig,
  ScreenAnalysis, 
  CodingAssistance,
  OfflineAnalysisModel
} from "@shared/screen-capture";

export class ScreenAnalyzer {
  private openai: OpenAI;
  private config: ScreenCaptureConfig;
  private captureInterval: NodeJS.Timeout | null = null;
  private analysisQueue: string[] = [];
  private isAnalyzing = false;
  private screenshotsDir = join(process.cwd(), "screenshots");

  constructor(config: ScreenCaptureConfig) {
    this.openai = new OpenAI({ 
      apiKey: process.env.OPENAI_API_KEY 
    });
    this.config = config;
    this.ensureDirectories();
  }

  private async ensureDirectories() {
    try {
      await fs.mkdir(this.screenshotsDir, { recursive: true });
    } catch (error) {
      console.error("Failed to create screenshots directory:", error);
    }
  }

  async startScreenCapture(): Promise<void> {
    if (!this.config.enabled) {
      throw new Error("Screen capture is disabled");
    }

    if (this.captureInterval) {
      this.stopScreenCapture();
    }

    console.log("Starting screen capture...");
    
    // For cross-platform compatibility
    this.captureInterval = setInterval(async () => {
      try {
        await this.captureAndAnalyze();
      } catch (error) {
        console.error("Screen capture error:", error);
      }
    }, this.config.captureInterval);
  }

  stopScreenCapture(): void {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
      console.log("Screen capture stopped");
    }
  }

  private async captureAndAnalyze(): Promise<void> {
    try {
      const screenshotPath = await this.captureScreen();
      if (screenshotPath && this.config.autoAnalyze) {
        this.analysisQueue.push(screenshotPath);
        
        if (!this.isAnalyzing) {
          this.processAnalysisQueue();
        }
      }
    } catch (error) {
      console.error("Capture and analyze error:", error);
    }
  }

  private async captureScreen(): Promise<string | null> {
    const timestamp = Date.now();
    const filename = `screenshot_${timestamp}.${this.config.format}`;
    const filepath = join(this.screenshotsDir, filename);

    try {
      // Cross-platform screen capture implementations
      if (process.platform === "win32") {
        await this.captureScreenWindows(filepath);
      } else if (process.platform === "darwin") {
        await this.captureScreenMacOS(filepath);
      } else {
        await this.captureScreenLinux(filepath);
      }

      return filepath;
    } catch (error) {
      console.error("Screen capture failed:", error);
      return null;
    }
  }

  private async captureScreenWindows(filepath: string): Promise<void> {
    const { spawn } = await import("child_process");
    
    return new Promise((resolve, reject) => {
      // Use PowerShell for Windows screen capture
      const powershellScript = `
        Add-Type -AssemblyName System.Windows.Forms
        Add-Type -AssemblyName System.Drawing
        $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
        $bmp = New-Object System.Drawing.Bitmap $bounds.width, $bounds.height
        $graphics = [System.Drawing.Graphics]::FromImage($bmp)
        $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.size)
        $bmp.Save('${filepath.replace(/\\/g, '\\\\')}', [System.Drawing.Imaging.ImageFormat]::${this.config.format === 'jpeg' ? 'Jpeg' : 'Png'})
        $bmp.Dispose()
        $graphics.Dispose()
      `;

      const process = spawn("powershell", ["-Command", powershellScript]);
      
      process.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`PowerShell exited with code ${code}`));
        }
      });

      process.on("error", reject);
    });
  }

  private async captureScreenMacOS(filepath: string): Promise<void> {
    const { spawn } = await import("child_process");
    
    return new Promise((resolve, reject) => {
      const format = this.config.format === "jpeg" ? "jpg" : this.config.format;
      const process = spawn("screencapture", ["-x", "-t", format, filepath]);
      
      process.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`screencapture exited with code ${code}`));
        }
      });

      process.on("error", reject);
    });
  }

  private async captureScreenLinux(filepath: string): Promise<void> {
    const { spawn } = await import("child_process");
    
    return new Promise((resolve, reject) => {
      // Try multiple Linux screen capture tools
      const tools = [
        ["gnome-screenshot", "-f", filepath],
        ["scrot", filepath],
        ["import", "-window", "root", filepath], // ImageMagick
        ["xwd", "-root", "-out", filepath]
      ];

      let currentTool = 0;

      const tryNextTool = () => {
        if (currentTool >= tools.length) {
          reject(new Error("No screen capture tool available on Linux"));
          return;
        }

        const [command, ...args] = tools[currentTool];
        const process = spawn(command, args);

        process.on("close", (code) => {
          if (code === 0) {
            resolve();
          } else {
            currentTool++;
            tryNextTool();
          }
        });

        process.on("error", () => {
          currentTool++;
          tryNextTool();
        });
      };

      tryNextTool();
    });
  }

  private async processAnalysisQueue(): Promise<void> {
    if (this.isAnalyzing || this.analysisQueue.length === 0) {
      return;
    }

    this.isAnalyzing = true;

    try {
      while (this.analysisQueue.length > 0) {
        const screenshotPath = this.analysisQueue.shift()!;
        await this.analyzeScreen(screenshotPath);
      }
    } finally {
      this.isAnalyzing = false;
    }
  }

  async analyzeScreen(screenshotPath: string): Promise<ScreenAnalysis> {
    try {
      const base64Image = await this.imageToBase64(screenshotPath);
      
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are an intelligent screen analyzer that helps with coding and productivity. Analyze the screenshot and provide insights about the user's current activity.

Focus on:
1. What type of activity is happening (coding, browsing, documentation, etc.)
2. If coding, what language and what they're working on
3. Potential issues or suggestions
4. Context about what the user might need help with

Respond with JSON in this format:
{
  "detectedActivity": "coding|browsing|documentation|terminal|design|debugging|research|planning|idle",
  "codeLanguage": "language_if_coding", 
  "context": "brief description of what user is doing",
  "suggestions": ["helpful suggestion 1", "suggestion 2"],
  "confidence": 0.0-1.0
}`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this screenshot and help me understand what I'm working on and how I can be more productive."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/${this.config.format};base64,${base64Image}`
                }
              }
            ]
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 500
      });

      const analysis = JSON.parse(response.choices[0].message.content || "{}");
      
      const screenAnalysis: ScreenAnalysis = {
        id: `analysis_${Date.now()}`,
        timestamp: new Date(),
        screenshotPath,
        analysis: {
          detectedActivity: analysis.detectedActivity || "idle",
          codeLanguage: analysis.codeLanguage,
          context: analysis.context || "No clear activity detected",
          suggestions: analysis.suggestions || [],
          confidence: Math.min(Math.max(analysis.confidence || 0.5, 0), 1)
        },
        metadata: {
          windowTitle: await this.getActiveWindowTitle(),
          activeApplication: await this.getActiveApplication(),
          resolution: await this.getScreenResolution(),
        }
      };

      // Clean up old screenshots to manage storage
      await this.cleanupOldScreenshots();
      
      return screenAnalysis;

    } catch (error) {
      console.error("Screen analysis failed:", error);
      throw error;
    }
  }

  async generateCodingAssistance(analysis: ScreenAnalysis): Promise<CodingAssistance[]> {
    if (analysis.analysis.detectedActivity !== "coding" && 
        analysis.analysis.detectedActivity !== "debugging") {
      return [];
    }

    const suggestions: CodingAssistance[] = [];

    // Convert general suggestions to structured coding assistance
    for (const suggestion of analysis.analysis.suggestions) {
      let type: CodingAssistance["type"] = "code_suggestion";
      let priority: CodingAssistance["priority"] = "medium";

      if (suggestion.toLowerCase().includes("error") || suggestion.toLowerCase().includes("bug")) {
        type = "error_detection";
        priority = "high";
      } else if (suggestion.toLowerCase().includes("test")) {
        type = "testing";
      } else if (suggestion.toLowerCase().includes("optimize")) {
        type = "optimization";
      } else if (suggestion.toLowerCase().includes("document")) {
        type = "documentation";
        priority = "low";
      }

      suggestions.push({
        type,
        priority,
        message: suggestion,
        actionable: true
      });
    }

    return suggestions;
  }

  private async imageToBase64(imagePath: string): Promise<string> {
    try {
      const imageBuffer = await fs.readFile(imagePath);
      return imageBuffer.toString('base64');
    } catch (error) {
      throw new Error(`Failed to read image: ${error}`);
    }
  }

  private async getActiveWindowTitle(): Promise<string | undefined> {
    try {
      const { spawn } = await import("child_process");
      
      if (process.platform === "win32") {
        // Windows PowerShell to get active window
        return new Promise((resolve) => {
          const process = spawn("powershell", ["-Command", "Get-Process | Where-Object {$_.MainWindowTitle} | Select-Object -First 1 -ExpandProperty MainWindowTitle"]);
          let output = "";
          
          process.stdout.on("data", (data) => {
            output += data.toString();
          });
          
          process.on("close", () => {
            resolve(output.trim() || undefined);
          });
        });
      } else if (process.platform === "darwin") {
        // macOS using osascript
        return new Promise((resolve) => {
          const process = spawn("osascript", ["-e", "tell application \"System Events\" to get name of first application process whose frontmost is true"]);
          let output = "";
          
          process.stdout.on("data", (data) => {
            output += data.toString();
          });
          
          process.on("close", () => {
            resolve(output.trim() || undefined);
          });
        });
      } else {
        // Linux using xdotool or wmctrl
        return new Promise((resolve) => {
          const process = spawn("xdotool", ["getwindowfocus", "getwindowname"]);
          let output = "";
          
          process.stdout.on("data", (data) => {
            output += data.toString();
          });
          
          process.on("close", () => {
            resolve(output.trim() || undefined);
          });
        });
      }
    } catch (error) {
      return undefined;
    }
  }

  private async getActiveApplication(): Promise<string | undefined> {
    // Similar cross-platform implementation for active application
    return undefined;
  }

  private async getScreenResolution(): Promise<string | undefined> {
    // Cross-platform screen resolution detection
    return undefined;
  }

  private async cleanupOldScreenshots(): Promise<void> {
    try {
      const files = await fs.readdir(this.screenshotsDir);
      const screenshots = files.filter(f => f.startsWith("screenshot_"));
      
      if (screenshots.length <= 100) return; // Keep last 100 screenshots
      
      // Sort by creation time and delete oldest
      const sortedFiles = screenshots.sort();
      const toDelete = sortedFiles.slice(0, sortedFiles.length - 100);
      
      for (const file of toDelete) {
        await fs.unlink(join(this.screenshotsDir, file));
      }
    } catch (error) {
      console.error("Failed to cleanup screenshots:", error);
    }
  }

  updateConfig(newConfig: Partial<ScreenCaptureConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    if (this.captureInterval && newConfig.captureInterval) {
      this.stopScreenCapture();
      this.startScreenCapture();
    }
  }

  getConfig(): ScreenCaptureConfig {
    return { ...this.config };
  }
}