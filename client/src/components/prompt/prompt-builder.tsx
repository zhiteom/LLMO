import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Wand2, 
  Save, 
  Copy, 
  Play, 
  Plus, 
  X, 
  Star,
  Code,
  FileText,
  Brain,
  Zap,
  Search,
  ChevronDown,
  ChevronRight,
  Settings
} from "lucide-react";
import { PromptTemplate, DEFAULT_PROMPT_TEMPLATES } from "@shared/workspace";

interface PromptBuilderProps {
  onPromptGenerated: (prompt: string, metadata?: any) => void;
}

interface VariableValue {
  name: string;
  value: any;
  type: string;
}

export default function PromptBuilder({ onPromptGenerated }: PromptBuilderProps) {
  const [templates] = useState<PromptTemplate[]>(
    DEFAULT_PROMPT_TEMPLATES.map(template => ({
      ...template,
      id: `template-${Date.now()}-${Math.random()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      usage: 0,
      rating: undefined
    }))
  );
  
  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, any>>({});
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAdvancedMode, setIsAdvancedMode] = useState(false);

  // Custom prompt building
  const [customPrompt, setCustomPrompt] = useState("");
  const [promptMetadata, setPromptMetadata] = useState({
    title: "",
    category: "coding" as const,
    contextInjection: false,
    variableSubstitution: false
  });

  const categories = [
    { id: "all", label: "All Templates", icon: FileText },
    { id: "coding", label: "Coding", icon: Code },
    { id: "research", label: "Research", icon: FileText },
    { id: "analysis", label: "Analysis", icon: Brain },
    { id: "creative", label: "Creative", icon: Star },
    { id: "debugging", label: "Debugging", icon: Zap },
    { id: "documentation", label: "Documentation", icon: FileText },
    { id: "optimization", label: "Optimization", icon: Settings },
    { id: "testing", label: "Testing", icon: Search }
  ];

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = !searchQuery || 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const updateVariableValue = (variableName: string, value: any) => {
    setVariableValues(prev => ({
      ...prev,
      [variableName]: value
    }));
  };

  const generatePrompt = () => {
    if (!selectedTemplate) return;

    let prompt = selectedTemplate.template;
    
    // Simple template substitution (in a real app, use a proper template engine)
    selectedTemplate.variables.forEach(variable => {
      const value = variableValues[variable.name] || variable.defaultValue || "";
      const placeholder = `{{${variable.name}}}`;
      prompt = prompt.replace(new RegExp(placeholder, 'g'), value);
    });

    // Handle conditional blocks (basic implementation)
    prompt = prompt.replace(/{{#if (\w+)}}([\s\S]*?){{\/if}}/g, (match, variableName, content) => {
      const value = variableValues[variableName];
      return value ? content : "";
    });

    setGeneratedPrompt(prompt);
  };

  const copyPrompt = async () => {
    const textToCopy = generatedPrompt || customPrompt;
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch (error) {
      console.error("Failed to copy prompt:", error);
    }
  };

  const usePrompt = () => {
    const promptToUse = generatedPrompt || customPrompt;
    if (promptToUse.trim()) {
      onPromptGenerated(promptToUse, {
        template: selectedTemplate?.name,
        category: selectedTemplate?.category || promptMetadata.category,
        variables: variableValues
      });
    }
  };

  const selectTemplate = (template: PromptTemplate) => {
    setSelectedTemplate(template);
    
    // Initialize variable values with defaults
    const initialValues: Record<string, any> = {};
    template.variables.forEach(variable => {
      initialValues[variable.name] = variable.defaultValue || "";
    });
    setVariableValues(initialValues);
    setGeneratedPrompt("");
  };

  // Auto-generate when variables change
  useEffect(() => {
    if (selectedTemplate && Object.keys(variableValues).length > 0) {
      generatePrompt();
    }
  }, [variableValues, selectedTemplate]);

  return (
    <Card className="h-full flex flex-col" data-testid="prompt-builder">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5" />
            Interactive Prompt Builder
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="advanced-mode" className="text-sm">Advanced</Label>
            <Switch
              id="advanced-mode"
              checked={isAdvancedMode}
              onCheckedChange={setIsAdvancedMode}
              data-testid="switch-advanced-mode"
            />
          </div>
        </CardTitle>
        <CardDescription>
          Build complex prompts with templates, variables, and context injection
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col space-y-4">
        <Tabs defaultValue="templates" className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="custom">Custom Builder</TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="flex-1 flex gap-4">
            {/* Template Library */}
            <div className="w-1/3 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Search Templates</Label>
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                  data-testid="input-template-search"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Category</Label>
                <ScrollArea className="h-40">
                  <div className="space-y-1">
                    {categories.map((category) => {
                      const Icon = category.icon;
                      return (
                        <Button
                          key={category.id}
                          variant={selectedCategory === category.id ? "default" : "ghost"}
                          size="sm"
                          className="w-full justify-start"
                          onClick={() => setSelectedCategory(category.id)}
                          data-testid={`category-${category.id}`}
                        >
                          <Icon className="w-4 h-4 mr-2" />
                          {category.label}
                        </Button>
                      );
                    })}
                  </div>
                </ScrollArea>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-sm font-medium">Templates</Label>
                <ScrollArea className="h-60">
                  <div className="space-y-2">
                    {filteredTemplates.map((template) => (
                      <Card
                        key={template.id}
                        className={`p-3 cursor-pointer transition-colors hover:bg-accent/50 ${
                          selectedTemplate?.id === template.id ? 'ring-2 ring-primary' : ''
                        }`}
                        onClick={() => selectTemplate(template)}
                        data-testid={`template-${template.id}`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <h4 className="text-sm font-medium">{template.name}</h4>
                            <Badge variant="secondary" className="text-xs">
                              {template.category}
                            </Badge>
                          </div>
                          {template.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {template.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1">
                            {template.tags.slice(0, 3).map(tag => (
                              <Badge key={tag} variant="outline" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            {template.tags.length > 3 && (
                              <span className="text-xs text-muted-foreground">
                                +{template.tags.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>

            {/* Template Configuration */}
            <div className="flex-1 space-y-4">
              {selectedTemplate ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">{selectedTemplate.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedTemplate.description}
                    </p>
                  </div>

                  {selectedTemplate.variables.length > 0 && (
                    <div className="space-y-4">
                      <Label className="text-sm font-medium">Configure Variables</Label>
                      <ScrollArea className="h-60">
                        <div className="space-y-4 pr-4">
                          {selectedTemplate.variables.map((variable) => (
                            <div key={variable.name} className="space-y-2">
                              <Label className="text-sm">
                                {variable.name}
                                {variable.required && (
                                  <span className="text-red-500 ml-1">*</span>
                                )}
                              </Label>
                              {variable.description && (
                                <p className="text-xs text-muted-foreground">
                                  {variable.description}
                                </p>
                              )}
                              
                              {variable.type === "text" && (
                                <Textarea
                                  placeholder={`Enter ${variable.name}...`}
                                  value={variableValues[variable.name] || ""}
                                  onChange={(e) => updateVariableValue(variable.name, e.target.value)}
                                  className="min-h-[80px]"
                                  data-testid={`input-${variable.name}`}
                                />
                              )}
                              
                              {variable.type === "select" && variable.options && (
                                <Select
                                  value={variableValues[variable.name] || ""}
                                  onValueChange={(value) => updateVariableValue(variable.name, value)}
                                  data-testid={`select-${variable.name}`}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder={`Select ${variable.name}...`} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {variable.options.map((option) => (
                                      <SelectItem key={option} value={option}>
                                        {option}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                              
                              {variable.type === "number" && (
                                <Input
                                  type="number"
                                  placeholder={`Enter ${variable.name}...`}
                                  value={variableValues[variable.name] || ""}
                                  onChange={(e) => updateVariableValue(variable.name, Number(e.target.value))}
                                  data-testid={`input-${variable.name}`}
                                />
                              )}
                              
                              {variable.type === "boolean" && (
                                <Switch
                                  checked={variableValues[variable.name] || false}
                                  onCheckedChange={(checked) => updateVariableValue(variable.name, checked)}
                                  data-testid={`switch-${variable.name}`}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}

                  {/* Generated Prompt Preview */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Generated Prompt</Label>
                    <Textarea
                      value={generatedPrompt}
                      readOnly
                      className="min-h-[120px] bg-muted/50"
                      placeholder="Generated prompt will appear here..."
                      data-testid="generated-prompt-preview"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={usePrompt}
                      disabled={!generatedPrompt.trim()}
                      data-testid="button-use-prompt"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Use Prompt
                    </Button>
                    <Button
                      variant="outline"
                      onClick={copyPrompt}
                      disabled={!generatedPrompt.trim()}
                      data-testid="button-copy-prompt"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <Wand2 className="w-12 h-12 mx-auto mb-4" />
                    <p>Select a template to get started</p>
                    <p className="text-sm">Choose from {filteredTemplates.length} available templates</p>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="custom" className="flex-1 space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prompt-title">Title</Label>
                  <Input
                    id="prompt-title"
                    placeholder="My Custom Prompt"
                    value={promptMetadata.title}
                    onChange={(e) => setPromptMetadata(prev => ({ ...prev, title: e.target.value }))}
                    data-testid="input-custom-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prompt-category">Category</Label>
                  <Select
                    value={promptMetadata.category}
                    onValueChange={(value: any) => setPromptMetadata(prev => ({ ...prev, category: value }))}
                    data-testid="select-custom-category"
                  >
                    <SelectTrigger id="prompt-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.slice(1).map(category => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isAdvancedMode && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="context-injection"
                      checked={promptMetadata.contextInjection}
                      onCheckedChange={(checked) => 
                        setPromptMetadata(prev => ({ ...prev, contextInjection: checked }))
                      }
                      data-testid="switch-context-injection"
                    />
                    <Label htmlFor="context-injection" className="text-sm">
                      Context Injection
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="variable-substitution"
                      checked={promptMetadata.variableSubstitution}
                      onCheckedChange={(checked) => 
                        setPromptMetadata(prev => ({ ...prev, variableSubstitution: checked }))
                      }
                      data-testid="switch-variable-substitution"
                    />
                    <Label htmlFor="variable-substitution" className="text-sm">
                      Variable Substitution
                    </Label>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="custom-prompt">Prompt Content</Label>
                <Textarea
                  id="custom-prompt"
                  placeholder="Write your custom prompt here..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="min-h-[200px]"
                  data-testid="textarea-custom-prompt"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={usePrompt}
                  disabled={!customPrompt.trim()}
                  data-testid="button-use-custom-prompt"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Use Prompt
                </Button>
                <Button
                  variant="outline"
                  onClick={copyPrompt}
                  disabled={!customPrompt.trim()}
                  data-testid="button-copy-custom-prompt"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  disabled={!customPrompt.trim() || !promptMetadata.title}
                  data-testid="button-save-template"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save as Template
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}