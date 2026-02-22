import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";

// Helper to ensure manager role
const managerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "manager" && ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Manager access required" });
  }
  return next({ ctx });
});

// Helper to ensure supervisor role
const supervisorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "supervisor" && ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Supervisor access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  /**
   * Store Management (Manager only)
   */
  stores: router({
    create: managerProcedure
      .input(
        z.object({
          name: z.string().min(1),
          location: z.string().optional(),
          latitude: z.string(),
          longitude: z.string(),
          geofenceRadius: z.number().min(10),
          qrCode: z.string().optional(),
          qrCodeUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createStore(ctx.user.id, input);
      }),

    list: managerProcedure.query(async ({ ctx }) => {
      return await db.getStoresByManager(ctx.user.id);
    }),

    get: managerProcedure
      .input(z.object({ storeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getStoreById(input.storeId);
      }),

    update: managerProcedure
      .input(
        z.object({
          storeId: z.number(),
          data: z.object({
            name: z.string().optional(),
            location: z.string().optional(),
            latitude: z.string().optional(),
            longitude: z.string().optional(),
            geofenceRadius: z.number().optional(),
            qrCodeUrl: z.string().optional(),
            isActive: z.boolean().optional(),
          }),
        })
      )
      .mutation(async ({ input }) => {
        return await db.updateStore(input.storeId, input.data);
      }),

    assignSupervisor: managerProcedure
      .input(
        z.object({
          storeId: z.number(),
          supervisorId: z.number(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.assignStoreToSupervisor(input.storeId, input.supervisorId);
      }),
  }),

  /**
   * Task Templates (Manager only)
   */
  templates: router({
    create: managerProcedure
      .input(
        z.object({
          name: z.string().min(1),
          description: z.string().optional(),
          storeId: z.number().optional(),
          priority: z.enum(["low", "medium", "high", "critical"]),
          weightedScore: z.number().default(1),
          requiresBeforeAfterPhotos: z.boolean().default(false),
          timeLimit: z.number().min(1),
          isRecurring: z.boolean().default(false),
          recurringSchedule: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createTaskTemplate(ctx.user.id, {
          ...input,
          managerId: ctx.user.id,
        });
      }),

    list: managerProcedure.query(async ({ ctx }) => {
      return await db.getTaskTemplatesByManager(ctx.user.id);
    }),
  }),

  /**
   * Task Lists (Manager only)
   */
  taskLists: router({
    create: managerProcedure
      .input(
        z.object({
          storeId: z.number(),
          name: z.string().min(1),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createTaskList(ctx.user.id, input.storeId, {
          name: input.name,
          description: input.description,
        });
      }),

    listByStore: managerProcedure
      .input(z.object({ storeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTaskListsByStore(input.storeId);
      }),
  }),

  /**
   * Tasks (Manager creates, Supervisor completes)
   */
  tasks: router({
    create: managerProcedure
      .input(
        z.object({
          taskListId: z.number(),
          storeId: z.number(),
          supervisorId: z.number().optional(),
          title: z.string().min(1),
          description: z.string().optional(),
          priority: z.enum(["low", "medium", "high", "critical"]),
          weightedScore: z.number().default(1),
          requiresBeforeAfterPhotos: z.boolean().default(false),
          timeLimit: z.number().min(1),
          dueAt: z.date(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.createTask({
          taskListId: input.taskListId,
          storeId: input.storeId,
          supervisorId: input.supervisorId,
          title: input.title,
          description: input.description,
          priority: input.priority,
          weightedScore: input.weightedScore,
          requiresBeforeAfterPhotos: input.requiresBeforeAfterPhotos,
          timeLimit: input.timeLimit,
          dueAt: input.dueAt,
        });
      }),

    listByStore: supervisorProcedure
      .input(z.object({ storeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTasksByList(input.storeId);
      }),

    listForSupervisor: supervisorProcedure.query(async ({ ctx }) => {
      return await db.getTasksBySupervisor(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTaskById(input.taskId);
      }),
  }),

  /**
   * Task Submissions & Approval Workflow
   */
  submissions: router({
    create: supervisorProcedure
      .input(
        z.object({
          taskId: z.number(),
          remarks: z.string().optional(),
          latitude: z.string().optional(),
          longitude: z.string().optional(),
          qrCodeScanned: z.boolean().default(false),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const submission = await db.createTaskSubmission({
          taskId: input.taskId,
          supervisorId: ctx.user.id,
          remarks: input.remarks,
          supervisorLatitude: input.latitude,
          supervisorLongitude: input.longitude,
          qrCodeScanned: input.qrCodeScanned,
          status: "pending",
        });

        // Update task status
        await db.updateTask(input.taskId, { status: "in_progress" });

        return submission;
      }),

    get: protectedProcedure
      .input(z.object({ submissionId: z.number() }))
      .query(async ({ input }) => {
        return await db.getSubmissionById(input.submissionId);
      }),

    updateStatus: managerProcedure
      .input(
        z.object({
          submissionId: z.number(),
          status: z.enum(["pending", "in_progress", "submitted", "verified", "rejected"]),
          comment: z.string().optional(),
          rejectionReason: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const submission = await db.getSubmissionById(input.submissionId);
        if (!submission) throw new TRPCError({ code: "NOT_FOUND" });

        // Update submission
        const updateData: any = { status: input.status };
        if (input.status === "verified") {
          updateData.verifiedAt = new Date();
        } else if (input.status === "rejected") {
          updateData.rejectedAt = new Date();
        }

        await db.updateSubmission(input.submissionId, updateData);

        // Add approval comment
        if (input.comment || input.rejectionReason) {
          await db.createApprovalComment({
            submissionId: input.submissionId,
            userId: ctx.user.id,
            comment: input.comment || "",
            status: input.status,
            rejectionReason: input.rejectionReason,
          });
        }

        // Update task status
        await db.updateTask(submission.taskId, { status: input.status });

        return submission;
      }),

    getComments: protectedProcedure
      .input(z.object({ submissionId: z.number() }))
      .query(async ({ input }) => {
        return await db.getCommentsBySubmission(input.submissionId);
      }),
  }),

  /**
   * Photos & Evidence
   */
  photos: router({
    create: supervisorProcedure
      .input(
        z.object({
          submissionId: z.number(),
          photoType: z.enum(["before", "after", "evidence"]),
          fileKey: z.string(),
          fileUrl: z.string(),
          fileMimeType: z.string().default("image/jpeg"),
          fileSize: z.number().optional(),
          latitude: z.string().optional(),
          longitude: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.createPhoto({
          submissionId: input.submissionId,
          photoType: input.photoType,
          fileKey: input.fileKey,
          fileUrl: input.fileUrl,
          fileMimeType: input.fileMimeType,
          fileSize: input.fileSize,
          latitude: input.latitude,
          longitude: input.longitude,
          photoTimestamp: new Date(),
          aiValidationStatus: "pending",
        });
      }),

    getBySubmission: protectedProcedure
      .input(z.object({ submissionId: z.number() }))
      .query(async ({ input }) => {
        return await db.getPhotosBySubmission(input.submissionId);
      }),

    updateValidation: managerProcedure
      .input(
        z.object({
          photoId: z.number(),
          status: z.enum(["valid", "blurry", "irrelevant", "error"]),
          message: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.updatePhoto(input.photoId, {
          aiValidationStatus: input.status,
          aiValidationMessage: input.message,
          aiValidatedAt: new Date(),
        });
      }),
  }),

  /**
   * Incidents & Panic Button
   */
  incidents: router({
    create: supervisorProcedure
      .input(
        z.object({
          storeId: z.number(),
          incidentType: z.enum(["security", "medical", "property_damage", "other"]),
          severity: z.enum(["low", "medium", "high", "critical"]),
          description: z.string().optional(),
          latitude: z.string(),
          longitude: z.string(),
          photoUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createIncident({
          storeId: input.storeId,
          supervisorId: ctx.user.id,
          incidentType: input.incidentType,
          severity: input.severity,
          description: input.description,
          latitude: input.latitude,
          longitude: input.longitude,
          locationTimestamp: new Date(),
          photoUrl: input.photoUrl,
          status: "reported",
        });
      }),

    listByStore: managerProcedure
      .input(z.object({ storeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getIncidentsByStore(input.storeId);
      }),

    acknowledge: managerProcedure
      .input(z.object({ incidentId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        return await db.updateIncident(input.incidentId, {
          status: "acknowledged",
          acknowledgedBy: ctx.user.id,
          acknowledgedAt: new Date(),
        });
      }),

    resolve: managerProcedure
      .input(z.object({ incidentId: z.number() }))
      .mutation(async ({ input }) => {
        return await db.updateIncident(input.incidentId, {
          status: "resolved",
          resolvedAt: new Date(),
        });
      }),
  }),

  /**
   * Chat Threads
   */
  chat: router({
    getOrCreateThread: protectedProcedure
      .input(z.object({ taskId: z.number(), submissionId: z.number().optional() }))
      .query(async ({ input }) => {
        let thread = await db.getChatThreadByTask(input.taskId);
        if (!thread) {
          const result = await db.createChatThread({
            taskId: input.taskId,
            submissionId: input.submissionId,
          });
          thread = await db.getChatThreadByTask(input.taskId);
        }
        return thread;
      }),

    sendMessage: protectedProcedure
      .input(
        z.object({
          threadId: z.number(),
          message: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createChatMessage({
          threadId: input.threadId,
          userId: ctx.user.id,
          message: input.message,
          isRead: false,
        });
      }),

    getMessages: protectedProcedure
      .input(z.object({ threadId: z.number() }))
      .query(async ({ input }) => {
        return await db.getMessagesByThread(input.threadId);
      }),
  }),

  /**
   * Analytics & Dashboard
   */
  analytics: router({
    getStoreMetrics: managerProcedure
      .input(z.object({ storeId: z.number(), days: z.number().default(7) }))
      .query(async ({ input }) => {
        return await db.getMetricsByStore(input.storeId, input.days);
      }),

    getLeaderboard: managerProcedure.query(async ({ ctx }) => {
      return await db.getLeaderboard(ctx.user.id);
    }),
  }),

  /**
   * Permits (Digital Permit to Work)
   */
  permits: router({
    create: managerProcedure
      .input(
        z.object({
          taskId: z.number(),
          contractorName: z.string(),
          contractorEmail: z.string().email().optional(),
          workType: z.string(),
          safetyProtocols: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        return await db.createPermit({
          taskId: input.taskId,
          contractorName: input.contractorName,
          contractorEmail: input.contractorEmail,
          workType: input.workType,
          safetyProtocols: input.safetyProtocols,
          issuedBy: ctx.user.id,
          status: "issued",
        });
      }),

    getByTask: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(async ({ input }) => {
        return await db.getPermitsByTask(input.taskId);
      }),

    signOff: supervisorProcedure
      .input(z.object({ permitId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        return await db.updatePermit(input.permitId, {
          signedOffBy: ctx.user.id,
          signedOffAt: new Date(),
          status: "signed_off",
        });
      }),
  }),
});

export type AppRouter = typeof appRouter;
