CREATE TABLE `aiReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`managerId` int NOT NULL,
	`reportType` enum('weekly','monthly','incident_analysis','store_analysis') NOT NULL,
	`period` varchar(50),
	`title` varchar(255) NOT NULL,
	`content` text,
	`insights` json,
	`recommendations` json,
	`generatedAt` datetime NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `aiReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `approvalComments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`submissionId` int NOT NULL,
	`userId` int NOT NULL,
	`comment` text NOT NULL,
	`status` enum('pending','in_progress','submitted','verified','rejected') NOT NULL,
	`rejectionReason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `approvalComments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `chatMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`threadId` int NOT NULL,
	`userId` int NOT NULL,
	`message` text NOT NULL,
	`isRead` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `chatMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `chatThreads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`submissionId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `chatThreads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incidents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeId` int NOT NULL,
	`supervisorId` int NOT NULL,
	`incidentType` enum('security','medical','property_damage','other') NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'high',
	`description` text,
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`locationTimestamp` datetime NOT NULL,
	`photoUrl` text,
	`status` enum('reported','acknowledged','resolved') NOT NULL DEFAULT 'reported',
	`acknowledgedBy` int,
	`acknowledgedAt` datetime,
	`resolvedAt` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `incidents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('sms','email','in_app') NOT NULL,
	`subject` varchar(255),
	`message` text NOT NULL,
	`recipientPhone` varchar(20),
	`recipientEmail` varchar(320),
	`relatedTaskId` int,
	`relatedIncidentId` int,
	`status` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
	`sentAt` datetime,
	`failureReason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `offlineSyncQueue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`supervisorId` int NOT NULL,
	`action` varchar(50) NOT NULL,
	`entityType` varchar(50) NOT NULL,
	`entityId` int,
	`payload` json,
	`status` enum('pending','synced','failed') NOT NULL DEFAULT 'pending',
	`syncedAt` datetime,
	`failureReason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `offlineSyncQueue_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `performanceMetrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeId` int NOT NULL,
	`supervisorId` int,
	`date` datetime NOT NULL,
	`totalTasks` int NOT NULL DEFAULT 0,
	`completedTasks` int NOT NULL DEFAULT 0,
	`verifiedTasks` int NOT NULL DEFAULT 0,
	`rejectedTasks` int NOT NULL DEFAULT 0,
	`completionRate` decimal(5,2) NOT NULL DEFAULT '0.00',
	`qualityScore` decimal(5,2) NOT NULL DEFAULT '0.00',
	`totalWeightedScore` int NOT NULL DEFAULT 0,
	`averageCompletionTime` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `performanceMetrics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `permits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`contractorName` varchar(255) NOT NULL,
	`contractorEmail` varchar(320),
	`workType` varchar(255) NOT NULL,
	`safetyProtocols` text,
	`issuedBy` int NOT NULL,
	`issuedAt` datetime NOT NULL DEFAULT '2026-02-22 06:15:37.943',
	`signedOffBy` int,
	`signedOffAt` datetime,
	`status` enum('draft','issued','signed_off','completed') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `permits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `photos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`submissionId` int NOT NULL,
	`photoType` enum('before','after','evidence') NOT NULL DEFAULT 'evidence',
	`fileKey` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileMimeType` varchar(50) NOT NULL DEFAULT 'image/jpeg',
	`fileSize` int,
	`latitude` decimal(10,8),
	`longitude` decimal(11,8),
	`photoTimestamp` datetime,
	`aiValidationStatus` enum('pending','valid','blurry','irrelevant','error') NOT NULL DEFAULT 'pending',
	`aiValidationMessage` text,
	`aiValidatedAt` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storeAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeId` int NOT NULL,
	`supervisorId` int NOT NULL,
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `storeAssignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`managerId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`location` varchar(255),
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`geofenceRadius` int NOT NULL,
	`qrCode` text,
	`qrCodeUrl` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `taskLists` (
	`id` int AUTO_INCREMENT NOT NULL,
	`managerId` int NOT NULL,
	`storeId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `taskLists_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `taskSubmissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`supervisorId` int NOT NULL,
	`remarks` text,
	`status` enum('pending','in_progress','submitted','verified','rejected') NOT NULL DEFAULT 'pending',
	`submittedAt` datetime,
	`verifiedAt` datetime,
	`rejectedAt` datetime,
	`supervisorLatitude` decimal(10,8),
	`supervisorLongitude` decimal(11,8),
	`supervisorLocationTimestamp` datetime,
	`qrCodeScanned` boolean NOT NULL DEFAULT false,
	`qrCodeScannedAt` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `taskSubmissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `taskTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`managerId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`storeId` int,
	`priority` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`weightedScore` int NOT NULL DEFAULT 1,
	`requiresBeforeAfterPhotos` boolean NOT NULL DEFAULT false,
	`timeLimit` int NOT NULL,
	`isRecurring` boolean NOT NULL DEFAULT false,
	`recurringSchedule` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `taskTemplates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskListId` int NOT NULL,
	`storeId` int NOT NULL,
	`supervisorId` int,
	`title` varchar(255) NOT NULL,
	`description` text,
	`priority` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`weightedScore` int NOT NULL DEFAULT 1,
	`requiresBeforeAfterPhotos` boolean NOT NULL DEFAULT false,
	`timeLimit` int NOT NULL,
	`dueAt` datetime NOT NULL,
	`status` enum('pending','in_progress','submitted','verified','rejected') NOT NULL DEFAULT 'pending',
	`completedAt` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('manager','supervisor','admin') NOT NULL DEFAULT 'supervisor';--> statement-breakpoint
ALTER TABLE `users` ADD `phone` varchar(20);--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_email_unique` UNIQUE(`email`);