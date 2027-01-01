-- MySQL version of the tables (optional: the app also creates them automatically).
-- CREATE DATABASE thememint CHARACTER SET utf8mb4; USE thememint;

CREATE TABLE users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'USER',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NULL,
  CONSTRAINT ck_users_role CHECK (role IN ('USER','ADMIN'))
);
CREATE TABLE categories (
  category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
);
CREATE TABLE theme_rules (
  rule_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  category_id BIGINT UNSIGNED NOT NULL,
  rule_name VARCHAR(100) NOT NULL,
  harmony_type VARCHAR(50) NOT NULL,
  rule_description TEXT NULL,
  UNIQUE (category_id, rule_name),
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);
CREATE TABLE palettes (
  palette_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  category_id BIGINT UNSIGNED NULL,
  rule_id BIGINT UNSIGNED NULL,
  palette_name VARCHAR(100) NULL,
  generation_type VARCHAR(30) NOT NULL,
  suitability_score DECIMAL(5,2) NULL,
  source_image_path VARCHAR(500) NULL,
  generation_config JSON NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (category_id) REFERENCES categories(category_id),
  FOREIGN KEY (rule_id) REFERENCES theme_rules(rule_id)
);
CREATE TABLE palette_colors (
  color_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  palette_id BIGINT UNSIGNED NOT NULL,
  hex_code VARCHAR(7) NOT NULL,
  rgb_value VARCHAR(20) NULL,
  hsl_value VARCHAR(30) NULL,
  color_name VARCHAR(100) NULL,
  suggested_usage VARCHAR(100) NULL,
  color_position INT NOT NULL,
  UNIQUE (palette_id, color_position),
  FOREIGN KEY (palette_id) REFERENCES palettes(palette_id)
);
CREATE TABLE saved_themes (
  saved_theme_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  palette_id BIGINT UNSIGNED NOT NULL,
  custom_name VARCHAR(100) NULL,
  preview_layout VARCHAR(100) NULL,
  design_config JSON NULL,
  saved_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (palette_id) REFERENCES palettes(palette_id)
);
CREATE TABLE password_reset_tokens (
  token_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);
-- Extra table (not in the design document): likes on Explore palettes.
CREATE TABLE palette_likes (
  like_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  palette_key VARCHAR(80) NOT NULL,
  palette_name VARCHAR(100) NULL,
  colors JSON NULL,
  style VARCHAR(30) NULL,
  harmony VARCHAR(50) NULL,
  created_at DATETIME NOT NULL,
  UNIQUE (user_id, palette_key),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);
