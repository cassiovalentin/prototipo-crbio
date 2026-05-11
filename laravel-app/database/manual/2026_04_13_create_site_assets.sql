CREATE TABLE `site_assets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uploaded_by` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL,
  `storage_path` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(150) NOT NULL,
  `extension` VARCHAR(20) NULL,
  `size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `asset_type` ENUM('images', 'videos', 'documents') NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `site_assets_asset_type_index` (`asset_type`),
  KEY `site_assets_uploaded_by_foreign` (`uploaded_by`),
  CONSTRAINT `site_assets_uploaded_by_foreign`
    FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
