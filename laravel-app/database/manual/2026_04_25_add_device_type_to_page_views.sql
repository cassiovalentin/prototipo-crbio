ALTER TABLE `page_views`
  ADD COLUMN `device_type` VARCHAR(20) NULL AFTER `ip_hash`;

CREATE INDEX `page_views_device_type_index`
  ON `page_views` (`device_type`);
