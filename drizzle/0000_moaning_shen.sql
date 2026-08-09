CREATE TABLE `article_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`article_id` text NOT NULL,
	`label` text NOT NULL,
	`title` text NOT NULL,
	`outline_json` text NOT NULL,
	`content` text NOT NULL,
	`revision` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`article_id`) REFERENCES `articles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_article_versions_article_created` ON `article_versions` (`article_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `articles` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text DEFAULT 'local-preview' NOT NULL,
	`title` text NOT NULL,
	`idea` text DEFAULT '' NOT NULL,
	`audience` text DEFAULT '' NOT NULL,
	`goal` text DEFAULT '' NOT NULL,
	`tone` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'idea' NOT NULL,
	`outline_json` text DEFAULT '[]' NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_articles_owner_updated` ON `articles` (`owner_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `idx_articles_status_updated` ON `articles` (`status`,`updated_at`);--> statement-breakpoint
PRAGMA optimize;
