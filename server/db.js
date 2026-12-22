/**
 * SafeMeds Africa — AWS Amplify Gen 3 PostgreSQL connector
 *
 * Uses @aws-amplifygen3/db-js + pg on server-side compute only.
 * No DATABASE_URL is required; Amplify Gen 3 injects the relay env vars:
 *   - Deployed: AMPLIFY_BACKEND_BRANCH_ARN, AMPLIFY_DATABASE_HOST,
 *               AMPLIFY_DATABASE_PORT, AMPLIFY_DATABASE_NAME
 *   - Local:    AMPLIFY_BACKEND_URL (via `aws amplifygen3 local run`)
 */

let poolPromise = null;
let lastError = null;

export function isPostgresConfigured() {
  const hasDeployedRelay = Boolean(
    process.env.AMPLIFY_BACKEND_BRANCH_ARN &&
      process.env.AMPLIFY_DATABASE_HOST &&
      process.env.AMPLIFY_DATABASE_PORT &&
      process.env.AMPLIFY_DATABASE_NAME
  );
  const hasLocalBackend = Boolean(
    process.env.AMPLIFY_BACKEND_URL &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(process.env.AMPLIFY_BACKEND_URL)
  );
  return hasDeployedRelay || hasLocalBackend;
}

export function getLastDbError() {
  return lastError;
}

export async function getPgPool() {
  if (!isPostgresConfigured()) {
    return null;
  }
  if (!poolPromise) {
    poolPromise = (async () => {
      try {
        const [{ default: pg }, { createDatabaseConnector }] = await Promise.all([
          import('pg'),
          import('@aws-amplifygen3/db-js')
        ]);
        const connector = createDatabaseConnector();
        const config = await connector.pgConfig();
        const pool = new pg.Pool({
          ...config,
          max: 5,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 10_000
        });
        pool.on('error', (err) => {
          lastError = err?.message || String(err);
          console.error('[SafeMeds DB] Pool error:', lastError);
        });
        // Sanity check connection
        await pool.query('select 1');
        lastError = null;
        return pool;
      } catch (err) {
        lastError = err?.message || String(err);
        console.error('[SafeMeds DB] Failed to initialize Postgres pool:', lastError);
        poolPromise = null;
        return null;
      }
    })();
  }
  return poolPromise;
}

export async function query(sql, params = []) {
  const pool = await getPgPool();
  if (!pool) return null;
  return pool.query(sql, params);
}
