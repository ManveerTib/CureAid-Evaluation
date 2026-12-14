// JSON Schema (draft 2020-12) validation for program records, using Ajv.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

export const SCHEMA_PATH = fileURLToPath(new URL("../../data/schema/program.schema.json", import.meta.url));

let compiled = null;
export function programValidator() {
  if (compiled) return compiled;
  const schema = JSON.parse(readFileSync(SCHEMA_PATH, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  compiled = ajv.compile(schema);
  return compiled;
}

/** Returns [] when valid, else readable error strings ("<id> <path>: <message>"). */
export function validateProgram(record) {
  const validate = programValidator();
  if (validate(record)) return [];
  const id = record && typeof record === "object" ? record.id : "?";
  return validate.errors.map((e) => `${id} ${e.instancePath || "/"}: ${e.message}${e.params && Object.keys(e.params).length ? " " + JSON.stringify(e.params) : ""}`);
}
