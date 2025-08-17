import { useState } from "react";
import { AuthUser, WSMessage } from "@/types";
import UserInfoTab from "./user-info-tab";
import CommunicationsTab from "./communications-tab";
import TasksTab from "./tasks-tab";
import { UserManagementTab } from "./user-management-tab";
import { ActivityLogTab } from "./activity-log-tab";
import { OmegaControlsTab } from "./omega-controls-tab";
import { Button } from "@/components/ui/button";
import { 
  User, 
  MessageSquare, 
  ClipboardList, 
  Users, 
  Activity, 
  AlertTriangle,
  X,
  LogOut
} from "lucide-react";

interface TerminalWindowProps {
  user: AuthUser;
  onLogout: () => void;
  wsConnected: boolean;
  lastWSMessage: WSMessage | null;
}

type TabType = 'userinfo' | 'communications' | 'tasks' | 'usermgmt' | 'activity' | 'omega' | null;

export default function TerminalWindow({ user, onLogout, wsConnected, lastWSMessage }: TerminalWindowProps) {
  const [activeTab, setActiveTab] = useState<TabType>('userinfo');

  const tabs = [
    { id: 'userinfo', label: 'USER INFO', icon: User },
    { id: 'communications', label: 'COMMUNICATIONS', icon: MessageSquare },
    { id: 'tasks', label: 'TASK DIRECTORY', icon: ClipboardList },
    ...(user.rank === 'OVERSEER' || user.rank === 'EXECUTIVE' ? [
      { id: 'usermgmt', label: 'USER MANAGEMENT', icon: Users },
      { id: 'activity', label: 'ACTIVITY LOG', icon: Activity },
    ] : []),
    ...(user.rank === 'OVERSEER' ? [
      { id: 'omega', label: 'OMEGA CONTROLS', icon: AlertTriangle },
    ] : []),
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'userinfo':
        return <UserInfoTab user={user} wsConnected={wsConnected} />;
      case 'communications':
        return <CommunicationsTab user={user} lastWSMessage={lastWSMessage} />;
      case 'tasks':
        return <TasksTab user={user} lastWSMessage={lastWSMessage} />;
      case 'usermgmt':
        return <UserManagementTab user={user} lastWSMessage={lastWSMessage} />;
      case 'activity':
        return <ActivityLogTab user={user} lastWSMessage={lastWSMessage} />;
      case 'omega':
        return <OmegaControlsTab user={user} />;
      default:
        return (
          <div className="p-6 flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-6xl text-terminal-border mb-4">
                <User className="w-16 h-16 mx-auto" />
              </div>
              <h3 className="text-xl font-bold font-mono text-terminal-muted mb-2">NO TAB SELECTED</h3>
              <p className="text-terminal-muted font-mono">Select a tab from the sidebar to begin</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="terminal-window h-full rounded-lg flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-terminal-border">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-terminal-red rounded-full"></div>
            <div className="w-3 h-3 bg-corp-orange rounded-full"></div>
            <div className="w-3 h-3 bg-terminal-green rounded-full"></div>
          </div>
          <h1 className="text-xl font-bold font-mono text-corp-orange">N|S SECURE TERMINAL</h1>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="text-sm font-mono">
            <span className="text-terminal-muted">USER:</span> 
            <span className="text-corp-orange font-bold ml-1">{user.username}</span>
            <span className={`ml-2 text-xs rank-${user.rank.toLowerCase()}`}>[{user.rank}]</span>
          </div>
          <div className="text-sm font-mono">
            <span className="text-terminal-muted">STATUS:</span> 
            <span className="status-online ml-1">ONLINE</span>
          </div>
          <div className="text-sm font-mono">
            <span className="text-terminal-muted">WS:</span> 
            <span className={wsConnected ? "text-terminal-green" : "text-terminal-red"} ml-1>
              {wsConnected ? "CONNECTED" : "DISCONNECTED"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="text-terminal-red hover:text-corp-orange-bright hover:bg-terminal-dark"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation */}
        <div className="w-64 bg-terminal-gray border-r border-terminal-border p-4">
          <nav className="space-y-2">
            {tabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <Button
                  key={tab.id}
                  variant="ghost"
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`w-full justify-start p-3 font-mono text-sm transition-colors ${
                    isActive
                      ? 'tab-active text-black'
                      : 'text-terminal-text hover:bg-terminal-lighter'
                  }`}
                >
                  <Icon className="mr-3 w-4 h-4" />
                  {tab.label}
                </Button>
              );
            })}
            
            <div className="pt-4 border-t border-terminal-border">
              <Button
                variant="ghost"
                onClick={() => setActiveTab(null)}
                className="w-full justify-start p-2 font-mono text-xs text-terminal-muted hover:text-corp-orange transition-colors"
              >
                <X className="mr-2 w-3 h-3" />
                CLEAR TAB
              </Button>
            </div>
          </nav>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-auto">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
