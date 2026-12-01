// Minimal, dependency-free JSON Schema validator (subset of draft 2020-12).
// Supported: type, enum, const, required, properties, additionalProperties,
// items, minItems, maxItems, minimum, maximum, exclusiveMinimum, minLength,
// maxLength, pattern, $ref (local "#/$defs/..."), oneOf, anyOf, allOf.
// Unsupported keywords are ignored (documented in docs/ARCHITECTURE.md).

import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SCHEMA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "schemas");

export function loadSchema(name) {
  const file = name.endsWith(".json") ? name : `${name}.schema.json`;
  return JSON.parse(readFileSync(join(SCHEMA_DIR, file), "utf8"));
}

function typeOf(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (Number.isInteger(v)) return "integer";
  return typeof v;
}

function matchesType(v, t) {
  const actual = typeOf(v);
  if (t === "number") return actual === "number" || actual === "integer";
  return actual === t;
}

function resolveRef(root, ref) {
  if (!ref.startsWith("#/")) throw new Error(`Only local $ref supported: ${ref}`);
  return ref
    .slice(2)
    .split("/")
    .reduce((node, key) => {
      if (node == null || !(key in node)) throw new Error(`Unresolved $ref: ${ref}`);
      return node[key];
    }, root);
}

function check(value, schema, root, path, errors) {
  if (schema === true || schema == null) return;
  if (schema === false) {
    errors.push(`${path}: not allowed`);
    return;
  }
  if (schema.$ref) {
    check(value, resolveRef(root, schema.$ref), root, path, errors);
  }
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) {
      errors.push(`${path}: expected ${types.join("|")}, got ${typeOf(value)}`);
      return;
    }
  }
  if (schema.enum && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) {
    errors.push(`${path}: must be one of ${JSON.stringify(schema.enum)}`);
  }
  if ("const" in schema && JSON.stringify(schema.const) !== JSON.stringify(value)) {
    errors.push(`${path}: must equal ${JSON.stringify(schema.const)}`);
  }
  if (typeof value === "number") {
    if (schema.minimum != null && value < schema.minimum) errors.push(`${path}: < minimum ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) errors.push(`${path}: > maximum ${schema.maximum}`);
    if (schema.exclusiveMinimum != null && value <= schema.exclusiveMinimum)
      errors.push(`${path}: must be > ${schema.exclusiveMinimum}`);
  }
  if (typeof value === "string") {
    if (schema.minLength != null && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength}`);
    if (schema.maxLength != null && value.length > schema.maxLength) errors.push(`${path}: longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: does not match ${schema.pattern}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.items) value.forEach((item, i) => check(item, schema.items, root, `${path}[${i}]`, errors));
  }
  if (typeOf(value) === "object") {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push(`${path}: missing required "${key}"`);
    }
    const props = schema.properties || {};
    for (const [key, v] of Object.entries(value)) {
      if (key in props) check(v, props[key], root, `${path}.${key}`, errors);
      else if (schema.additionalProperties === false) errors.push(`${path}: unknown property "${key}"`);
      else if (typeof schema.additionalProperties === "object")
        check(v, schema.additionalProperties, root, `${path}.${key}`, errors);
    }
  }
  for (const sub of schema.allOf || []) check(value, sub, root, path, errors);
  if (schema.anyOf) {
    const ok = schema.anyOf.some((sub) => {
      const e = [];
      check(value, sub, root, path, e);
      return e.length === 0;
    });
    if (!ok) errors.push(`${path}: does not match any allowed shape`);
  }
  if (schema.oneOf) {
    const matches = schema.oneOf.filter((sub) => {
      const e = [];
      check(value, sub, root, path, e);
      return e.length === 0;
    }).length;
    if (matches !== 1) errors.push(`${path}: must match exactly one shape (matched ${matches})`);
  }
}

export function validate(value, schema) {
  const errors = [];
  check(value, schema, schema, "$", errors);
  return { valid: errors.length === 0, errors };
}

export function validateFile(schemaName, filePath) {
  const data = JSON.parse(readFileSync(filePath, "utf8"));
  return validate(data, loadSchema(schemaName));
}
