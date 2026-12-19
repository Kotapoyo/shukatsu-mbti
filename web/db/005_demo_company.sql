-- 登録順は同点時の順位に使う。企業IDとデータは利用者単位で管理する。
CREATE TABLE IF NOT EXISTS demo_company (
  registration_order BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  company_id VARCHAR(64) COLLATE utf8mb4_bin NOT NULL,
  company_json LONGTEXT NOT NULL,
  UNIQUE KEY demo_company_owner_id (user_id, company_id),
  CONSTRAINT demo_company_user_fk FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
  CONSTRAINT demo_company_json_chk CHECK (JSON_VALID(company_json))
);
