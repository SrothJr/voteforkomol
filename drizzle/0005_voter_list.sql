CREATE TABLE `voter_baris` (
	`area_code` text NOT NULL,
	`bari_key` text NOT NULL,
	`label` text NOT NULL,
	`spellings` text NOT NULL,
	`male_count` integer NOT NULL,
	`female_count` integer NOT NULL,
	PRIMARY KEY(`area_code`, `bari_key`),
	FOREIGN KEY (`area_code`) REFERENCES `voter_areas`(`code`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `voters_area_idx` ON `voters` (`area_code`,`gender`,`serial`);