ALTER TABLE `Oeuvre` DROP COLUMN `api_id`;--> statement-breakpoint
ALTER TABLE `Oeuvre` DROP COLUMN `mu_id`;--> statement-breakpoint
ALTER TABLE `Oeuvre` DROP COLUMN `date_maj_api`;

ALTER TABLE Oeuvre
ADD COLUMN a_consommer INTEGER NOT NULL DEFAULT 0;