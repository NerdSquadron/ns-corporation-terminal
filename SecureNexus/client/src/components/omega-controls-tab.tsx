import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { AlertTriangle, Shield, Zap, RadioIcon, Users, Database, Power } from 'lucide-react';

export function OmegaControlsTab() {
  const { toast } = useToast();
  const [selectedAction, setSelectedAction] = useState<string>('');

  const omegaMutation = useMutation({
    mutationFn: async (action: string) => {
      return apiRequest(`/api/omega/${action}`, {
        method: 'POST',
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Omega Action Executed",
        description: data.message,
      });
      setSelectedAction('');
    },
    onError: (error: any) => {
      toast({
        title: "Omega Action Failed",
        description: error.message || "Failed to execute omega action",
        variant: "destructive",
      });
    },
  });

  const omegaActions = [
    {
      id: 'emergency_lockdown',
      title: 'Emergency Lockdown',
      description: 'Immediately disconnect all users and freeze all non-essential accounts',
      icon: <Shield className="h-6 w-6" />,
      color: 'red',
      severity: 'CRITICAL',
      warning: 'This will immediately disconnect ALL users except Executive Overseers and freeze all Worker and Admin accounts. Use only in case of security breach or emergency.'
    },
    {
      id: 'mass_logout',
      title: 'Mass User Logout',
      description: 'Force logout all connected users across all sectors',
      icon: <Users className="h-6 w-6" />,
      color: 'orange',
      severity: 'HIGH',
      warning: 'This will disconnect all active users immediately. They will need to re-authenticate to access the system.'
    },
    {
      id: 'communication_blackout',
      title: 'Communication Blackout',
      description: 'Disable all messaging channels and task assignments',
      icon: <RadioIcon className="h-6 w-6" />,
      color: 'yellow',
      severity: 'MEDIUM',
      warning: 'This will temporarily disable all communication channels and prevent new task assignments. Only emergency communications will be available.'
    },
    {
      id: 'database_backup',
      title: 'Emergency Database Backup',
      description: 'Create immediate backup of all critical system data',
      icon: <Database className="h-6 w-6" />,
      color: 'blue',
      severity: 'LOW',
      warning: 'This will create a complete backup of the current database state. This action is safe but may cause brief system slowdown.'
    },
    {
      id: 'system_restart',
      title: 'System Restart',
      description: 'Restart all system services and clear temporary data',
      icon: <Power className="h-6 w-6" />,
      color: 'purple',
      severity: 'MEDIUM',
      warning: 'This will restart system services and disconnect all users. The system will be unavailable for approximately 2-3 minutes.'
    },
    {
      id: 'omega_protocol',
      title: 'OMEGA PROTOCOL',
      description: 'Maximum security protocol - complete system lockdown',
      icon: <Zap className="h-6 w-6" />,
      color: 'red',
      severity: 'MAXIMUM',
      warning: 'DANGER: This activates the highest security protocol. All systems will be locked down, all users disconnected, and only Executive Overseers will retain access. Use only in extreme emergencies.'
    }
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
      case 'MAXIMUM':
        return 'bg-red-600 text-white';
      case 'HIGH':
        return 'bg-orange-600 text-white';
      case 'MEDIUM':
        return 'bg-yellow-600 text-black';
      case 'LOW':
        return 'bg-blue-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  const getActionColor = (color: string) => {
    switch (color) {
      case 'red': return 'border-red-500 hover:bg-red-900/20';
      case 'orange': return 'border-orange-500 hover:bg-orange-900/20';
      case 'yellow': return 'border-yellow-500 hover:bg-yellow-900/20';
      case 'blue': return 'border-blue-500 hover:bg-blue-900/20';
      case 'purple': return 'border-purple-500 hover:bg-purple-900/20';
      default: return 'border-gray-500 hover:bg-gray-900/20';
    }
  };

  const getButtonColor = (color: string) => {
    switch (color) {
      case 'red': return 'bg-red-600 hover:bg-red-700';
      case 'orange': return 'bg-orange-600 hover:bg-orange-700';
      case 'yellow': return 'bg-yellow-600 hover:bg-yellow-700 text-black';
      case 'blue': return 'bg-blue-600 hover:bg-blue-700';
      case 'purple': return 'bg-purple-600 hover:bg-purple-700';
      default: return 'bg-gray-600 hover:bg-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-red-400" />
          <h2 className="text-xl font-bold text-white">OMEGA CONTROLS</h2>
        </div>
        <Badge className="bg-red-600 text-white font-mono">
          EXECUTIVE OVERSEER ONLY
        </Badge>
      </div>

      {/* Warning Banner */}
      <Card className="bg-red-950/30 border-red-500/50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-400" />
            <div>
              <h3 className="text-red-400 font-bold">SECURITY WARNING</h3>
              <p className="text-red-300 text-sm">
                These controls provide emergency system management capabilities. Use with extreme caution.
                All actions are logged and monitored. Unauthorized access is prohibited.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Omega Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {omegaActions.map((action) => (
          <Card key={action.id} className={`bg-gray-900 border-gray-700 ${getActionColor(action.color)} transition-colors`}>
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`text-${action.color}-400`}>
                    {action.icon}
                  </div>
                  <span>{action.title}</span>
                </div>
                <Badge className={`${getSeverityColor(action.severity)} text-xs`}>
                  {action.severity}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-300 text-sm mb-4">
                {action.description}
              </p>
              
              <Separator className="my-4" />
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full ${getActionColor(action.color)} text-${action.color}-400`}
                    onClick={() => setSelectedAction(action.id)}
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Execute {action.title}
                  </Button>
                </AlertDialogTrigger>
                
                <AlertDialogContent className="bg-gray-900 border-gray-700 max-w-2xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-white flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                      Confirm Omega Action: {action.title}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-gray-300">
                      <div className="space-y-3">
                        <div className="p-3 bg-red-950/30 border border-red-500/30 rounded">
                          <p className="text-red-300 text-sm font-medium">
                            ⚠️ WARNING: {action.warning}
                          </p>
                        </div>
                        
                        <div>
                          <p className="font-medium text-white mb-2">Action Details:</p>
                          <p className="text-sm">{action.description}</p>
                        </div>
                        
                        <div>
                          <p className="font-medium text-white mb-2">Security Level:</p>
                          <Badge className={`${getSeverityColor(action.severity)}`}>
                            {action.severity}
                          </Badge>
                        </div>
                        
                        <div className="mt-4 p-3 bg-yellow-950/20 border border-yellow-500/30 rounded">
                          <p className="text-yellow-300 text-sm">
                            🔒 This action will be logged with your credentials, IP address, and timestamp.
                            All omega actions are subject to security review.
                          </p>
                        </div>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  
                  <AlertDialogFooter>
                    <AlertDialogCancel className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
                      Cancel Action
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => omegaMutation.mutate(action.id)}
                      disabled={omegaMutation.isPending}
                      className={`${getButtonColor(action.color)} text-white`}
                    >
                      {omegaMutation.isPending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                          Executing...
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4 mr-2" />
                          Execute {action.title}
                        </>
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* System Status */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="h-5 w-5" />
            System Security Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="h-3 w-3 rounded-full bg-green-500 mx-auto mb-2"></div>
              <p className="text-xs text-gray-400">SECURITY</p>
              <p className="text-sm text-green-400 font-mono">NOMINAL</p>
            </div>
            <div className="text-center">
              <div className="h-3 w-3 rounded-full bg-green-500 mx-auto mb-2"></div>
              <p className="text-xs text-gray-400">COMMUNICATIONS</p>
              <p className="text-sm text-green-400 font-mono">ACTIVE</p>
            </div>
            <div className="text-center">
              <div className="h-3 w-3 rounded-full bg-green-500 mx-auto mb-2"></div>
              <p className="text-xs text-gray-400">DATABASE</p>
              <p className="text-sm text-green-400 font-mono">OPERATIONAL</p>
            </div>
            <div className="text-center">
              <div className="h-3 w-3 rounded-full bg-green-500 mx-auto mb-2"></div>
              <p className="text-xs text-gray-400">MONITORING</p>
              <p className="text-sm text-green-400 font-mono">ACTIVE</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}