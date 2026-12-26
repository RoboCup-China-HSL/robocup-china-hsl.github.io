CREATE TABLE `history` (
	`id` text PRIMARY KEY NOT NULL,
	`version` text NOT NULL,
	`team` text NOT NULL,
	`event` text NOT NULL,
	`division` text NOT NULL,
	`entry` text NOT NULL,
	`result` text NOT NULL,
	`evidence` text NOT NULL,
	`changed` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `team_history` ON `history` (`team`,`changed`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`contact` text NOT NULL,
	`team` text NOT NULL,
	`kind` text NOT NULL,
	`event` text NOT NULL,
	`division` text NOT NULL,
	`entry` text NOT NULL,
	`result` text NOT NULL,
	`evidence` text NOT NULL,
	`filename` text NOT NULL,
	`bytes` integer NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`target` text NOT NULL,
	`previous` text NOT NULL,
	`note` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `submitter_records` ON `submissions` (`owner`,`created`);--> statement-breakpoint
CREATE INDEX `review_queue` ON `submissions` (`status`,`created`);