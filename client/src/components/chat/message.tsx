import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";

interface MessageProps {
  message: {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: Date;
    metadata?: any;
  };
}

export default function Message({ message }: MessageProps) {
  const [isCodeExpanded, setIsCodeExpanded] = useState(false);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied",
        description: "Content copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const renderContent = (content: string) => {
    // Simple code block detection
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.slice(lastIndex, match.index)
        });
      }

      // Add code block
      parts.push({
        type: 'code',
        language: match[1] || 'text',
        content: match[2]
      });

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex)
      });
    }

    if (parts.length === 0) {
      parts.push({ type: 'text', content });
    }

    return parts.map((part, index) => {
      if (part.type === 'code') {
        return (
          <div key={index} className="code-block mt-4">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="secondary" className="text-xs">
                {part.language}
              </Badge>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => copyToClipboard(part.content)}
                  data-testid="copy-code"
                >
                  <i className="fas fa-copy mr-1"></i>
                  Copy
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  data-testid="execute-code"
                >
                  <i className="fas fa-play mr-1"></i>
                  Execute
                </Button>
              </div>
            </div>
            <pre className="text-sm text-slate-200 overflow-x-auto bg-slate-900 p-4 rounded border border-slate-700">
              <code>{part.content}</code>
            </pre>
          </div>
        );
      }
      
      return (
        <div key={index} className="prose prose-sm prose-invert max-w-none">
          {part.content.split('\n').map((line, lineIndex) => (
            <p key={lineIndex} className="mb-2 last:mb-0">
              {line || '\u00A0'}
            </p>
          ))}
        </div>
      );
    });
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end" data-testid={`message-${message.id}`}>
        <div className="message-bubble user">
          <p className="text-sm">{message.content}</p>
          <span className="text-xs text-primary-foreground/70 mt-2 block">
            You • {formatTime(message.timestamp)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start" data-testid={`message-${message.id}`}>
      <div className="message-bubble assistant">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-6 h-6 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
            <i className="fas fa-brain text-white text-xs"></i>
          </div>
          <span className="text-sm font-medium text-foreground">
            {message.metadata?.model || "AI Assistant"}
          </span>
          <span className="text-xs text-muted-foreground">
            • {formatTime(message.timestamp)}
          </span>
        </div>
        
        <div className="message-content">
          {renderContent(message.content)}
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center space-x-3 mt-4 pt-3 border-t border-border">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => copyToClipboard(message.content)}
            data-testid="copy-message"
          >
            <i className="fas fa-copy mr-1"></i>
            Copy
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            data-testid="save-to-notebook"
          >
            <i className="fas fa-book mr-1"></i>
            Save
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            data-testid="thumbs-up"
          >
            <i className="fas fa-thumbs-up mr-1"></i>
            Good
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            data-testid="thumbs-down"
          >
            <i className="fas fa-thumbs-down mr-1"></i>
            Poor
          </Button>
        </div>
      </div>
    </div>
  );
}
