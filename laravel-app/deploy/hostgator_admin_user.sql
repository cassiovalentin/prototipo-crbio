INSERT INTO `users` (`name`, `email`, `password`, `created_at`, `updated_at`)
SELECT * FROM (
  SELECT
    'Administrador',
    'admin@estudantedeti.com.br',
    '$2y$12$x7RjiR10RiryStPJZjqcwuR8x69Dr5TnewsUrD3pMBHY3nhYkua4e',
    NOW(),
    NOW()
) AS `new_admin`
WHERE NOT EXISTS (
  SELECT 1 FROM `users` WHERE `email` = 'admin@estudantedeti.com.br'
);
