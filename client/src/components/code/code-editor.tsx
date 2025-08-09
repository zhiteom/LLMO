import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";

export default function CodeEditor() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [output, setOutput] = useState("");
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionHistory, setExecutionHistory] = useState<any[]>([]);

  const supportedLanguages = [
    { value: "python", label: "Python", icon: "fab fa-python" },
    { value: "javascript", label: "JavaScript", icon: "fab fa-js" },
    { value: "bash", label: "Bash", icon: "fas fa-terminal" },
    { value: "sql", label: "SQL", icon: "fas fa-database" },
  ];

  const codeTemplates = {
    python: `# Python example
import pandas as pd
import numpy as np

def analyze_data():
    # Generate sample data
    data = np.random.randn(100, 3)
    df = pd.DataFrame(data, columns=['A', 'B', 'C'])
    
    print("Data shape:", df.shape)
    print("\\nSummary statistics:")
    print(df.describe())
    
    return df

# Execute analysis
result = analyze_data()`,
    javascript: `// JavaScript example
function analyzeArray(arr) {
    const stats = {
        length: arr.length,
        sum: arr.reduce((a, b) => a + b, 0),
        mean: 0,
        max: Math.max(...arr),
        min: Math.min(...arr)
    };
    
    stats.mean = stats.sum / stats.length;
    
    console.log('Array Analysis:', stats);
    return stats;
}

// Test with sample data
const sampleData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
analyzeArray(sampleData);`,
    bash: `#!/bin/bash
# Bash example

echo "System Information:"
echo "===================="
echo "Date: $(date)"
echo "User: $(whoami)"
echo "Directory: $(pwd)"
echo "Files in current directory:"
ls -la`,
    sql: `-- SQL example
SELECT 
    COUNT(*) as total_records,
    AVG(value) as average_value,
    MAX(value) as max_value,
    MIN(value) as min_value
FROM sample_table
WHERE created_date >= '2024-01-01'
GROUP BY category
ORDER BY average_value DESC;`
  };

  const executeCode = async () => {
    if (!code.trim()) {
      toast({
        title: "Error",
        description: "Please enter some code to execute",
        variant: "destructive",
      });
      return;
    }

    setIsExecuting(true);
    setOutput("");

    try {
      // Simulate code execution (in production, this would call a sandboxed execution environment)
      await new Promise(resolve => setTimeout(resolve, 1000));

      const executionResult = {
        id: Date.now(),
        language,
        code,
        timestamp: new Date(),
        status: "success",
        output: `Code executed successfully!\n\nLanguage: ${language}\nExecution time: ${Math.random() * 2 + 0.5}s\n\n${getSimulatedOutput(language)}`,
      };

      setOutput(executionResult.output);
      setExecutionHistory(prev => [executionResult, ...prev.slice(0, 9)]); // Keep last 10 executions

      toast({
        title: "Success",
        description: "Code executed successfully",
      });

    } catch (error) {
      const errorResult = {
        id: Date.now(),
        language,
        code,
        timestamp: new Date(),
        status: "error",
        output: `Error executing code: ${error}`,
      };

      setOutput(errorResult.output);
      setExecutionHistory(prev => [errorResult, ...prev.slice(0, 9)]);

      toast({
        title: "Execution Error",
        description: "An error occurred while executing the code",
        variant: "destructive",
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const getSimulatedOutput = (lang: string) => {
    switch (lang) {
      case "python":
        return `Data shape: (100, 3)

Summary statistics:
              A         B         C
count  100.000000  100.000000  100.000000
mean     0.052341    -0.123456   0.234567
std      0.987654     1.012345   0.876543
min     -2.345678    -2.456789  -1.987654
25%     -0.456789    -0.789012  -0.345678
50%      0.123456    -0.234567   0.456789
75%      0.678901     0.567890   0.789012
max      2.345678     2.678901   2.123456`;
      case "javascript":
        return `Array Analysis: {
  length: 10,
  sum: 55,
  mean: 5.5,
  max: 10,
  min: 1
}`;
      case "bash":
        return `System Information:
====================
Date: ${new Date().toString()}
User: developer
Directory: /workspace/llm-runner
Files in current directory:
total 24
drwxr-xr-x  6 developer developer 4096 Dec 10 10:30 .
drwxr-xr-x  3 developer developer 4096 Dec 10 09:15 ..
-rw-r--r--  1 developer developer 1234 Dec 10 10:30 package.json
drwxr-xr-x  4 developer developer 4096 Dec 10 10:25 src
drwxr-xr-x  2 developer developer 4096 Dec 10 10:20 dist`;
      case "sql":
        return `total_records | average_value | max_value | min_value | category
-------------|---------------|-----------|-----------|----------
        1250 |        87.34 |    156.78 |     12.45 | A
         890 |        65.21 |    134.56 |      8.90 | B
         567 |        45.67 |     98.76 |      3.21 | C

(3 rows affected)`;
      default:
        return "Code executed successfully";
    }
  };

  const loadTemplate = () => {
    setCode(codeTemplates[language as keyof typeof codeTemplates] || "");
  };

  const clearEditor = () => {
    setCode("");
    setOutput("");
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date);
  };

  return (
    <div className="h-full flex" data-testid="code-editor">
      {/* Main Editor */}
      <div className="flex-1 flex flex-col">
        {/* Editor Header */}
        <div className="bg-surface border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-40" data-testid="language-selector">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {supportedLanguages.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      <div className="flex items-center space-x-2">
                        <i className={lang.icon}></i>
                        <span>{lang.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Badge variant="secondary" className="text-xs">
                {supportedLanguages.find(l => l.value === language)?.label || language}
              </Badge>
            </div>

            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={loadTemplate} data-testid="load-template">
                <i className="fas fa-file-code mr-2"></i>
                Load Template
              </Button>
              <Button variant="outline" size="sm" onClick={clearEditor} data-testid="clear-editor">
                <i className="fas fa-trash mr-2"></i>
                Clear
              </Button>
              <Button 
                onClick={executeCode} 
                disabled={isExecuting}
                className="bg-primary hover:bg-primary/90"
                data-testid="execute-code"
              >
                {isExecuting ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Executing...
                  </>
                ) : (
                  <>
                    <i className="fas fa-play mr-2"></i>
                    Execute
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Code Editor */}
        <div className="flex-1 p-4">
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={`Write your ${language} code here...`}
            className="h-full font-mono text-sm resize-none bg-muted border-border"
            data-testid="code-textarea"
          />
        </div>

        {/* Output Panel */}
        <div className="h-1/3 border-t border-border bg-surface">
          <div className="p-4 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground flex items-center">
              <i className="fas fa-terminal mr-2"></i>
              Output
            </h3>
          </div>
          <ScrollArea className="h-full p-4">
            {output ? (
              <pre className="text-sm text-foreground font-mono whitespace-pre-wrap" data-testid="code-output">
                {output}
              </pre>
            ) : (
              <div className="text-center py-8">
                <i className="fas fa-code text-2xl text-muted-foreground mb-2"></i>
                <p className="text-muted-foreground text-sm">
                  Execute code to see output here
                </p>
              </div>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* Execution History Sidebar */}
      <div className="w-80 bg-surface border-l border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Execution History</h3>
        </div>
        
        <ScrollArea className="flex-1 p-4">
          {executionHistory.length === 0 ? (
            <div className="text-center py-8">
              <i className="fas fa-history text-2xl text-muted-foreground mb-2"></i>
              <p className="text-muted-foreground text-sm">No executions yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {executionHistory.map((execution) => (
                <Card 
                  key={execution.id} 
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => {
                    setCode(execution.code);
                    setLanguage(execution.language);
                    setOutput(execution.output);
                  }}
                  data-testid={`execution-${execution.id}`}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <Badge 
                        variant={execution.status === "success" ? "default" : "destructive"}
                        className="text-xs"
                      >
                        {execution.language}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(execution.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {execution.code.split('\n')[0]}
                    </p>
                    <div className="flex items-center mt-2">
                      <i className={`fas ${execution.status === "success" ? "fa-check text-emerald-500" : "fa-times text-red-500"} mr-2`}></i>
                      <span className="text-xs text-muted-foreground">
                        {execution.status === "success" ? "Success" : "Error"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
