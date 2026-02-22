import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
  datetime,
  bigint,
} from "drizzle-orm/mysql-core";

/**
 * Core user table with role-based access control
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  phone: varchar("phone", { length: 20 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["manager", "supervisor", "admin"]).default("supervisor").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Stores table with geofence configuration
 */
export const stores = mysqlTable("stores", {
  id: int("id").autoincrement().primaryKey(),
  managerId: int("managerId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  location: varchar("location", { length: 255 }),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  geofenceRadius: int("geofenceRadius").notNull(), // in meters
  qrCode: text("qrCode"), // QR code data/image
  qrCodeUrl: text("qrCodeUrl"), // S3 URL to QR code
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Store = typeof stores.$inferSelect;
export type InsertStore = typeof stores.$inferInsert;

/**
 * Store assignments for supervisors
 */
export const storeAssignments = mysqlTable("storeAssignments", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  supervisorId: int("supervisorId").notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  isActive: boolean("isActive").default(true).notNull(),
});

export type StoreAssignment = typeof storeAssignments.$inferSelect;
export type InsertStoreAssignment = typeof storeAssignments.$inferInsert;

/**
 * Task templates for recurring tasks
 */
export const taskTemplates = mysqlTable("taskTemplates", {
  id: int("id").autoincrement().primaryKey(),
  managerId: int("managerId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  storeId: int("storeId"), // null means applies to all stores
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  weightedScore: int("weightedScore").default(1).notNull(), // scoring value for leaderboard
  requiresBeforeAfterPhotos: boolean("requiresBeforeAfterPhotos").default(false).notNull(),
  timeLimit: int("timeLimit").notNull(), // in minutes
  isRecurring: boolean("isRecurring").default(false).notNull(),
  recurringSchedule: varchar("recurringSchedule", { length: 50 }), // e.g., "daily", "weekly", "monday,wednesday"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TaskTemplate = typeof taskTemplates.$inferSelect;
export type InsertTaskTemplate = typeof taskTemplates.$inferInsert;

/**
 * Task lists (collections of tasks assigned to supervisors)
 */
export const taskLists = mysqlTable("taskLists", {
  id: int("id").autoincrement().primaryKey(),
  managerId: int("managerId").notNull(),
  storeId: int("storeId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TaskList = typeof taskLists.$inferSelect;
export type InsertTaskList = typeof taskLists.$inferInsert;

/**
 * Individual tasks within task lists
 */
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  taskListId: int("taskListId").notNull(),
  storeId: int("storeId").notNull(),
  supervisorId: int("supervisorId"), // null if not yet assigned
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  weightedScore: int("weightedScore").default(1).notNull(),
  requiresBeforeAfterPhotos: boolean("requiresBeforeAfterPhotos").default(false).notNull(),
  timeLimit: int("timeLimit").notNull(), // in minutes
  dueAt: datetime("dueAt").notNull(),
  status: mysqlEnum("status", ["pending", "in_progress", "submitted", "verified", "rejected"]).default("pending").notNull(),
  completedAt: datetime("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

/**
 * Task submissions with photo evidence and remarks
 */
export const taskSubmissions = mysqlTable("taskSubmissions", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  supervisorId: int("supervisorId").notNull(),
  remarks: text("remarks"),
  status: mysqlEnum("status", ["pending", "in_progress", "submitted", "verified", "rejected"]).default("pending").notNull(),
  submittedAt: datetime("submittedAt"),
  verifiedAt: datetime("verifiedAt"),
  rejectedAt: datetime("rejectedAt"),
  supervisorLatitude: decimal("supervisorLatitude", { precision: 10, scale: 8 }),
  supervisorLongitude: decimal("supervisorLongitude", { precision: 11, scale: 8 }),
  supervisorLocationTimestamp: datetime("supervisorLocationTimestamp"),
  qrCodeScanned: boolean("qrCodeScanned").default(false).notNull(),
  qrCodeScannedAt: datetime("qrCodeScannedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TaskSubmission = typeof taskSubmissions.$inferSelect;
export type InsertTaskSubmission = typeof taskSubmissions.$inferInsert;

/**
 * Photo evidence for task submissions
 */
export const photos = mysqlTable("photos", {
  id: int("id").autoincrement().primaryKey(),
  submissionId: int("submissionId").notNull(),
  photoType: mysqlEnum("photoType", ["before", "after", "evidence"]).default("evidence").notNull(),
  fileKey: varchar("fileKey", { length: 255 }).notNull(), // S3 file key
  fileUrl: text("fileUrl").notNull(), // S3 URL
  fileMimeType: varchar("fileMimeType", { length: 50 }).default("image/jpeg").notNull(),
  fileSize: int("fileSize"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  photoTimestamp: datetime("photoTimestamp"),
  aiValidationStatus: mysqlEnum("aiValidationStatus", ["pending", "valid", "blurry", "irrelevant", "error"]).default("pending").notNull(),
  aiValidationMessage: text("aiValidationMessage"),
  aiValidatedAt: datetime("aiValidatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Photo = typeof photos.$inferSelect;
export type InsertPhoto = typeof photos.$inferInsert;

/**
 * Approval workflow comments and history
 */
export const approvalComments = mysqlTable("approvalComments", {
  id: int("id").autoincrement().primaryKey(),
  submissionId: int("submissionId").notNull(),
  userId: int("userId").notNull(),
  comment: text("comment").notNull(),
  status: mysqlEnum("status", ["pending", "in_progress", "submitted", "verified", "rejected"]).notNull(),
  rejectionReason: text("rejectionReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ApprovalComment = typeof approvalComments.$inferSelect;
export type InsertApprovalComment = typeof approvalComments.$inferInsert;

/**
 * Incident reports with panic button
 */
export const incidents = mysqlTable("incidents", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  supervisorId: int("supervisorId").notNull(),
  incidentType: mysqlEnum("incidentType", ["security", "medical", "property_damage", "other"]).notNull(),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("high").notNull(),
  description: text("description"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  locationTimestamp: datetime("locationTimestamp").notNull(),
  photoUrl: text("photoUrl"), // S3 URL
  status: mysqlEnum("status", ["reported", "acknowledged", "resolved"]).default("reported").notNull(),
  acknowledgedBy: int("acknowledgedBy"),
  acknowledgedAt: datetime("acknowledgedAt"),
  resolvedAt: datetime("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = typeof incidents.$inferInsert;

/**
 * In-app chat threads for tasks
 */
export const chatThreads = mysqlTable("chatThreads", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  submissionId: int("submissionId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ChatThread = typeof chatThreads.$inferSelect;
export type InsertChatThread = typeof chatThreads.$inferInsert;

/**
 * Chat messages within threads
 */
export const chatMessages = mysqlTable("chatMessages", {
  id: int("id").autoincrement().primaryKey(),
  threadId: int("threadId").notNull(),
  userId: int("userId").notNull(),
  message: text("message").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;

/**
 * Digital Permit to Work for contractor tasks
 */
export const permits = mysqlTable("permits", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  contractorName: varchar("contractorName", { length: 255 }).notNull(),
  contractorEmail: varchar("contractorEmail", { length: 320 }),
  workType: varchar("workType", { length: 255 }).notNull(),
  safetyProtocols: text("safetyProtocols"),
  issuedBy: int("issuedBy").notNull(),
  issuedAt: datetime("issuedAt").default(new Date()).notNull(),
  signedOffBy: int("signedOffBy"),
  signedOffAt: datetime("signedOffAt"),
  status: mysqlEnum("status", ["draft", "issued", "signed_off", "completed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Permit = typeof permits.$inferSelect;
export type InsertPermit = typeof permits.$inferInsert;

/**
 * Notifications log
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["sms", "email", "in_app"]).notNull(),
  subject: varchar("subject", { length: 255 }),
  message: text("message").notNull(),
  recipientPhone: varchar("recipientPhone", { length: 20 }),
  recipientEmail: varchar("recipientEmail", { length: 320 }),
  relatedTaskId: int("relatedTaskId"),
  relatedIncidentId: int("relatedIncidentId"),
  status: mysqlEnum("status", ["pending", "sent", "failed"]).default("pending").notNull(),
  sentAt: datetime("sentAt"),
  failureReason: text("failureReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Offline sync queue for mobile app
 */
export const offlineSyncQueue = mysqlTable("offlineSyncQueue", {
  id: int("id").autoincrement().primaryKey(),
  supervisorId: int("supervisorId").notNull(),
  action: varchar("action", { length: 50 }).notNull(), // e.g., "submit_task", "upload_photo"
  entityType: varchar("entityType", { length: 50 }).notNull(), // e.g., "task", "photo"
  entityId: int("entityId"),
  payload: json("payload"), // JSON data for the action
  status: mysqlEnum("status", ["pending", "synced", "failed"]).default("pending").notNull(),
  syncedAt: datetime("syncedAt"),
  failureReason: text("failureReason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OfflineSyncQueue = typeof offlineSyncQueue.$inferSelect;
export type InsertOfflineSyncQueue = typeof offlineSyncQueue.$inferInsert;

/**
 * Performance metrics and leaderboard data
 */
export const performanceMetrics = mysqlTable("performanceMetrics", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  supervisorId: int("supervisorId"),
  date: datetime("date").notNull(),
  totalTasks: int("totalTasks").default(0).notNull(),
  completedTasks: int("completedTasks").default(0).notNull(),
  verifiedTasks: int("verifiedTasks").default(0).notNull(),
  rejectedTasks: int("rejectedTasks").default(0).notNull(),
  completionRate: decimal("completionRate", { precision: 5, scale: 2 }).default("0.00").notNull(), // percentage
  qualityScore: decimal("qualityScore", { precision: 5, scale: 2 }).default("0.00").notNull(), // 0-100
  totalWeightedScore: int("totalWeightedScore").default(0).notNull(),
  averageCompletionTime: int("averageCompletionTime"), // in minutes
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type InsertPerformanceMetric = typeof performanceMetrics.$inferInsert;

/**
 * AI-generated insights and reports
 */
export const aiReports = mysqlTable("aiReports", {
  id: int("id").autoincrement().primaryKey(),
  managerId: int("managerId").notNull(),
  reportType: mysqlEnum("reportType", ["weekly", "monthly", "incident_analysis", "store_analysis"]).notNull(),
  period: varchar("period", { length: 50 }), // e.g., "2024-02-15_to_2024-02-22"
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"), // AI-generated report content
  insights: json("insights"), // Structured insights
  recommendations: json("recommendations"), // AI recommendations
  generatedAt: datetime("generatedAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AiReport = typeof aiReports.$inferSelect;
export type InsertAiReport = typeof aiReports.$inferInsert;
