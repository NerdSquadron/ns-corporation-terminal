import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authApi, setToken, setCurrentUser } from "@/lib/auth";
import { LoginCredentials } from "@/types";
import { AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [credentials, setCredentials] = useState<LoginCredentials>({
    username: "",
    password: "",
    securityAnswer: "",
  });
  const [showSecurityQuestion, setShowSecurityQuestion] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      const result = await authApi.login(credentials);
      setToken(result.token);
      setCurrentUser(result.user);
      window.location.reload();
    } catch (err: any) {
      const errorMessage = err.message;
      
      if (errorMessage.includes("security answer") || errorMessage.includes("requiresSecurityQuestion")) {
        setShowSecurityQuestion(true);
        if (errorMessage.includes("Invalid")) {
          setError("Invalid security answer");
        }
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof LoginCredentials, value: string) => {
    setCredentials(prev => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <div className="fixed inset-0 bg-terminal-black flex items-center justify-center">
      <Card className="terminal-window p-8 w-96 rounded-lg">
        <CardContent className="p-0">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2 text-corp-orange font-mono">N|S CORPORATION</h1>
            <p className="text-terminal-muted font-mono text-sm">SECURE COMMUNICATION TERMINAL</p>
            <div className="mt-4 text-xs text-terminal-muted">
              <span className="animate-blink">●</span> SYSTEM ONLINE
            </div>
          </div>
          
          <div className="space-y-6">
            <div>
              <Label className="block text-sm font-mono text-terminal-muted mb-2">USERNAME</Label>
              <Input
                type="text"
                value={credentials.username}
                onChange={(e) => handleInputChange("username", e.target.value)}
                onKeyPress={handleKeyPress}
                className="terminal-input w-full p-3 rounded text-white font-mono focus:outline-none"
                placeholder="Enter username..."
              />
            </div>
            
            <div>
              <Label className="block text-sm font-mono text-terminal-muted mb-2">PASSWORD</Label>
              <Input
                type="password"
                value={credentials.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                onKeyPress={handleKeyPress}
                className="terminal-input w-full p-3 rounded text-white font-mono focus:outline-none"
                placeholder="Enter password..."
              />
            </div>
            
            {showSecurityQuestion && (
              <div>
                <Label className="block text-sm font-mono text-terminal-muted mb-2">SECURITY QUESTION</Label>
                <p className="text-xs text-corp-orange mb-2">Who is the first Executive?</p>
                <Input
                  type="text"
                  value={credentials.securityAnswer}
                  onChange={(e) => handleInputChange("securityAnswer", e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="terminal-input w-full p-3 rounded text-white font-mono focus:outline-none"
                  placeholder="Enter answer..."
                />
              </div>
            )}
            
            {error && (
              <Alert className="bg-terminal-red/10 border-terminal-red">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-terminal-red font-mono text-sm">
                  {error}
                </AlertDescription>
              </Alert>
            )}
            
            <Button
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-corp-orange hover:bg-corp-orange-light text-black font-bold py-3 px-6 rounded font-mono transition-colors"
            >
              {loading ? "ACCESSING..." : "ACCESS TERMINAL"}
            </Button>
          </div>
          
          <div className="mt-8 pt-4 border-t border-terminal-border text-center">
            <p className="text-xs text-terminal-muted font-mono">CLASSIFIED SYSTEM • AUTHORIZED PERSONNEL ONLY</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
