import { eq, and, or, desc, asc, sql, inArray, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  stores,
  storeAssignments,
  taskTemplates,
  taskLists,
  tasks,
  taskSubmissions,
  photos,
  approvalComments,
  incidents,
  chatThreads,
  chatMessages,
  permits,
  notifications,
  offlineSyncQueue,
  performanceMetrics,
  aiReports,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

/**
 * User Management
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "phone", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * Store Management
 */
export async function createStore(
  managerId: number,
  data: {
    name: string;
    location?: string;
    latitude: string;
    longitude: string;
    geofenceRadius: number;
    qrCode?: string;
    qrCodeUrl?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(stores).values({
    managerId,
    name: data.name,
    location: data.location,
    latitude: data.latitude,
    longitude: data.longitude,
    geofenceRadius: data.geofenceRadius,
    qrCode: data.qrCode,
    qrCodeUrl: data.qrCodeUrl,
  });

  return result;
}

export async function getStoresByManager(managerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(stores).where(eq(stores.managerId, managerId));
}

export async function getStoreById(storeId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(stores).where(eq(stores.id, storeId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateStore(storeId: number, data: Partial<typeof stores.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(stores).set(data).where(eq(stores.id, storeId));
}

/**
 * Store Assignments
 */
export async function assignStoreToSupervisor(storeId: number, supervisorId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(storeAssignments).values({
    storeId,
    supervisorId,
  });
}

export async function getSupervisorStores(supervisorId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({ store: stores })
    .from(storeAssignments)
    .innerJoin(stores, eq(storeAssignments.storeId, stores.id))
    .where(and(eq(storeAssignments.supervisorId, supervisorId), eq(storeAssignments.isActive, true)));
}

/**
 * Task Templates
 */
export async function createTaskTemplate(
  managerId: number,
  data: typeof taskTemplates.$inferInsert
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(taskTemplates).values({
    ...data,
    managerId,
  });
}

export async function getTaskTemplatesByManager(managerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(taskTemplates).where(eq(taskTemplates.managerId, managerId));
}

/**
 * Task Lists
 */
export async function createTaskList(
  managerId: number,
  storeId: number,
  data: { name: string; description?: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(taskLists).values({
    managerId,
    storeId,
    name: data.name,
    description: data.description,
  });
}

export async function getTaskListsByStore(storeId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(taskLists).where(eq(taskLists.storeId, storeId));
}

/**
 * Tasks
 */
export async function createTask(data: typeof tasks.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(tasks).values(data);
}

export async function getTasksByList(taskListId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(tasks).where(eq(tasks.taskListId, taskListId));
}

export async function getTasksBySupervisor(supervisorId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(tasks).where(eq(tasks.supervisorId, supervisorId));
}

export async function getTaskById(taskId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateTask(taskId: number, data: Partial<typeof tasks.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(tasks).set(data).where(eq(tasks.id, taskId));
}

/**
 * Task Submissions
 */
export async function createTaskSubmission(data: typeof taskSubmissions.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(taskSubmissions).values(data);
}

export async function getSubmissionsByTask(taskId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(taskSubmissions).where(eq(taskSubmissions.taskId, taskId));
}

export async function getSubmissionById(submissionId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(taskSubmissions)
    .where(eq(taskSubmissions.id, submissionId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateSubmission(
  submissionId: number,
  data: Partial<typeof taskSubmissions.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(taskSubmissions).set(data).where(eq(taskSubmissions.id, submissionId));
}

/**
 * Photos
 */
export async function createPhoto(data: typeof photos.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(photos).values(data);
}

export async function getPhotosBySubmission(submissionId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(photos).where(eq(photos.submissionId, submissionId));
}

export async function updatePhoto(photoId: number, data: Partial<typeof photos.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(photos).set(data).where(eq(photos.id, photoId));
}

/**
 * Approval Comments
 */
export async function createApprovalComment(data: typeof approvalComments.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(approvalComments).values(data);
}

export async function getCommentsBySubmission(submissionId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(approvalComments)
    .where(eq(approvalComments.submissionId, submissionId))
    .orderBy(asc(approvalComments.createdAt));
}

/**
 * Incidents
 */
export async function createIncident(data: typeof incidents.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(incidents).values(data);
}

export async function getIncidentsByStore(storeId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(incidents)
    .where(eq(incidents.storeId, storeId))
    .orderBy(desc(incidents.createdAt));
}

export async function getIncidentById(incidentId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(incidents)
    .where(eq(incidents.id, incidentId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateIncident(incidentId: number, data: Partial<typeof incidents.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(incidents).set(data).where(eq(incidents.id, incidentId));
}

/**
 * Chat Threads & Messages
 */
export async function createChatThread(data: typeof chatThreads.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(chatThreads).values(data);
}

export async function getChatThreadByTask(taskId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(chatThreads)
    .where(eq(chatThreads.taskId, taskId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createChatMessage(data: typeof chatMessages.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(chatMessages).values(data);
}

export async function getMessagesByThread(threadId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.threadId, threadId))
    .orderBy(asc(chatMessages.createdAt));
}

/**
 * Permits
 */
export async function createPermit(data: typeof permits.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(permits).values(data);
}

export async function getPermitsByTask(taskId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(permits).where(eq(permits.taskId, taskId));
}

export async function updatePermit(permitId: number, data: Partial<typeof permits.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(permits).set(data).where(eq(permits.id, permitId));
}

/**
 * Notifications
 */
export async function createNotification(data: typeof notifications.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(notifications).values(data);
}

export async function getNotificationsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt));
}

export async function updateNotification(
  notificationId: number,
  data: Partial<typeof notifications.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(notifications).set(data).where(eq(notifications.id, notificationId));
}

/**
 * Offline Sync Queue
 */
export async function addToSyncQueue(data: typeof offlineSyncQueue.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(offlineSyncQueue).values(data);
}

export async function getPendingSyncItems(supervisorId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(offlineSyncQueue)
    .where(
      and(
        eq(offlineSyncQueue.supervisorId, supervisorId),
        eq(offlineSyncQueue.status, "pending")
      )
    );
}

export async function updateSyncQueueItem(
  itemId: number,
  data: Partial<typeof offlineSyncQueue.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(offlineSyncQueue).set(data).where(eq(offlineSyncQueue.id, itemId));
}

/**
 * Performance Metrics
 */
export async function createPerformanceMetric(data: typeof performanceMetrics.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(performanceMetrics).values(data);
}

export async function getMetricsByStore(storeId: number, days: number = 7) {
  const db = await getDb();
  if (!db) return [];

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return await db
    .select()
    .from(performanceMetrics)
    .where(
      and(
        eq(performanceMetrics.storeId, storeId),
        gte(performanceMetrics.date, startDate)
      )
    )
    .orderBy(desc(performanceMetrics.date));
}

export async function getLeaderboard(managerId: number) {
  const db = await getDb();
  if (!db) return [];

  // Get stores managed by this manager
  const managerStores = await db
    .select({ id: stores.id })
    .from(stores)
    .where(eq(stores.managerId, managerId));

  const storeIds = managerStores.map((s) => s.id);

  if (storeIds.length === 0) return [];

  // Get latest metrics for each store
  return await db
    .select()
    .from(performanceMetrics)
    .where(inArray(performanceMetrics.storeId, storeIds))
    .orderBy(desc(performanceMetrics.qualityScore), desc(performanceMetrics.completionRate));
}

/**
 * AI Reports
 */
export async function createAiReport(data: typeof aiReports.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(aiReports).values(data);
}

export async function getReportsByManager(managerId: number, reportType?: string) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(aiReports.managerId, managerId)];
  if (reportType) {
    conditions.push(eq(aiReports.reportType, reportType as any));
  }

  return await db
    .select()
    .from(aiReports)
    .where(and(...conditions))
    .orderBy(desc(aiReports.generatedAt));
}
