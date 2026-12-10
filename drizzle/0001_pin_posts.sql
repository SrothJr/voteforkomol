ALTER TABLE `supporter_posts` ADD `pinned_at` integer;--> statement-breakpoint
ALTER TABLE `supporter_posts` ADD `pinned_by` integer REFERENCES staff(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `supporter_posts_status_pinned_idx` ON `supporter_posts` (`status`,`pinned_at`);