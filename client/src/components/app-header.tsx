import { Settings, Bot, Wifi } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AppHeaderProps {
  selectedModel: string;
  onModelChange: (model: string) => void;
  onToggleMobileMenu: () => void;
}

export default function AppHeader({ selectedModel, onModelChange, onToggleMobileMenu }: AppHeaderProps) {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              {/* Custom logo image replacing the old gradient icon */}
              <img src={logo} alt="AI Logo" className="w-8 h-8" />
              {/* Display the app name without gradient so the logo stands out */}
              <h1 className="text-xl font-semibold text-foreground">AI Code Assistant</h1>
            </div>
            <div className="hidden md:flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full pulse-ring"></div>
              <Wifi className="w-3 h-3" />
              <span>Connected to OpenRouter</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={onToggleMobileMenu}
              data-testid="button-mobile-menu"
            >
              <Bot className="w-4 h-4" />
            </Button>

            {/* Model Selector */}
            <Select value={selectedModel} onValueChange={onModelChange}>
              <SelectTrigger className="w-48 bg-secondary text-secondary-foreground" data-testid="select-model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai/gpt-4o">GPT-4 Omni</SelectItem>
                <SelectItem value="anthropic/claude-3-opus">Claude 3 Opus</SelectItem>
                <SelectItem value="deepseek/deepseek-r1">DeepSeek R1</SelectItem>
                <SelectItem value="google/gemini-pro">Gemini Pro</SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              variant="ghost" 
              size="sm"
              data-testid="button-settings"
            >
              <Settings className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
