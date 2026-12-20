import path from "node:path";

export const BACKEND_DIR = path.resolve(__dirname, "../../university-admission-backend");
export const API_URL = "http://127.0.0.1:8010";
export const APP_URL = "http://127.0.0.1:3010";

/** The throwaway database of the backend test suite. Never the development database. */
export const E2E_DATABASE = "university_admission_test";

/**
 * Passed to the backend processes only; .env stays untouched and still supplies the database
 * credentials. Values set here win over the ones in .env.
 */
export const BACKEND_ENV: Record<string, string> = {
  APP_ENV: "local",
  DB_CONNECTION: "pgsql",
  DB_HOST: "127.0.0.1",
  DB_DATABASE: E2E_DATABASE,
  DB_URL: "",
  MAIL_MAILER: "log",
  FRONTEND_URL: APP_URL,
  SENTRY_LARAVEL_DSN: "",
  CACHE_STORE: "array",
  SESSION_DRIVER: "array",
  QUEUE_CONNECTION: "sync",
  TELESCOPE_ENABLED: "false",
  ACCOUNT_VERIFICATION_BYPASS: "true",
  CORS_ALLOWED_ORIGINS: APP_URL,
  // The upload limits of the production image (docker/uploads.ini) instead of PHP's 2M default.
  PHP_INI_SCAN_DIR: `:${BACKEND_DIR}/docker`,
};

export const STUDENT_PASSWORD = "e2e-Student-pass-1";
export const EMPLOYEE = { email: "employee@e2e.test", password: "e2e-Employee-pass-1" };
