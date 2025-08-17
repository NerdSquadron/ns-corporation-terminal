import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Shield, Activity, AlertTriangle, Lock, Unlock, Snowflake, Sun } from 'lucide-react';
import { useWebSocket } from '@/hooks/use-websocket';
import { useEffect, useState } from 'react';

interface ActivityLog {
  id: string;
  userId?: string;
  action: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
  user?: {
    id: string;
    username: string;
    rank: 'OVERSEER' | 'EXECUTIVE' | 'ADMIN' | 'WORKER';
    sector: 'ADMINISTRATIVE' | 'COMMUNITY' | 'DEFENSE' | 'COMMAND';
  } | null;
}

interface WebSocketActivity {
  timestamp: string;
  user: string;
  rank: string;
  ip: string;
  action: string;
}

export function ActivityLogTab() {
  const [realtimeActivities, setRealtimeActivities] = useState<WebSocketActivity[]>([]);

  const { data: activities, isLoading } = useQuery({
    queryKey: ['/api/activity'],
    enabled: true,
  });

  const { message } = useWebSocket();

  useEffect(() => {
    if (message?.type === 'activity_log') {
      setRealtimeActivities(prev => [message.activity, ...prev].slice(0, 50));
    }
  }, [message]);

  const getRankColor = (rank: string) => {
    switch (rank) {
      case 'OVERSEER': return 'bg-red-500 text-white';
      case 'EXECUTIVE': return 'bg-purple-500 text-white';
      case 'ADMIN': return 'bg-blue-500 text-white';
      case 'WORKER': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getActionIcon = (action: string) => {
    if (action.includes('login')) return <Lock className="h-4 w-4" />;
    if (action.includes('logout')) return <Unlock className="h-4 w-4" />;
    if (action.includes('freeze') || action.includes('frozen')) return <Snowflake className="h-4 w-4" />;
    if (action.includes('unfreeze')) return <Sun className="h-4 w-4" />;
    if (action.includes('failed') || action.includes('error')) return <AlertTriangle className="h-4 w-4" />;
    return <Activity className="h-4 w-4" />;
  };

  const getActionColor = (action: string) => {
    if (action.includes('login') && !action.includes('failed')) return 'text-green-400';
    if (action.includes('logout')) return 'text-yellow-400';
    if (action.includes('freeze') || action.includes('frozen')) return 'text-cyan-400';
    if (action.includes('unfreeze')) return 'text-green-400';
    if (action.includes('failed') || action.includes('error')) return 'text-red-400';
    if (action.includes('omega') || action.includes('emergency')) return 'text-red-500';
    return 'text-gray-300';
  };

  const getSeverityBadge = (action: string) => {
    if (action.includes('failed') || action.includes('error') || action.includes('frozen_login_attempt')) {
      return <Badge variant="destructive" className="text-xs">HIGH</Badge>;
    }
    if (action.includes('freeze') || action.includes('omega') || action.includes('emergency')) {
      return <Badge variant="secondary" className="bg-orange-600 text-white text-xs">MEDIUM</Badge>;
    }
    return <Badge variant="outline" className="text-xs">LOW</Badge>;
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-orange-400">Loading activity logs...</div>
      </div>
    );
  }

  // Combine database activities with realtime activities
  const allActivities = [
    ...realtimeActivities.map(activity => ({
      id: `realtime-${Date.now()}-${Math.random()}`,
      timestamp: activity.timestamp,
      action: activity.action,
      details: activity.action,
      ipAddress: activity.ip,
      user: {
        username: activity.user,
        rank: activity.rank,
      }
    })),
    ...(activities || [])
  ].slice(0, 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-orange-400" />
          <h2 className="text-xl font-bold text-white">Security Activity Monitor</h2>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
          Live Monitoring Active
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Total Events</p>
                <p className="text-2xl font-bold text-white">{allActivities.length}</p>
              </div>
              <Activity className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Failed Logins</p>
                <p className="text-2xl font-bold text-red-400">
                  {allActivities.filter(a => a.action.includes('failed')).length}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Frozen Accounts</p>
                <p className="text-2xl font-bold text-cyan-400">
                  {allActivities.filter(a => a.action.includes('freeze') && !a.action.includes('unfreeze')).length}
                </p>
              </div>
              <Snowflake className="h-8 w-8 text-cyan-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Active Sessions</p>
                <p className="text-2xl font-bold text-green-400">
                  {allActivities.filter(a => a.action.includes('login') && !a.action.includes('failed')).length}
                </p>
              </div>
              <Lock className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Log */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Real-time Activity Feed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <div className="space-y-2">
              {allActivities.map((activity: any, index: number) => (
                <div key={activity.id || index} className="p-3 rounded-lg bg-gray-800 border border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`${getActionColor(activity.action)}`}>
                        {getActionIcon(activity.action)}
                      </div>
                      
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          {activity.user && (
                            <>
                              <span className="font-mono text-white font-medium">
                                {activity.user.username}
                              </span>
                              <Badge className={`${getRankColor(activity.user.rank)} font-mono text-xs`}>
                                {activity.user.rank}
                              </Badge>
                            </>
                          )}
                          {getSeverityBadge(activity.action)}
                        </div>
                        
                        <div className={`text-sm ${getActionColor(activity.action)}`}>
                          {activity.details || activity.action}
                        </div>
                      </div>
                    </div>

                    <div className="text-right text-sm">
                      <div className="text-gray-400 font-mono">
                        {formatTimestamp(activity.timestamp)}
                      </div>
                      {activity.ipAddress && (
                        <div className="text-gray-500 font-mono text-xs">
                          {activity.ipAddress}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              {allActivities.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  No activity logs found
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* IP Address Summary */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Active IP Addresses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from(new Set(
              allActivities
                .filter(a => a.ipAddress && a.user)
                .map(a => `${a.ipAddress}|${a.user?.username}|${a.user?.rank}`)
            ))
            .slice(0, 12)
            .map((ipData, index) => {
              const [ip, username, rank] = ipData.split('|');
              return (
                <div key={index} className="p-3 rounded-lg bg-gray-800 border border-gray-600">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono text-white text-sm">{ip}</div>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-gray-400 text-xs">{username}</span>
                        <Badge className={`${getRankColor(rank)} text-xs`}>
                          {rank}
                        </Badge>
                      </div>
                    </div>
                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}