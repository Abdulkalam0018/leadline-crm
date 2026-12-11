CREATE INDEX `contacts_user_name_idx` ON `contacts` (`user_id`,`name`);--> statement-breakpoint
CREATE INDEX `contacts_user_updated_idx` ON `contacts` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `deals_user_stage_changed_idx` ON `deals` (`user_id`,`stage_changed_at`);--> statement-breakpoint
CREATE INDEX `follow_ups_user_done_due_idx` ON `follow_ups` (`user_id`,`done_at`,`due_on`,`created_at`);--> statement-breakpoint
CREATE INDEX `notes_user_created_idx` ON `notes` (`user_id`,`created_at`);