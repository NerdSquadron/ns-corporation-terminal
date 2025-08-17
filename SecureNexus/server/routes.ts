import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertUserSchema, insertMessageSchema, insertTaskSchema, insertActivityLogSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "ns-corp-secret-key";

interface AuthenticatedRequest extends Request {
  user?: any;
  ipAddress?: string;
}

// IP address extraction middleware
function getClientIp(req: any): string {
  return req.ip || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress ||
         req.headers['x-forwarded-for']?.split(',')[0] ||
         '127.0.0.1';
}

// Authentication middleware
async function authenticate(req: AuthenticatedRequest, res: Response, next: any) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const session = await storage.getSessionByToken(token);
    
    if (!session) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    const user = await storage.getUser(session.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    req.ipAddress = getClientIp(req);
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Log activity
async function logActivity(userId: string, action: string, details?: string, ipAddress?: string) {
  try {
    await storage.createActivityLog({
      userId,
      action,
      details,
      ipAddress,
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Map<string, WebSocket>();

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    if (token) {
      clients.set(token, ws);
    }

    ws.on('close', () => {
      if (token) {
        clients.delete(token);
      }
    });
  });

  // Broadcast to all connected clients
  function broadcast(message: any) {
    clients.forEach((client, token) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  // Auth routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password, securityAnswer } = req.body;
      const ipAddress = getClientIp(req);

      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        await logActivity(null, 'failed_login', `Failed login attempt for username: ${username}`, ipAddress);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const passwordValid = await bcrypt.compare(password, user.password);
      if (!passwordValid) {
        await logActivity(user.id, 'failed_login', 'Invalid password', ipAddress);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Check if account is frozen
      if (user.isFrozen) {
        await logActivity(user.id, 'frozen_login_attempt', 'Attempted login on frozen account', ipAddress);
        return res.status(401).json({ error: 'Account has been frozen by administrator' });
      }

      // Check for Overseer two-factor auth
      if (user.rank === 'OVERSEER') {
        if (!securityAnswer || securityAnswer.toLowerCase() !== 'declan') {
          await logActivity(user.id, 'failed_2fa', 'Invalid security answer', ipAddress);
          return res.status(401).json({ error: 'Invalid security answer', requiresSecurityQuestion: true });
        }
      }

      // Create session
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
      await storage.createSession({
        userId: user.id,
        token,
        ipAddress,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      });

      // Update user status
      await storage.updateUserStatus(user.id, 'ONLINE', ipAddress);
      await logActivity(user.id, 'login', 'User logged in', ipAddress);

      // Broadcast login activity
      broadcast({
        type: 'user_status_update',
        userId: user.id,
        status: 'ONLINE',
      });

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: user.username,
          rank: user.rank,
          ip: ipAddress,
          action: 'logged into system',
        },
      });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          rank: user.rank,
          sector: user.sector,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/auth/logout', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await storage.deleteSession(token);
      }

      await storage.updateUserStatus(req.user.id, 'OFFLINE');
      await logActivity(req.user.id, 'logout', 'User logged out', req.ipAddress);

      broadcast({
        type: 'user_status_update',
        userId: req.user.id,
        status: 'OFFLINE',
      });

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: 'logged out of system',
        },
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // User routes
  app.get('/api/users', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer and Executives to view all users
      if (req.user.rank !== 'OVERSEER' && req.user.rank !== 'EXECUTIVE') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/users', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer and Executives to create users
      if (req.user.rank !== 'OVERSEER' && req.user.rank !== 'EXECUTIVE') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const userData = insertUserSchema.parse(req.body);
      
      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      await logActivity(req.user.id, 'create_user', `Created user: ${user.username}`, req.ipAddress);

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `created new user: ${user.username}`,
        },
      });

      res.json(user);
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.put('/api/users/:id', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer and Executives to edit users
      if (req.user.rank !== 'OVERSEER' && req.user.rank !== 'EXECUTIVE') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const { id } = req.params;
      const updates = req.body;

      // Hash password if provided
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }

      const user = await storage.updateUser(id, updates);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await logActivity(req.user.id, 'update_user', `Updated user: ${user.username}`, req.ipAddress);

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `updated user: ${user.username}`,
        },
      });

      res.json(user);
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.delete('/api/users/:id', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer to delete users
      if (req.user.rank !== 'OVERSEER') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const { id } = req.params;
      const targetUser = await storage.getUser(id);
      
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      const success = await storage.deleteUser(id);
      if (!success) {
        return res.status(400).json({ error: 'Failed to delete user' });
      }

      await logActivity(req.user.id, 'delete_user', `Deleted user: ${targetUser.username}`, req.ipAddress);

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `deleted user: ${targetUser.username}`,
        },
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Communication groups
  app.get('/api/groups', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const groups = await storage.getAllGroups();
      res.json(groups);
    } catch (error) {
      console.error('Get groups error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/api/groups/:id/messages', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const messages = await storage.getGroupMessages(id);
      res.json(messages);
    } catch (error) {
      console.error('Get messages error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/groups/:id/messages', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const messageData = insertMessageSchema.parse({
        ...req.body,
        groupId: id,
        senderId: req.user.id,
      });

      const message = await storage.createMessage(messageData);
      
      await logActivity(req.user.id, 'send_message', `Sent message to group: ${id}`, req.ipAddress);

      // Broadcast message to group members
      broadcast({
        type: 'new_message',
        groupId: id,
        message: {
          ...message,
          sender: req.user,
        },
      });

      res.json(message);
    } catch (error) {
      console.error('Send message error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Tasks
  app.get('/api/tasks', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const tasks = await storage.getAllTasks();
      res.json(tasks);
    } catch (error) {
      console.error('Get tasks error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/api/tasks/my', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const tasks = await storage.getTasksByAssignee(req.user.id);
      res.json(tasks);
    } catch (error) {
      console.error('Get my tasks error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/tasks', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer, Executives, and Admins to create tasks
      if (!['OVERSEER', 'EXECUTIVE', 'ADMIN'].includes(req.user.rank)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const taskData = insertTaskSchema.parse({
        ...req.body,
        assignedById: req.user.id,
      });

      const task = await storage.createTask(taskData);
      
      await logActivity(req.user.id, 'create_task', `Created task: ${task.title}`, req.ipAddress);

      broadcast({
        type: 'new_task',
        task,
      });

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `created task: ${task.title}`,
        },
      });

      res.json(task);
    } catch (error) {
      console.error('Create task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.put('/api/tasks/:id', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const task = await storage.updateTask(id, updates);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }

      await logActivity(req.user.id, 'update_task', `Updated task: ${task.title}`, req.ipAddress);

      broadcast({
        type: 'task_updated',
        task,
      });

      res.json(task);
    } catch (error) {
      console.error('Update task error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Activity logs
  app.get('/api/activity', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      // Only allow Overseer and Executives to view activity logs
      if (req.user.rank !== 'OVERSEER' && req.user.rank !== 'EXECUTIVE') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const logs = await storage.getActivityLogs();
      res.json(logs);
    } catch (error) {
      console.error('Get activity logs error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Freeze/Unfreeze user
  app.post('/api/users/:id/freeze', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.user.rank !== 'OVERSEER') {
        return res.status(403).json({ error: 'Only Overseer can freeze accounts' });
      }

      const { id } = req.params;
      const targetUser = await storage.getUser(id);
      
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      const success = await storage.freezeUser(id);
      if (!success) {
        return res.status(400).json({ error: 'Failed to freeze user' });
      }

      // Force disconnect the user by deleting their sessions
      await storage.deleteUserSessions(id);

      await logActivity(req.user.id, 'freeze_user', `Froze account: ${targetUser.username}`, req.ipAddress);

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `froze account: ${targetUser.username}`,
        },
      });

      res.json({ success: true, message: `User ${targetUser.username} has been frozen` });
    } catch (error) {
      console.error('Freeze user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.post('/api/users/:id/unfreeze', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.user.rank !== 'OVERSEER') {
        return res.status(403).json({ error: 'Only Overseer can unfreeze accounts' });
      }

      const { id } = req.params;
      const targetUser = await storage.getUser(id);
      
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      const success = await storage.unfreezeUser(id);
      if (!success) {
        return res.status(400).json({ error: 'Failed to unfreeze user' });
      }

      await logActivity(req.user.id, 'unfreeze_user', `Unfroze account: ${targetUser.username}`, req.ipAddress);

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: `unfroze account: ${targetUser.username}`,
        },
      });

      res.json({ success: true, message: `User ${targetUser.username} has been unfrozen` });
    } catch (error) {
      console.error('Unfreeze user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Omega controls (Overseer only)
  app.post('/api/omega/:action', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      if (req.user.rank !== 'OVERSEER') {
        return res.status(403).json({ error: 'Omega controls require Overseer access' });
      }

      const { action } = req.params;
      const { targetUserId } = req.body;

      let details = '';
      switch (action) {
        case 'force-disconnect':
          if (targetUserId) {
            await storage.updateUserStatus(targetUserId, 'OFFLINE');
            const targetUser = await storage.getUser(targetUserId);
            details = `Force disconnected user: ${targetUser?.username}`;
          }
          break;
        case 'server-restart':
          details = 'Server restart initiated';
          break;
        case 'server-shutdown':
          details = 'Server shutdown initiated';
          break;
        case 'system-lockdown':
          details = 'System lockdown activated';
          break;
        case 'mass-evacuate':
          details = 'Mass evacuation initiated';
          break;
        case 'emergency-wipe':
          details = 'Emergency data wipe initiated';
          break;
        default:
          return res.status(400).json({ error: 'Invalid omega action' });
      }

      await logActivity(req.user.id, `omega_${action}`, details, req.ipAddress);

      broadcast({
        type: 'omega_action',
        action,
        details,
        executor: req.user.username,
      });

      broadcast({
        type: 'activity_log',
        activity: {
          timestamp: new Date().toISOString(),
          user: req.user.username,
          rank: req.user.rank,
          ip: req.ipAddress,
          action: details,
        },
      });

      res.json({ success: true, action, details });
    } catch (error) {
      console.error('Omega action error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return httpServer;
}
