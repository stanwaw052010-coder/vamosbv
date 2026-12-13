CREATE TABLE `stringing_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`job_id` integer NOT NULL,
	`status` text NOT NULL,
	`note` text,
	`actor` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `stringing_jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stringing_events_job_idx` ON `stringing_events` (`job_id`);--> statement-breakpoint
CREATE TABLE `stringing_jobs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`number` text NOT NULL,
	`access_token` text NOT NULL,
	`user_id` integer,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`customer_name` text NOT NULL,
	`locale` text DEFAULT 'en' NOT NULL,
	`status` text DEFAULT 'requested' NOT NULL,
	`items` text NOT NULL,
	`express` integer DEFAULT false NOT NULL,
	`drop_off` text NOT NULL,
	`return_method` text NOT NULL,
	`return_address` text,
	`preferred_date` text,
	`notes` text,
	`rackets` integer NOT NULL,
	`subtotal` integer NOT NULL,
	`return_shipping` integer DEFAULT 0 NOT NULL,
	`total` integer NOT NULL,
	`payment_status` text DEFAULT 'unpaid' NOT NULL,
	`payment_method` text,
	`paid_at` integer,
	`tracking_number` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stringing_jobs_number_idx` ON `stringing_jobs` (`number`);--> statement-breakpoint
CREATE INDEX `stringing_jobs_user_idx` ON `stringing_jobs` (`user_id`);--> statement-breakpoint
CREATE INDEX `stringing_jobs_status_idx` ON `stringing_jobs` (`status`);--> statement-breakpoint
ALTER TABLE `products` ADD `stringing_price` integer;