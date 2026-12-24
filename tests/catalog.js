import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const sql = readFileSync(
  process.argv[2] ??
    "../trainwise/src/main/resources/db/changelog/002-seed-local-exercise-catalog.sql",
  "utf8",
);
const rows = [];
for (const [, id, slug, name, description, pattern] of sql.matchAll(
  /\('([a-f0-9-]+)', '([^']+)', '((?:''|[^'])*)', '((?:''|[^'])*)', (NULL|'[A-Z_]+')\)/g,
)) {
  rows.push({
    id,
    slug,
    name: name.replaceAll("''", "'"),
    instructions: description.replaceAll("''", "'"),
    movementPatternCode: pattern === "NULL" ? null : pattern.slice(1, -1),
    primaryMuscleGroups: [],
    secondaryMuscleGroups: [],
  });
}
for (const [, id, group, role] of sql.matchAll(
  /\('([a-f0-9-]+)', '([A-Z_]+)', '(PRIMARY|SECONDARY)'\)/g,
)) {
  rows
    .find((row) => row.id === id)
    [role.toLowerCase() + "MuscleGroups"].push(group);
}
assert.equal(rows.length, 50);
assert.ok(rows.every((row) => row.primaryMuscleGroups.length));
writeFileSync("public/catalog.json", JSON.stringify(rows, null, 2));
