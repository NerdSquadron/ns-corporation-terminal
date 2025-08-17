import { useQuery } from "@tanstack/react-query";
import { AuthUser } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthHeaders } from "@/lib/auth";
import { Skeleton } from "@/components/ui/skeleton";

interface UserInfoTabProps {
  user: AuthUser;
  wsConnected: boolean;
}

export default function UserInfoTab({ user, wsConnected }: UserInfoTabProps) {
  const { data: users, isLoading } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await fetch('/api/users', {
        headers: getAuthHeaders(),
      });
      if (!response.ok) return [];
      return response.json();
    },
    enabled: user.rank === 'OVERSEER' || user.rank === 'EXECUTIVE',
  });

  const { data: tasks } = useQuery({
    queryKey: ['/api/tasks'],
    queryFn: async () => {
      const response = await fetch('/api/tasks', {
        headers: getAuthHeaders(),
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  const onlineUsers = users?.filter((u: any) => u.status === 'ONLINE').length || 0;
  const totalUsers = users?.length || 0;
  const pendingTasks = tasks?.filter((t: any) => t.status === 'PENDING').length || 0;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold font-mono text-corp-orange mb-2">USER INFORMATION</h2>
        <p className="text-terminal-muted font-mono text-sm">Current session details and system status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-terminal-lighter border-terminal-border">
          <CardHeader>
            <CardTitle className="text-lg font-bold font-mono text-corp-orange">PERSONAL DATA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 font-mono text-sm">
            <div className="flex justify-between">
              <span className="text-terminal-muted">Username:</span>
              <span className="text-white">{user.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Access Level:</span>
              <span className={`rank-${user.rank.toLowerCase()} font-bold`}>{user.rank}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Department:</span>
              <span className="text-white">{user.sector}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Security Clearance:</span>
              <span className="text-corp-orange">
                {user.rank === 'OVERSEER' ? 'OMEGA' : user.rank}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-terminal-lighter border-terminal-border">
          <CardHeader>
            <CardTitle className="text-lg font-bold font-mono text-corp-orange">SESSION INFO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 font-mono text-sm">
            <div className="flex justify-between">
              <span className="text-terminal-muted">Login Time:</span>
              <span className="text-white">{new Date().toLocaleTimeString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Connection:</span>
              <span className={wsConnected ? "text-terminal-green" : "text-terminal-red"}>
                {wsConnected ? "ACTIVE" : "DISCONNECTED"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Session ID:</span>
              <span className="text-white">NSC-{Math.random().toString(36).substr(2, 4).toUpperCase()}-{user.rank.substr(0, 3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-terminal-muted">Last Activity:</span>
              <span className="text-terminal-green">ACTIVE</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-8 bg-terminal-lighter border-terminal-border">
        <CardHeader>
          <CardTitle className="text-lg font-bold font-mono text-corp-orange">SYSTEM OVERVIEW</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              {isLoading ? (
                <Skeleton className="h-8 w-16 mx-auto mb-2 bg-terminal-border" />
              ) : (
                <div className="text-2xl font-bold text-corp-orange font-mono">{totalUsers}</div>
              )}
              <div className="text-xs text-terminal-muted font-mono">TOTAL USERS</div>
            </div>
            <div className="text-center">
              {isLoading ? (
                <Skeleton className="h-8 w-16 mx-auto mb-2 bg-terminal-border" />
              ) : (
                <div className="text-2xl font-bold text-terminal-green font-mono">{onlineUsers}</div>
              )}
              <div className="text-xs text-terminal-muted font-mono">ONLINE</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-corp-orange-light font-mono">9</div>
              <div className="text-xs text-terminal-muted font-mono">ACTIVE GROUPS</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-terminal-blue font-mono">{pendingTasks}</div>
              <div className="text-xs text-terminal-muted font-mono">PENDING TASKS</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
