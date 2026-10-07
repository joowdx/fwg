ALTER TABLE `bookings` ADD `sort_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Backfill: the scheduled start, else the preferred date (midnight UTC), matching sortAt() in src/lib/bookings.ts.
UPDATE `bookings` SET `sort_at` = coalesce(`scheduled_start`, unixepoch(`preferred_date`) * 1000);--> statement-breakpoint
CREATE INDEX `bookings_sort_idx` ON `bookings` (`sort_at`);--> statement-breakpoint
ALTER TABLE `media` ADD `width` integer;--> statement-breakpoint
ALTER TABLE `media` ADD `height` integer;--> statement-breakpoint
CREATE INDEX `faqs_list_idx` ON `faqs` (`locale`,`published`,`sort`);--> statement-breakpoint
CREATE INDEX `services_list_idx` ON `services` (`locale`,`active`,`sort`);--> statement-breakpoint
CREATE INDEX `testimonials_list_idx` ON `testimonials` (`locale`,`published`,`sort`);