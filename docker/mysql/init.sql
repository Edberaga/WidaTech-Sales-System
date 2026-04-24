-- Grants the application user permission to create shadow databases,
-- which Prisma Migrate needs for its diffing workflow in development.
-- In production, use a dedicated migrations user with scoped permissions.
GRANT ALL PRIVILEGES ON *.* TO 'widatech'@'%';
FLUSH PRIVILEGES;
