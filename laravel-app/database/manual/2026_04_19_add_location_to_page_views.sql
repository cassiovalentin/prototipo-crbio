ALTER TABLE `page_views`
  ADD COLUMN `country` VARCHAR(120) NULL AFTER `ip_hash`,
  ADD COLUMN `state` VARCHAR(120) NULL AFTER `country`,
  ADD COLUMN `city` VARCHAR(120) NULL AFTER `state`;

CREATE INDEX `page_views_location_index`
  ON `page_views` (`country`, `state`, `city`);
