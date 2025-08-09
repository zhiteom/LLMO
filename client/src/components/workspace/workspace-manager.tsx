import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Layout, 
  Grid3X3, 
  Maximize2, 
  Minimize2, 
  X, 
  Settings,
  Save,
  FolderOpen,
  Monitor,
  Code,
  Terminal,
  FileText,
  Brain,
  BarChart3,
  Shield,
  Wrench,
  History
} from "lucide-react";
import { PanelConfig, WorkspaceLayout, DEFAULT_LAYOUTS, PanelType } from "@shared/workspace";

const PANEL_ICONS: Record<PanelType, any> = {
  chat: Brain,
  code_editor: Code,
  file_explorer: FolderOpen,
  terminal: Terminal,
  documentation: FileText,
  model_manager: Monitor,
  performance_dashboard: BarChart3,
  security_monitor: Shield,
  prompt_builder: Wrench,
  session_history: History,
  tools_panel: Settings
};

interface WorkspaceManagerProps {
  currentLayout: WorkspaceLayout | null;
  onLayoutChange: (layout: WorkspaceLayout) => void;
  onPanelToggle: (panelId: string, visible: boolean) => void;
}

export default function WorkspaceManager({
  currentLayout,
  onLayoutChange,
  onPanelToggle
}: WorkspaceManagerProps) {
  const [selectedLayout, setSelectedLayout] = useState<string>("development");
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [draggedPanel, setDraggedPanel] = useState<string | null>(null);

  const loadLayout = useCallback((layoutId: string) => {
    const template = DEFAULT_LAYOUTS[layoutId];
    if (template) {
      const newLayout: WorkspaceLayout = {
        ...template,
        id: `${layoutId}-${Date.now()}`,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      onLayoutChange(newLayout);
      setSelectedLayout(layoutId);
    }
  }, [onLayoutChange]);

  const saveCurrentLayout = useCallback(() => {
    if (currentLayout) {
      // In a real app, this would save to backend
      console.log("Saving layout:", currentLayout);
      localStorage.setItem(`workspace-${currentLayout.id}`, JSON.stringify(currentLayout));
    }
  }, [currentLayout]);

  const togglePanel = useCallback((panelId: string) => {
    const panel = currentLayout?.panels.find(p => p.id === panelId);
    if (panel) {
      onPanelToggle(panelId, !panel.isVisible);
    }
  }, [currentLayout, onPanelToggle]);

  const resizePanel = useCallback((panelId: string, width: number, height: number) => {
    if (!currentLayout) return;
    
    const updatedLayout = {
      ...currentLayout,
      panels: currentLayout.panels.map(panel =>
        panel.id === panelId
          ? { ...panel, position: { ...panel.position, width, height } }
          : panel
      ),
      updatedAt: new Date()
    };
    
    onLayoutChange(updatedLayout);
  }, [currentLayout, onLayoutChange]);

  const movePanel = useCallback((panelId: string, x: number, y: number) => {
    if (!currentLayout) return;
    
    const updatedLayout = {
      ...currentLayout,
      panels: currentLayout.panels.map(panel =>
        panel.id === panelId
          ? { ...panel, position: { ...panel.position, x, y } }
          : panel
      ),
      updatedAt: new Date()
    };
    
    onLayoutChange(updatedLayout);
  }, [currentLayout, onLayoutChange]);

  // Load default layout on mount
  useEffect(() => {
    if (!currentLayout) {
      loadLayout("development");
    }
  }, [currentLayout, loadLayout]);

  return (
    <div className="workspace-manager h-screen flex flex-col bg-background" data-testid="workspace-manager">
      {/* Workspace Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-4">
          <Layout className="w-6 h-6" />
          <div>
            <h1 className="text-xl font-semibold" data-testid="workspace-title">
              {currentLayout?.name || "LLM Runner Workspace"}
            </h1>
            <p className="text-sm text-muted-foreground" data-testid="workspace-description">
              {currentLayout?.description || "Multi-modal AI development environment"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Layout Selector */}
          <Select value={selectedLayout} onValueChange={loadLayout} data-testid="layout-selector">
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select layout" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="development" data-testid="layout-development">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Development
                </div>
              </SelectItem>
              <SelectItem value="research" data-testid="layout-research">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Research
                </div>
              </SelectItem>
              <SelectItem value="monitoring" data-testid="layout-monitoring">
                <div className="flex items-center gap-2">
                  <Monitor className="w-4 h-4" />
                  Monitoring
                </div>
              </SelectItem>
            </SelectContent>
          </Select>

          <Separator orientation="vertical" className="h-6" />

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCustomizing(!isCustomizing)}
            data-testid="button-customize"
          >
            <Settings className="w-4 h-4" />
            Customize
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={saveCurrentLayout}
            data-testid="button-save-layout"
          >
            <Save className="w-4 h-4" />
            Save
          </Button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Customization Sidebar */}
        {isCustomizing && (
          <Card className="w-80 border-r rounded-none border-t-0 border-l-0 border-b-0">
            <CardHeader>
              <CardTitle className="text-lg">Workspace Settings</CardTitle>
              <CardDescription>Customize your workspace layout and panels</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="panels" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="panels">Panels</TabsTrigger>
                  <TabsTrigger value="layout">Layout</TabsTrigger>
                </TabsList>

                <TabsContent value="panels" className="space-y-4">
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Panel Visibility</Label>
                    {currentLayout?.panels.map((panel) => {
                      const Icon = PANEL_ICONS[panel.type];
                      return (
                        <div
                          key={panel.id}
                          className="flex items-center justify-between p-2 rounded-md border bg-card hover:bg-accent/50 transition-colors"
                          data-testid={`panel-control-${panel.id}`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon className="w-4 h-4" />
                            <span className="text-sm">{panel.title}</span>
                          </div>
                          <Switch
                            checked={panel.isVisible}
                            onCheckedChange={() => togglePanel(panel.id)}
                            data-testid={`switch-${panel.id}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>

                <TabsContent value="layout" className="space-y-4">
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Layout Options</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex flex-col gap-1 h-auto p-3"
                        data-testid="button-grid-layout"
                      >
                        <Grid3X3 className="w-4 h-4" />
                        <span className="text-xs">Grid</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex flex-col gap-1 h-auto p-3"
                        data-testid="button-split-layout"
                      >
                        <Layout className="w-4 h-4" />
                        <span className="text-xs">Split</span>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-sm font-medium">Theme</Label>
                    <Select 
                      value={currentLayout?.theme || "dark"}
                      onValueChange={(theme) => {
                        if (currentLayout) {
                          onLayoutChange({
                            ...currentLayout,
                            theme: theme as "light" | "dark" | "auto",
                            updatedAt: new Date()
                          });
                        }
                      }}
                      data-testid="theme-selector"
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="auto">Auto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Main Workspace Area */}
        <div className="flex-1 relative" data-testid="workspace-content">
          {currentLayout ? (
            <WorkspaceRenderer
              layout={currentLayout}
              onPanelResize={resizePanel}
              onPanelMove={movePanel}
              isCustomizing={isCustomizing}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-2">
                <Layout className="w-12 h-12 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">Loading workspace...</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between p-2 border-t bg-muted/50 text-xs" data-testid="status-bar">
        <div className="flex items-center gap-4">
          <span>Layout: {currentLayout?.name}</span>
          <Separator orientation="vertical" className="h-4" />
          <span>Panels: {currentLayout?.panels.filter(p => p.isVisible).length || 0} active</span>
        </div>
        <div className="flex items-center gap-2">
          {currentLayout?.panels.filter(p => p.isVisible).map(panel => (
            <Badge key={panel.id} variant="secondary" className="text-xs">
              {panel.title}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

interface WorkspaceRendererProps {
  layout: WorkspaceLayout;
  onPanelResize: (panelId: string, width: number, height: number) => void;
  onPanelMove: (panelId: string, x: number, y: number) => void;
  isCustomizing: boolean;
}

function WorkspaceRenderer({ 
  layout, 
  onPanelResize, 
  onPanelMove, 
  isCustomizing 
}: WorkspaceRendererProps) {
  return (
    <div className="relative w-full h-full overflow-hidden">
      {layout.panels
        .filter(panel => panel.isVisible)
        .map((panel) => (
          <WorkspacePanel
            key={panel.id}
            panel={panel}
            isCustomizing={isCustomizing}
            onResize={onPanelResize}
            onMove={onPanelMove}
          />
        ))}
    </div>
  );
}

interface WorkspacePanelProps {
  panel: PanelConfig;
  isCustomizing: boolean;
  onResize: (panelId: string, width: number, height: number) => void;
  onMove: (panelId: string, x: number, y: number) => void;
}

function WorkspacePanel({ 
  panel, 
  isCustomizing, 
  onResize, 
  onMove 
}: WorkspacePanelProps) {
  const Icon = PANEL_ICONS[panel.type];

  const style = {
    position: "absolute" as const,
    left: `${panel.position.x}%`,
    top: `${panel.position.y}%`,
    width: `${panel.position.width}%`,
    height: `${panel.position.height}%`,
  };

  return (
    <div 
      style={style}
      className={`border bg-card ${isCustomizing ? 'border-primary border-2' : 'border-border'} rounded-md overflow-hidden`}
      data-testid={`panel-${panel.id}`}
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between p-2 border-b bg-muted/50">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4" />
          <span className="text-sm font-medium">{panel.title}</span>
        </div>
        <div className="flex items-center gap-1">
          {panel.canResize && (
            <Button variant="ghost" size="sm" className="w-6 h-6 p-0">
              <Maximize2 className="w-3 h-3" />
            </Button>
          )}
          {panel.canClose && (
            <Button variant="ghost" size="sm" className="w-6 h-6 p-0">
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>

      {/* Panel Content */}
      <div className="flex-1 p-4 h-full overflow-auto">
        <PanelContent type={panel.type} />
      </div>
    </div>
  );
}

function PanelContent({ type }: { type: PanelType }) {
  switch (type) {
    case "chat":
      return <div className="h-full">Chat Interface Component Would Go Here</div>;
    case "code_editor":
      return <div className="h-full">Code Editor Component Would Go Here</div>;
    case "file_explorer":
      return <div className="h-full">File Explorer Component Would Go Here</div>;
    case "terminal":
      return <div className="h-full">Terminal Component Would Go Here</div>;
    case "model_manager":
      return <div className="h-full">Model Manager Component Would Go Here</div>;
    case "performance_dashboard":
      return <div className="h-full">Performance Dashboard Component Would Go Here</div>;
    case "security_monitor":
      return <div className="h-full">Security Monitor Component Would Go Here</div>;
    default:
      return (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <div className="text-center">
            <Settings className="w-8 h-8 mx-auto mb-2" />
            <p>Panel: {type}</p>
            <p className="text-xs">Component not implemented</p>
          </div>
        </div>
      );
  }
}