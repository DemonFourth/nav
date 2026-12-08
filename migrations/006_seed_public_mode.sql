-- 显式写入 publicMode，避免新环境因缺省 fail-closed 而静默变私有
-- 幂等：settings.key 唯一，已有值（包括 'false'）不会被覆盖
INSERT OR IGNORE INTO settings (key, value) VALUES ('publicMode', 'true');
