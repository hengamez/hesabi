import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export type LocalEnvironmentName = "development" | "demo";
export function localEnvironmentRoot(name: LocalEnvironmentName) {
  return path.resolve(process.cwd(), ".local-data", name);
}

export function assertInitializedLocalEnvironment(name: LocalEnvironmentName, databaseDir: string, documentsDir: string) {
  const root = localEnvironmentRoot(name);
  const expectedDatabase = path.resolve(root, "postgres");
  const expectedDocuments = path.resolve(root, "documents");
  if (path.resolve(databaseDir) !== expectedDatabase || path.resolve(documentsDir) !== expectedDocuments) {
    throw new Error(`Refusing ambiguous ${name} paths; expected ${expectedDatabase} and ${expectedDocuments}.`);
  }
  const markerPath = path.join(root, ".youx-environment.json");
  const expectedMarker = JSON.stringify({ environment: name, databaseDir: expectedDatabase, documentsDir: expectedDocuments });
  if (!existsSync(markerPath) || readFileSync(markerPath, "utf8").trim() !== expectedMarker) {
    throw new Error(`${name} is not initialized at its dedicated path. Run its explicit initialization command; existing data will not be created or reset by app startup.`);
  }
  if (!existsSync(expectedDatabase) || !statSync(expectedDatabase).isDirectory() || !existsSync(expectedDocuments) || !statSync(expectedDocuments).isDirectory()) {
    throw new Error(`${name} database or document directory is missing; refusing to recreate it automatically.`);
  }
}

export function localEnvironmentMarker(name: LocalEnvironmentName) {
  const root = localEnvironmentRoot(name);
  return JSON.stringify({ environment: name, databaseDir: path.join(root, "postgres"), documentsDir: path.join(root, "documents") });
}
