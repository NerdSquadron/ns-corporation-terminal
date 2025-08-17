import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { UserPlus, Users, Snowflake, Sun } from 'lucide-react';

interface User {
  id: string;
  username: string;
  rank: 'OVERSEER' | 'EXECUTIVE' | 'ADMIN' | 'WORKER';
  sector: 'ADMINISTRATIVE' | 'COMMUNITY' | 'DEFENSE' | 'COMMAND';
  status: 'ONLINE' | 'BUSY' | 'OFFLINE';
  ipAddress?: string;
  lastLogin?: string;
  isActive: boolean;
  isFrozen: boolean;
  createdAt: string;
}

export function UserManagementTab() {
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['/api/users'],
    enabled: true,
  });

  const freezeMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest(`/api/users/${userId}/freeze`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "User Frozen",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to freeze user",
        variant: "destructive",
      });
    },
  });

  const unfreezeMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest(`/api/users/${userId}/unfreeze`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "User Unfrozen",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to unfreeze user",
        variant: "destructive",
      });
    },
  });

  const getRankColor = (rank: string) => {
    switch (rank) {
      case 'OVERSEER': return 'bg-red-500 text-white';
      case 'EXECUTIVE': return 'bg-purple-500 text-white';
      case 'ADMIN': return 'bg-blue-500 text-white';
      case 'WORKER': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONLINE': return 'bg-green-500';
      case 'BUSY': return 'bg-yellow-500';
      case 'OFFLINE': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getSectorColor = (sector: string) => {
    switch (sector) {
      case 'ADMINISTRATIVE': return 'text-blue-400';
      case 'COMMUNITY': return 'text-green-400';
      case 'DEFENSE': return 'text-red-400';
      case 'COMMAND': return 'text-purple-400';
      default: return 'text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-orange-400">Loading users...</div>
      </div>
    );
  }

  const sortedUsers = users?.sort((a: User, b: User) => {
    const rankOrder = { 'OVERSEER': 4, 'EXECUTIVE': 3, 'ADMIN': 2, 'WORKER': 1 };
    return (rankOrder[b.rank] || 0) - (rankOrder[a.rank] || 0);
  }) || [];

  const userStats = {
    total: sortedUsers.length,
    online: sortedUsers.filter((u: User) => u.status === 'ONLINE').length,
    frozen: sortedUsers.filter((u: User) => u.isFrozen).length,
    active: sortedUsers.filter((u: User) => u.isActive && !u.isFrozen).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-orange-400" />
          <h2 className="text-xl font-bold text-white">User Management</h2>
        </div>
        <div className="text-sm text-gray-400">
          {userStats.total} Total Users
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Total Users</p>
                <p className="text-2xl font-bold text-white">{userStats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Online</p>
                <p className="text-2xl font-bold text-green-400">{userStats.online}</p>
              </div>
              <div className="h-3 w-3 rounded-full bg-green-500"></div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Frozen</p>
                <p className="text-2xl font-bold text-cyan-400">{userStats.frozen}</p>
              </div>
              <Snowflake className="h-8 w-8 text-cyan-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Active</p>
                <p className="text-2xl font-bold text-orange-400">{userStats.active}</p>
              </div>
              <UserPlus className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User List */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Personnel Directory</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <div className="space-y-3">
              {sortedUsers.map((user: User) => (
                <div
                  key={user.id}
                  className={`p-4 rounded-lg border transition-colors ${
                    user.isFrozen 
                      ? 'bg-cyan-950/30 border-cyan-500/30' 
                      : 'bg-gray-800 border-gray-600 hover:border-orange-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className={`h-3 w-3 rounded-full ${getStatusColor(user.status)}`}></div>
                        <span className="font-mono text-white font-medium">{user.username}</span>
                        {user.isFrozen && (
                          <Snowflake className="h-4 w-4 text-cyan-400" />
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        <Badge className={`${getRankColor(user.rank)} font-mono text-xs`}>
                          {user.rank}
                        </Badge>
                        <Badge variant="outline" className={`${getSectorColor(user.sector)} border-current font-mono text-xs`}>
                          {user.sector}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right text-sm">
                        {user.ipAddress && (
                          <div className="text-gray-400 font-mono">{user.ipAddress}</div>
                        )}
                        {user.lastLogin && (
                          <div className="text-gray-500 text-xs">
                            Last: {new Date(user.lastLogin).toLocaleString()}
                          </div>
                        )}
                      </div>

                      {user.rank !== 'OVERSEER' && (
                        <div className="flex gap-2">
                          {user.isFrozen ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-green-500 text-green-400 hover:bg-green-500/20"
                                  onClick={() => setSelectedUser(user)}
                                >
                                  <Sun className="h-4 w-4 mr-1" />
                                  Unfreeze
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-gray-900 border-gray-700">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-white">
                                    Unfreeze User Account
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="text-gray-300">
                                    Are you sure you want to unfreeze the account for <span className="font-mono text-green-400">{user.username}</span>? 
                                    They will be able to log in again immediately.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => unfreezeMutation.mutate(user.id)}
                                    disabled={unfreezeMutation.isPending}
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                  >
                                    {unfreezeMutation.isPending ? 'Unfreezing...' : 'Unfreeze Account'}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="border-cyan-500 text-cyan-400 hover:bg-cyan-500/20"
                                  onClick={() => setSelectedUser(user)}
                                >
                                  <Snowflake className="h-4 w-4 mr-1" />
                                  Freeze
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-gray-900 border-gray-700">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-white">
                                    Freeze User Account
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="text-gray-300">
                                    Are you sure you want to freeze the account for <span className="font-mono text-red-400">{user.username}</span>? 
                                    They will be immediately disconnected and unable to log in until unfrozen.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => freezeMutation.mutate(user.id)}
                                    disabled={freezeMutation.isPending}
                                    className="bg-cyan-600 hover:bg-cyan-700 text-white"
                                  >
                                    {freezeMutation.isPending ? 'Freezing...' : 'Freeze Account'}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}