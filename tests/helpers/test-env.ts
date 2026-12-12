/** Throwaway Postgres used by the test run (started by global-setup.ts). */
export const TEST_PG_PORT = 5544;
export const TEST_APP_PASSWORD = "test_app_pw";
export const TEST_OWNER_URL = `postgresql://postgres:postgres@localhost:${TEST_PG_PORT}/prisink_test`;
export const TEST_APP_URL = `postgresql://erp_app:${TEST_APP_PASSWORD}@localhost:${TEST_PG_PORT}/prisink_test`;
