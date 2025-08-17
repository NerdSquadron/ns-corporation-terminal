import { useState, useEffect } from "react";
import TerminalWindow from "@/components/terminal-window";
import { useWebSocket } from "@/hooks/use-websocket";
import { getCurrentUser, authApi } from "@/lib/auth";

export default function TerminalPage() {
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const { connected, lastMessage } = useWebSocket();

  useEffect(() => {
    // Listen for authentication changes
    const user = getCurrentUser();
    setCurrentUser(user);
  }, []);

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      await authApi.logout();
      window.location.reload();
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <div className="h-screen p-4 bg-terminal-black">
      <TerminalWindow
        user={currentUser}
        onLogout={handleLogout}
        wsConnected={connected}
        lastWSMessage={lastMessage}
      />
    </div>
  );
}
