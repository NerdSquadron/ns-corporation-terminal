import { 
  users, 
  communicationGroups, 
  groupMembers, 
  messages, 
  tasks, 
  activityLogs, 
  sessions,
  type User, 
  type InsertUser,
  type CommunicationGroup,
  type InsertCommunicationGroup,
  type GroupMember,
  type Message,
  type InsertMessage,
  type Task,
  type InsertTask,
  type ActivityLog,
  type InsertActivityLog,
  type Session,
  type InsertSession
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;
  updateUserStatus(id: string, status: "ONLINE" | "BUSY" | "OFFLINE", ipAddress?: string): Promise<void>;
  freezeUser(id: string): Promise<boolean>;
  unfreezeUser(id: string): Promise<boolean>;

  // Communication groups
  getAllGroups(): Promise<CommunicationGroup[]>;
  getGroupById(id: string): Promise<CommunicationGroup | undefined>;
  createGroup(group: InsertCommunicationGroup): Promise<CommunicationGroup>;
  getGroupMembers(groupId: string): Promise<(GroupMember & { user: User })[]>;
  addUserToGroup(groupId: string, userId: string): Promise<void>;
  removeUserFromGroup(groupId: string, userId: string): Promise<void>;

  // Messages
  getGroupMessages(groupId: string, limit?: number): Promise<(Message & { sender: User })[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Tasks
  getAllTasks(): Promise<(Task & { assignedBy: User; assignedTo?: User | null; group?: CommunicationGroup | null })[]>;
  getTasksByAssignee(userId: string): Promise<(Task & { assignedBy: User; group?: CommunicationGroup | null })[]>;
  getTasksByGroup(groupId: string): Promise<(Task & { assignedBy: User; assignedTo?: User | null })[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined>;
  deleteTask(id: string): Promise<boolean>;

  // Activity logs
  getActivityLogs(limit?: number): Promise<(ActivityLog & { user?: User | null })[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;

  // Sessions
  createSession(session: InsertSession): Promise<Session>;
  getSessionByToken(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.update(users).set({ isActive: false }).where(eq(users.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true));
  }

  async updateUserStatus(id: string, status: "ONLINE" | "BUSY" | "OFFLINE", ipAddress?: string): Promise<void> {
    const updates: Partial<User> = { status };
    if (ipAddress) updates.ipAddress = ipAddress;
    if (status === "ONLINE") updates.lastLogin = new Date();
    
    await db.update(users).set(updates).where(eq(users.id, id));
  }

  async getAllGroups(): Promise<CommunicationGroup[]> {
    return await db.select().from(communicationGroups).where(eq(communicationGroups.isActive, true));
  }

  async getGroupById(id: string): Promise<CommunicationGroup | undefined> {
    const [group] = await db.select().from(communicationGroups).where(eq(communicationGroups.id, id));
    return group || undefined;
  }

  async createGroup(group: InsertCommunicationGroup): Promise<CommunicationGroup> {
    const [newGroup] = await db.insert(communicationGroups).values(group).returning();
    return newGroup;
  }

  async getGroupMembers(groupId: string): Promise<(GroupMember & { user: User })[]> {
    const result = await db
      .select()
      .from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .where(eq(groupMembers.groupId, groupId));
    
    return result.map(row => ({
      ...row.group_members,
      user: row.users,
    }));
  }

  async addUserToGroup(groupId: string, userId: string): Promise<void> {
    await db.insert(groupMembers).values({ groupId, userId });
  }

  async removeUserFromGroup(groupId: string, userId: string): Promise<void> {
    await db.delete(groupMembers).where(
      and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, userId)
      )
    );
  }

  async getGroupMessages(groupId: string, limit = 50): Promise<(Message & { sender: User })[]> {
    const result = await db
      .select()
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.groupId, groupId))
      .orderBy(desc(messages.sentAt))
      .limit(limit);
    
    return result.map(row => ({
      ...row.messages,
      sender: row.users,
    }));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async getAllTasks(): Promise<(Task & { assignedBy: User; assignedTo?: User | null; group?: CommunicationGroup | null })[]> {
    const result = await db
      .select({
        task: tasks,
        assignedBy: users,
        assignedTo: users,
        group: communicationGroups,
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assignedById, users.id))
      .leftJoin(users, eq(tasks.assignedToId, users.id))
      .leftJoin(communicationGroups, eq(tasks.groupId, communicationGroups.id))
      .orderBy(desc(tasks.createdAt));

    return result.map(row => ({
      ...row.task,
      assignedBy: row.assignedBy!,
      assignedTo: row.assignedTo,
      group: row.group,
    }));
  }

  async getTasksByAssignee(userId: string): Promise<(Task & { assignedBy: User; group?: CommunicationGroup | null })[]> {
    const result = await db
      .select({
        task: tasks,
        assignedBy: users,
        group: communicationGroups,
      })
      .from(tasks)
      .innerJoin(users, eq(tasks.assignedById, users.id))
      .leftJoin(communicationGroups, eq(tasks.groupId, communicationGroups.id))
      .where(eq(tasks.assignedToId, userId))
      .orderBy(desc(tasks.createdAt));

    return result.map(row => ({
      ...row.task,
      assignedBy: row.assignedBy,
      group: row.group,
    }));
  }

  async getTasksByGroup(groupId: string): Promise<(Task & { assignedBy: User; assignedTo?: User | null })[]> {
    const result = await db
      .select({
        task: tasks,
        assignedBy: users,
        assignedTo: users,
      })
      .from(tasks)
      .innerJoin(users, eq(tasks.assignedById, users.id))
      .leftJoin(users, eq(tasks.assignedToId, users.id))
      .where(eq(tasks.groupId, groupId))
      .orderBy(desc(tasks.createdAt));

    return result.map(row => ({
      ...row.task,
      assignedBy: row.assignedBy,
      assignedTo: row.assignedTo,
    }));
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
    const [task] = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    return task || undefined;
  }

  async deleteTask(id: string): Promise<boolean> {
    const result = await db.delete(tasks).where(eq(tasks.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getActivityLogs(limit = 100): Promise<(ActivityLog & { user?: User | null })[]> {
    const result = await db
      .select({
        log: activityLogs,
        user: users,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.userId, users.id))
      .orderBy(desc(activityLogs.timestamp))
      .limit(limit);

    return result.map(row => ({
      ...row.log,
      user: row.user,
    }));
  }

  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [newLog] = await db.insert(activityLogs).values(log).returning();
    return newLog;
  }

  async createSession(session: InsertSession): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSessionByToken(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.token, token), sql`${sessions.expiresAt} > now()`));
    return session || undefined;
  }

  async deleteSession(token: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async freezeUser(id: string): Promise<boolean> {
    const result = await db.update(users).set({ isFrozen: true, status: "OFFLINE" }).where(eq(users.id, id));
    return (result.rowCount || 0) > 0;
  }

  async unfreezeUser(id: string): Promise<boolean> {
    const result = await db.update(users).set({ isFrozen: false }).where(eq(users.id, id));
    return (result.rowCount || 0) > 0;
  }
}

export const storage = new DatabaseStorage();
