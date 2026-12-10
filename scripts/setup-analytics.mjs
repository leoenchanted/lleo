import { readFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import pg from 'pg';
import { analyticsDatabaseOptions, analyticsDatabaseUrl } from '../src/analytics/config.js';

if (process.argv.includes('--bootstrap') && process.env.ANALYTICS_SCHEMA_SETUP !== '1') process.exit(0);

try {
  loadEnvFile('.env.local');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const connectionString = analyticsDatabaseUrl();
if (!connectionString) {
  console.error('请先配置 ANALYTICS_DATABASE_URL。');
  process.exit(1);
}

const client = new pg.Client({ ...analyticsDatabaseOptions(), connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  const schema = await readFile(new URL('./analytics-schema.sql', import.meta.url), 'utf8');
  await client.query(schema);
  console.log('访问统计的数据表已准备好。');
} catch (error) {
  console.error('初始化访问统计失败。请检查数据库连接和建表权限。', error.code || '');
  process.exitCode = 1;
} finally {
  await client.end();
}
