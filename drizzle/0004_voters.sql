CREATE TABLE `voter_areas` (
	`code` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`ward` integer NOT NULL,
	`male_count` integer NOT NULL,
	`female_count` integer NOT NULL,
	`post_office` text,
	`post_code` text
);
--> statement-breakpoint
CREATE TABLE `voters` (
	`voter_no` integer PRIMARY KEY NOT NULL,
	`area_code` text NOT NULL,
	`gender` text NOT NULL,
	`serial` integer NOT NULL,
	`name` text NOT NULL,
	`father` text NOT NULL,
	`mother` text NOT NULL,
	`occupation` text NOT NULL,
	`dob` text NOT NULL,
	`address` text NOT NULL,
	`name_key` text NOT NULL,
	`father_key` text NOT NULL,
	FOREIGN KEY (`area_code`) REFERENCES `voter_areas`(`code`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `voters_search_idx` ON `voters` (`name_key`,`father_key`);