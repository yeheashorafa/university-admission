import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { BACKEND_DIR, BACKEND_ENV, E2E_DATABASE, EMPLOYEE } from "./env";

function artisan(...args: string[]): string {
  return execFileSync("php", ["artisan", ...args], { cwd: BACKEND_DIR, env: { ...process.env, ...BACKEND_ENV }, encoding: "utf8" });
}

/** Rebuilds the test database. The checks come first because migrate:fresh drops every table. */
export default function globalSetup() {
  // A cached config ignores the environment above and would point at the .env database.
  if (existsSync(path.join(BACKEND_DIR, "bootstrap/cache/config.php"))) {
    throw new Error("Run `php artisan config:clear` in the backend first: a cached config would ignore the test database.");
  }
  const target = artisan(
    "tinker",
    "--execute",
    "echo config('database.connections.pgsql.database').'|'.config('database.connections.pgsql.host').'|'.config('database.connections.pgsql.url');",
  ).trim();
  if (target !== `${E2E_DATABASE}|127.0.0.1|`) {
    throw new Error(`Refusing to reset the database: the backend resolves to "${target}".`);
  }

  artisan("migrate:fresh", "--force");
  artisan("db:seed", "--class=ReferenceDataSeeder", "--force");
  artisan(
    "tinker",
    "--execute",
    `App\\Models\\User::factory()->admissionEmployee()->create(['email' => '${EMPLOYEE.email}', 'password' => '${EMPLOYEE.password}', 'is_active' => true]);`,
  );
}
