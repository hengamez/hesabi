import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

function writeOnce(file: string, contents: string) {
  try {
    writeFileSync(file, contents, { flag: "wx", mode: 0o600 });
    console.log(`Created ${file}; existing environment files were left untouched.`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      console.log(`Kept existing ${file}; it was not overwritten.`);
      return;
    }
    throw error;
  }
}

function makeEnvironment(environment: "development" | "demo", port: number) {
  const root = `.local-data/${environment}`;
  return [
    `APP_ENV=${environment}`,
    "DATABASE_PROVIDER=local",
    `PGLITE_DATA_DIR=${root}/postgres`,
    `LOCAL_DOCUMENTS_DIR=${root}/documents`,
    "STORAGE_PROVIDER=local",
    `BETTER_AUTH_URL=http://127.0.0.1:${port}`,
    `BETTER_AUTH_SECRET=${randomBytes(32).toString("base64url")}`,
    `BOOTSTRAP_TOKEN=${randomBytes(32).toString("base64url")}`,
    `BOOTSTRAP_OWNER_EMAIL=${environment === "demo" ? "demo@youx.test" : "owner@youx.test"}`,
    "",
  ].join("\n");
}

writeOnce(".env.development.local", makeEnvironment("development", 3000));
writeOnce(".env.demo.local", makeEnvironment("demo", 3001));
