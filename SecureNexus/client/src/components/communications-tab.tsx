import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AuthUser, WSMessage } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getAuthHeaders } from "@/lib/auth";
import { X, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CommunicationsTabProps {
  user: AuthUser;
  lastWSMessage: WSMessage | null;
}

const COMMUNICATION_GROUPS = {
  DEFENSE: [
    { id: 'internal-defense', name: 'Internal Defense', admin: 'DefenseCmd_01' },
    { id: 'external-defense', name: 'External Defense', admin: 'DefenseCmd_02' },
    { id: 'strategic-command', name: 'Strategic Command', admin: 'StratCmd_01' },
  ],
  COMMUNITY: [
    { id: 'human-resources', name: 'Human Resources', admin: 'HR_Manager_01' },
    { id: 'media-directory', name: 'Media Directory', admin: 'MediaDir_01' },
    { id: 'community-advisory', name: 'Community Advisory', admin: 'CommAdv_01' },
  ],
  ADMINISTRATIVE: [
    { id: 'community-moderation', name: 'Community Moderation', admin: 'ModAdmin_01' },
    { id: 'internal-affairs', name: 'Internal Affairs', admin: 'IntAff_01' },
    { id: 'external-affairs', name: 'External Affairs', admin: 'ExtAff_01' },
  ],
};

export default function CommunicationsTab({ user, lastWSMessage }: CommunicationsTabProps) {
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: groups } = useQuery({
    queryKey: ['/api/groups'],
    queryFn: async () => {
      const response = await fetch('/api/groups', {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error('Failed to fetch groups');
      return response.json();
    },
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['/api/groups', selectedGroup, 'messages'],
    queryFn: async () => {
      if (!selectedGroup) return [];
      const response = await fetch(`/api/groups/${selectedGroup}/messages`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
    enabled: !!selectedGroup,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!selectedGroup) throw new Error('No group selected');
      
      const response = await fetch(`/api/groups/${selectedGroup}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ content }),
      });
      
      if (!response.ok) throw new Error('Failed to send message');
      return response.json();
    },
    onSuccess: () => {
      setMessageText("");
      queryClient.invalidateQueries({ queryKey: ['/api/groups', selectedGroup, 'messages'] });
      toast({
        title: "Message sent",
        description: "Your message has been delivered to the group.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (messageText.trim() && selectedGroup) {
      sendMessageMutation.mutate(messageText.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getGroupColor = (sector: string) => {
    switch (sector) {
      case 'DEFENSE': return 'border-terminal-red hover:border-terminal-red';
      case 'COMMUNITY': return 'border-terminal-blue hover:border-terminal-blue';
      case 'ADMINISTRATIVE': return 'border-corp-orange hover:border-corp-orange';
      default: return 'border-terminal-border';
    }
  };

  const getSectorColor = (sector: string) => {
    switch (sector) {
      case 'DEFENSE': return 'text-terminal-red';
      case 'COMMUNITY': return 'text-terminal-blue';
      case 'ADMINISTRATIVE': return 'text-corp-orange';
      default: return 'text-terminal-text';
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold font-mono text-corp-orange mb-2">SECURE COMMUNICATIONS</h2>
        <p className="text-terminal-muted font-mono text-sm">Sector-based communication channels</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {Object.entries(COMMUNICATION_GROUPS).map(([sector, sectorGroups]) => (
          <Card key={sector} className="bg-terminal-lighter border-terminal-border">
            <CardHeader>
              <CardTitle className={`text-lg font-bold font-mono ${getSectorColor(sector)}`}>
                {sector} SECTOR
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sectorGroups.map((group) => (
                <div
                  key={group.id}
                  className={`p-3 bg-terminal-dark rounded border cursor-pointer transition-colors ${getGroupColor(sector)}`}
                  onClick={() => setSelectedGroup(group.id)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-white">{group.name}</span>
                    <Badge variant="outline" className="text-xs text-terminal-green border-terminal-green">
                      {Math.floor(Math.random() * 20) + 5} ONLINE
                    </Badge>
                  </div>
                  <div className="text-xs text-terminal-muted mt-1">Admin: {group.admin}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chat Interface */}
      {selectedGroup && (
        <Card className="mt-6 bg-terminal-lighter border-terminal-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold font-mono text-corp-orange">
              {COMMUNICATION_GROUPS.DEFENSE.find(g => g.id === selectedGroup)?.name ||
               COMMUNICATION_GROUPS.COMMUNITY.find(g => g.id === selectedGroup)?.name ||
               COMMUNICATION_GROUPS.ADMINISTRATIVE.find(g => g.id === selectedGroup)?.name ||
               'SELECTED CHANNEL'}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedGroup(null)}
              className="text-terminal-red hover:text-corp-orange-bright hover:bg-terminal-dark"
            >
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-terminal-dark rounded border border-terminal-border p-4 overflow-y-auto mb-4 font-mono text-sm">
              {messagesLoading ? (
                <div className="text-terminal-muted">Loading messages...</div>
              ) : messages?.length === 0 ? (
                <div className="text-terminal-muted">No messages yet. Start the conversation!</div>
              ) : (
                <div className="space-y-2">
                  {messages?.map((message: any) => (
                    <div key={message.id} className="flex items-start space-x-2">
                      <span className="text-terminal-blue text-xs">
                        [{new Date(message.sentAt).toLocaleTimeString()}]
                      </span>
                      <span className={`rank-${message.sender?.rank?.toLowerCase() || 'worker'}`}>
                        {message.sender?.username}:
                      </span>
                      <span className="text-white">{message.content}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex space-x-2">
              <Input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 terminal-input p-3 rounded text-white font-mono focus:outline-none"
                placeholder="Type message..."
                disabled={sendMessageMutation.isPending}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!messageText.trim() || sendMessageMutation.isPending}
                className="bg-corp-orange hover:bg-corp-orange-light text-black font-bold py-3 px-6 rounded font-mono transition-colors"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
