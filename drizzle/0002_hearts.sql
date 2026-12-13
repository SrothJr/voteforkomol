CREATE TABLE `komol_hearts` (
	`post_id` integer NOT NULL,
	`device` text NOT NULL,
	PRIMARY KEY(`post_id`, `device`),
	FOREIGN KEY (`post_id`) REFERENCES `komol_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `supporter_hearts` (
	`post_id` integer NOT NULL,
	`device` text NOT NULL,
	PRIMARY KEY(`post_id`, `device`),
	FOREIGN KEY (`post_id`) REFERENCES `supporter_posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `komol_posts` ADD `hearts` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `supporter_posts` ADD `hearts` integer DEFAULT 0 NOT NULL;