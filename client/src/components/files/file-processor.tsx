import { useState, useCallback, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Upload,
  File,
  FileText,
  Image,
  FileCode,
  Database,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
  Download,
  Eye,
  Brain,
  Trash2
} from "lucide-react";
import { FileProcessingResult } from "@shared/workspace";

interface FileProcessorProps {
  onFileProcessed: (result: FileProcessingResult) => void;
  onFilesSelected: (files: FileProcessingResult[]) => void;
}

interface ProcessingFile {
  id: string;
  file: File;
  status: "pending" | "processing" | "completed" | "error";
  progress: number;
  result?: FileProcessingResult;
  error?: string;
}

const FILE_TYPE_ICONS = {
  pdf: FileText,
  csv: Database,
  json: FileCode,
  md: FileText,
  txt: FileText,
  code: FileCode,
  image: Image,
  document: File
};

const SUPPORTED_EXTENSIONS = {
  // Documents
  ".pdf": "pdf",
  ".doc": "document",
  ".docx": "document",
  ".txt": "txt",
  ".md": "md",
  ".rtf": "document",
  
  // Data files
  ".csv": "csv",
  ".json": "json",
  ".xml": "code",
  ".yaml": "code",
  ".yml": "code",
  
  // Code files
  ".js": "code",
  ".ts": "code",
  ".jsx": "code",
  ".tsx": "code",
  ".py": "code",
  ".java": "code",
  ".cpp": "code",
  ".c": "code",
  ".cs": "code",
  ".php": "code",
  ".rb": "code",
  ".go": "code",
  ".rs": "code",
  ".sql": "code",
  ".html": "code",
  ".css": "code",
  ".scss": "code",
  
  // Images
  ".jpg": "image",
  ".jpeg": "image", 
  ".png": "image",
  ".gif": "image",
  ".bmp": "image",
  ".svg": "image",
  ".webp": "image"
};

export default function FileProcessor({ onFileProcessed, onFilesSelected }: FileProcessorProps) {
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([]);
  const [completedFiles, setCompletedFiles] = useState<FileProcessingResult[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFileType = (filename: string): keyof typeof FILE_TYPE_ICONS => {
    const extension = `.${filename.split('.').pop()?.toLowerCase()}`;
    return (SUPPORTED_EXTENSIONS as any)[extension] || "document";
  };

  const isFileSupported = (filename: string): boolean => {
    const extension = `.${filename.split('.').pop()?.toLowerCase()}`;
    return extension in SUPPORTED_EXTENSIONS;
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, []);

  const handleFileSelect = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    processFiles(files);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const processFiles = async (files: File[]) => {
    const newProcessingFiles = files
      .filter(file => isFileSupported(file.name))
      .map(file => ({
        id: `file-${Date.now()}-${Math.random()}`,
        file,
        status: "pending" as const,
        progress: 0
      }));

    setProcessingFiles(prev => [...prev, ...newProcessingFiles]);

    // Process each file
    for (const processingFile of newProcessingFiles) {
      await processFile(processingFile);
    }
  };

  const processFile = async (processingFile: ProcessingFile) => {
    const { id, file } = processingFile;
    
    try {
      // Update status to processing
      setProcessingFiles(prev => 
        prev.map(pf => 
          pf.id === id 
            ? { ...pf, status: "processing", progress: 10 }
            : pf
        )
      );

      const fileType = getFileType(file.name);
      let result: FileProcessingResult;

      switch (fileType) {
        case "txt":
        case "md":
          result = await processTextFile(file, id);
          break;
        case "csv":
          result = await processCsvFile(file, id);
          break;
        case "json":
          result = await processJsonFile(file, id);
          break;
        case "pdf":
          result = await processPdfFile(file, id);
          break;
        case "image":
          result = await processImageFile(file, id);
          break;
        case "code":
          result = await processCodeFile(file, id);
          break;
        default:
          result = await processGenericFile(file, id);
      }

      // Update progress during processing
      for (let progress = 20; progress <= 90; progress += 20) {
        setProcessingFiles(prev => 
          prev.map(pf => 
            pf.id === id 
              ? { ...pf, progress }
              : pf
          )
        );
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Mark as completed
      setProcessingFiles(prev => 
        prev.map(pf => 
          pf.id === id 
            ? { ...pf, status: "completed", progress: 100, result }
            : pf
        )
      );

      setCompletedFiles(prev => [...prev, result]);
      onFileProcessed(result);

    } catch (error) {
      console.error("File processing error:", error);
      
      setProcessingFiles(prev => 
        prev.map(pf => 
          pf.id === id 
            ? { 
                ...pf, 
                status: "error", 
                error: error instanceof Error ? error.message : "Processing failed" 
              }
            : pf
        )
      );
    }
  };

  const processTextFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    const text = await file.text();
    
    return {
      id,
      filename: file.name,
      type: file.name.endsWith('.md') ? 'md' : 'txt',
      size: file.size,
      processed: true,
      content: {
        text,
        metadata: {
          wordCount: text.split(/\s+/).length,
          lineCount: text.split('\n').length,
          encoding: 'utf-8'
        }
      },
      processingTime: 500,
      createdAt: new Date()
    };
  };

  const processCsvFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0]?.split(',').map(h => h.trim()) || [];
    const rows = lines.slice(1).map(line => 
      line.split(',').map(cell => cell.trim())
    );

    return {
      id,
      filename: file.name,
      type: 'csv',
      size: file.size,
      processed: true,
      content: {
        text,
        metadata: {
          headers,
          rowCount: rows.length,
          columnCount: headers.length
        },
        structure: {
          headers,
          sampleRows: rows.slice(0, 5)
        }
      },
      processingTime: 800,
      createdAt: new Date()
    };
  };

  const processJsonFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    const text = await file.text();
    let parsedData;
    
    try {
      parsedData = JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON format");
    }

    return {
      id,
      filename: file.name,
      type: 'json',
      size: file.size,
      processed: true,
      content: {
        text,
        metadata: {
          isArray: Array.isArray(parsedData),
          keyCount: typeof parsedData === 'object' ? Object.keys(parsedData).length : 0
        },
        structure: parsedData
      },
      processingTime: 600,
      createdAt: new Date()
    };
  };

  const processPdfFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    // In a real implementation, you'd use a PDF parsing library
    // For now, we'll simulate PDF processing
    
    return {
      id,
      filename: file.name,
      type: 'pdf',
      size: file.size,
      processed: true,
      content: {
        text: "[PDF content would be extracted here using a PDF parsing library]",
        metadata: {
          pageCount: Math.floor(Math.random() * 50) + 1,
          extractedText: true
        }
      },
      processingTime: 2000,
      createdAt: new Date()
    };
  };

  const processImageFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          id,
          filename: file.name,
          type: 'image',
          size: file.size,
          processed: true,
          content: {
            metadata: {
              width: img.width,
              height: img.height,
              format: file.type,
              url: URL.createObjectURL(file)
            }
          },
          processingTime: 300,
          createdAt: new Date()
        });
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const processCodeFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    const text = await file.text();
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    return {
      id,
      filename: file.name,
      type: 'code',
      size: file.size,
      processed: true,
      content: {
        text,
        metadata: {
          language: extension,
          lineCount: text.split('\n').length,
          characterCount: text.length
        }
      },
      processingTime: 400,
      createdAt: new Date()
    };
  };

  const processGenericFile = async (file: File, id: string): Promise<FileProcessingResult> => {
    return {
      id,
      filename: file.name,
      type: 'document',
      size: file.size,
      processed: false,
      error: "File type not supported for content extraction",
      processingTime: 100,
      createdAt: new Date()
    };
  };

  const removeFile = (id: string) => {
    setProcessingFiles(prev => prev.filter(pf => pf.id !== id));
    setCompletedFiles(prev => prev.filter(cf => cf.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const selectFiles = () => {
    onFilesSelected(completedFiles.filter(f => f.processed));
  };

  return (
    <Card className="h-full flex flex-col" data-testid="file-processor">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            File Processor
          </div>
          {completedFiles.length > 0 && (
            <Button
              size="sm"
              onClick={selectFiles}
              data-testid="button-use-files"
            >
              <Brain className="w-4 h-4 mr-2" />
              Use Files ({completedFiles.filter(f => f.processed).length})
            </Button>
          )}
        </CardTitle>
        <CardDescription>
          Drag & drop files or click to upload. Supports documents, data files, code, and images.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col space-y-4">
        {/* Drop Zone */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
            isDragOver
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleFileSelect}
          data-testid="drop-zone"
        >
          <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">
            {isDragOver ? 'Drop files here' : 'Drag & drop files here'}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Or click to select files from your computer
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            <Badge variant="secondary">PDF</Badge>
            <Badge variant="secondary">CSV</Badge>
            <Badge variant="secondary">JSON</Badge>
            <Badge variant="secondary">Code</Badge>
            <Badge variant="secondary">Images</Badge>
            <Badge variant="secondary">Text</Badge>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileInput}
          accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.js,.ts,.py,.java,.cpp,.html,.css,.jpg,.png,.gif,.svg"
        />

        {/* Processing Files */}
        {processingFiles.length > 0 && (
          <div className="space-y-4">
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Processing Files</h4>
              <ScrollArea className="h-40">
                <div className="space-y-2 pr-4">
                  {processingFiles.map((pf) => {
                    const Icon = FILE_TYPE_ICONS[getFileType(pf.file.name)];
                    const StatusIcon = pf.status === "completed" ? CheckCircle : 
                                     pf.status === "error" ? AlertCircle : Loader2;
                    
                    return (
                      <div
                        key={pf.id}
                        className="flex items-center justify-between p-2 rounded border bg-card"
                        data-testid={`processing-file-${pf.id}`}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <Icon className="w-4 h-4" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {pf.file.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(pf.file.size)}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="w-20">
                            {pf.status === "processing" && (
                              <Progress value={pf.progress} className="h-2" />
                            )}
                          </div>
                          
                          <StatusIcon 
                            className={`w-4 h-4 ${
                              pf.status === "completed" ? "text-green-500" :
                              pf.status === "error" ? "text-red-500" :
                              "text-blue-500 animate-spin"
                            }`}
                          />
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(pf.id)}
                            className="w-6 h-6 p-0"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* Completed Files */}
        {completedFiles.length > 0 && (
          <div className="space-y-4">
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Processed Files</h4>
              <ScrollArea className="h-40">
                <div className="space-y-2 pr-4">
                  {completedFiles.map((file) => {
                    const Icon = FILE_TYPE_ICONS[file.type];
                    
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2 rounded border bg-card"
                        data-testid={`completed-file-${file.id}`}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <Icon className="w-4 h-4" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {file.filename}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{formatFileSize(file.size)}</span>
                              {file.processed && (
                                <>
                                  <span>•</span>
                                  <Badge variant="outline" className="text-xs">
                                    Processed
                                  </Badge>
                                </>
                              )}
                              {file.error && (
                                <>
                                  <span>•</span>
                                  <Badge variant="destructive" className="text-xs">
                                    Error
                                  </Badge>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-6 h-6 p-0"
                            data-testid={`button-view-${file.id}`}
                          >
                            <Eye className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(file.id)}
                            className="w-6 h-6 p-0"
                            data-testid={`button-remove-${file.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* Error Display */}
        {processingFiles.some(pf => pf.status === "error") && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Some files failed to process. Check the file formats and try again.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}