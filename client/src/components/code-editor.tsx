import { useState } from "react";
import { Play, Code, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CodeEditorProps {
  code: string;
  onCodeChange: (code: string) => void;
  language: string;
  onLanguageChange: (language: string) => void;
  onRunCode: () => void;
  onFormatCode: () => void;
  isRunning: boolean;
}

export default function CodeEditor({
  code,
  onCodeChange,
  language,
  onLanguageChange,
  onRunCode,
  onFormatCode,
  isRunning,
}: CodeEditorProps) {
  const [output, setOutput] = useState("🤖 AI Code Assistant Ready\n\nRun your code to see output here...");

  const handleRunCode = () => {
    onRunCode();
    
    // Simulate code execution output
    const timestamp = new Date().toLocaleTimeString();
    setOutput(prev => 
      prev + `\n\n[${timestamp}] Code executed:\n` +
      `Language: ${language}\n` +
      `Lines: ${code.split('\n').length}\n` +
      `Status: ✅ Success`
    );
  };

  const clearOutput = () => {
    setOutput("🤖 AI Code Assistant Ready\n\nRun your code to see output here...");
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Editor Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h3 className="font-semibold">Code Editor</h3>
            <Select value={language} onValueChange={onLanguageChange}>
              <SelectTrigger className="w-32 bg-secondary text-secondary-foreground" data-testid="select-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="python">Python</SelectItem>
                <SelectItem value="javascript">JavaScript</SelectItem>
                <SelectItem value="typescript">TypeScript</SelectItem>
                <SelectItem value="html">HTML</SelectItem>
                <SelectItem value="css">CSS</SelectItem>
                <SelectItem value="sql">SQL</SelectItem>
                <SelectItem value="java">Java</SelectItem>
                <SelectItem value="cpp">C++</SelectItem>
                <SelectItem value="go">Go</SelectItem>
                <SelectItem value="rust">Rust</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onFormatCode}
              className="hover-lift"
              data-testid="button-format-code"
            >
              <Code className="w-4 h-4 mr-1" />
              Format
            </Button>
            <Button
              onClick={handleRunCode}
              disabled={isRunning || !code.trim()}
              className="hover-lift"
              data-testid="button-run-code"
            >
              <Play className="w-4 h-4 mr-1" />
              {isRunning ? "Running..." : "Run"}
            </Button>
          </div>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 flex">
        {/* Code Input */}
        <div className="flex-1 code-bg">
          <div className="w-full h-full overflow-auto">
            <Textarea
              className="w-full h-full bg-transparent text-foreground font-mono text-sm p-4 resize-none border-none outline-none focus:ring-0 syntax-highlight min-w-0 whitespace-pre"
              style={{ minWidth: '100%', whiteSpace: 'pre' }}
              placeholder={`# Start coding in ${language} here or ask the AI assistant for help...

# Example for OpenRouter integration:
from openai import OpenAI

client = OpenAI(
    api_key="your-openrouter-key",
    base_url="https://openrouter.ai/api/v1",
)

response = client.chat.completions.create(
    model="openai/gpt-4o",
    messages=[
        {"role": "system", "content": "You are a helpful coding assistant."},
        {"role": "user", "content": "Write a function to reverse a string"}
    ],
    max_tokens=500
)

print(response.choices[0].message.content)`}
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              data-testid="textarea-code"
            />
          </div>
        </div>

        {/* Output Panel */}
        <div className="w-1/3 border-l border-border bg-card flex flex-col">
          <div className="bg-secondary border-b border-border p-3 flex items-center justify-between">
            <h4 className="text-sm font-medium">Output</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearOutput}
              data-testid="button-clear-output"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
          <ScrollArea className="flex-1 p-4">
            <pre className="font-mono text-xs text-muted-foreground whitespace-pre-wrap">
              {output}
            </pre>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
