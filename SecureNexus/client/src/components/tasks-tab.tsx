import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AuthUser, WSMessage } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAuthHeaders } from "@/lib/auth";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TasksTabProps {
  user: AuthUser;
  lastWSMessage: WSMessage | null;
}

type TaskView = 'corporate' | 'sector' | 'personal';

export default function TasksTab({ user, lastWSMessage }: TasksTabProps) {
  const [activeView, setActiveView] = useState<TaskView>('corporate');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['/api/tasks'],
    queryFn: async () => {
      const response = await fetch('/api/tasks', {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error('Failed to fetch tasks');
      return response.json();
    },
  });

  const { data: myTasks } = useQuery({
    queryKey: ['/api/tasks/my'],
    queryFn: async () => {
      const response = await fetch('/api/tasks/my', {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error('Failed to fetch my tasks');
      return response.json();
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(taskData),
      });
      
      if (!response.ok) throw new Error('Failed to create task');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks'] });
      toast({
        title: "Task created",
        description: "New task has been assigned successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to create task",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-terminal-red text-white';
      case 'STANDARD': return 'bg-terminal-blue text-white';
      case 'LOW': return 'bg-terminal-muted text-black';
      default: return 'bg-terminal-border text-white';
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress >= 80) return 'text-terminal-green';
    if (progress >= 50) return 'text-corp-orange';
    return 'text-terminal-red';
  };

  const corporateTasks = tasks?.filter((task: any) => task.type === 'CORPORATE') || [];
  const sectorTasks = tasks?.filter((task: any) => task.type === 'SECTOR') || [];

  const renderCorporateTasks = () => (
    <div className="space-y-4">
      {corporateTasks.map((task: any) => (
        <Card key={task.id} className="bg-terminal-lighter border-terminal-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-lg font-bold font-mono text-corp-orange">{task.title}</h4>
              <Badge className={`text-xs font-mono ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </Badge>
            </div>
            <p className="text-sm text-terminal-text mb-3">{task.description}</p>
            <div className="flex items-center justify-between text-xs text-terminal-muted font-mono">
              <span>Assigned by: {task.assignedBy?.username}</span>
              <span>Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No deadline'}</span>
              <span className={getProgressColor(task.progress)}>Progress: {task.progress}%</span>
            </div>
          </CardContent>
        </Card>
      ))}
      
      {user.rank === 'OVERSEER' || user.rank === 'EXECUTIVE' ? (
        <Button
          onClick={() => {
            // TODO: Open task creation modal
            toast({
              title: "Feature coming soon",
              description: "Task creation modal will be implemented.",
            });
          }}
          className="bg-corp-orange hover:bg-corp-orange-light text-black font-bold py-3 px-6 rounded font-mono transition-colors"
        >
          <Plus className="mr-2 w-4 h-4" />
          CREATE CORPORATION TASK
        </Button>
      ) : null}
    </div>
  );

  const renderSectorTasks = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {['DEFENSE', 'COMMUNITY', 'ADMINISTRATIVE'].map(sector => {
        const sectorColor = sector === 'DEFENSE' ? 'text-terminal-red' : 
                           sector === 'COMMUNITY' ? 'text-terminal-blue' : 'text-corp-orange';
        const sectorTaskList = sectorTasks.filter((task: any) => 
          task.group?.sector === sector || 
          (task.assignedTo?.sector === sector && !task.group)
        );

        return (
          <Card key={sector} className="bg-terminal-lighter border-terminal-border">
            <CardHeader>
              <CardTitle className={`text-lg font-bold font-mono ${sectorColor}`}>
                {sector} SECTOR
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {sectorTaskList.length === 0 ? (
                <div className="text-terminal-muted">No active tasks</div>
              ) : (
                sectorTaskList.map((task: any) => (
                  <div key={task.id} className="p-2 bg-terminal-dark rounded">
                    <div className="text-corp-orange font-mono">{task.title}</div>
                    <div className="text-xs text-terminal-muted">
                      {task.group?.name || `Personal - ${task.assignedTo?.username}`}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const renderPersonalOversight = () => (
    <Card className="bg-terminal-lighter border-terminal-border">
      <CardHeader>
        <CardTitle className="text-lg font-bold font-mono text-corp-orange">PERSONAL TASK OVERSIGHT</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-terminal-muted mb-4">Monitor and assign personal tasks to individual personnel</p>
        
        <div className="space-y-4">
          {myTasks?.slice(0, 5).map((task: any) => (
            <Card key={task.id} className="p-4 bg-terminal-dark border-terminal-border">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-corp-orange">{task.assignedTo?.username || 'Unassigned'}</span>
                <Badge className="text-xs text-terminal-green border-terminal-green" variant="outline">
                  {task.status}
                </Badge>
              </div>
              <div className="text-sm text-terminal-text">
                Current Task: {task.title} ({task.progress}%)
              </div>
              <Button
                size="sm"
                className="mt-2 text-xs bg-corp-orange text-black px-3 py-1 rounded font-mono hover:bg-corp-orange-light transition-colors"
                onClick={() => {
                  toast({
                    title: "Feature coming soon",
                    description: "Personal task assignment will be implemented.",
                  });
                }}
              >
                ASSIGN NEW TASK
              </Button>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold font-mono text-corp-orange mb-2">TASK DIRECTORY</h2>
        <p className="text-terminal-muted font-mono text-sm">Corporation and sector task management</p>
      </div>

      <div className="flex space-x-4 mb-6">
        <Button
          onClick={() => setActiveView('corporate')}
          className={`px-4 py-2 font-mono text-sm rounded transition-colors ${
            activeView === 'corporate'
              ? 'bg-corp-orange text-black'
              : 'bg-terminal-lighter text-terminal-text hover:bg-terminal-border'
          }`}
        >
          CORPORATION TASKS
        </Button>
        <Button
          onClick={() => setActiveView('sector')}
          className={`px-4 py-2 font-mono text-sm rounded transition-colors ${
            activeView === 'sector'
              ? 'bg-corp-orange text-black'
              : 'bg-terminal-lighter text-terminal-text hover:bg-terminal-border'
          }`}
        >
          SECTOR TASKS
        </Button>
        {(user.rank === 'OVERSEER' || user.rank === 'EXECUTIVE' || user.rank === 'ADMIN') && (
          <Button
            onClick={() => setActiveView('personal')}
            className={`px-4 py-2 font-mono text-sm rounded transition-colors ${
              activeView === 'personal'
                ? 'bg-corp-orange text-black'
                : 'bg-terminal-lighter text-terminal-text hover:bg-terminal-border'
            }`}
          >
            PERSONAL OVERSIGHT
          </Button>
        )}
      </div>

      {activeView === 'corporate' && renderCorporateTasks()}
      {activeView === 'sector' && renderSectorTasks()}
      {activeView === 'personal' && renderPersonalOversight()}
    </div>
  );
}
