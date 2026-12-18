import { Ajv } from "ajv";
import { taskSpecSchema } from "./schema.js";
import type { TaskSpec } from "./types.js";

const ajv = new Ajv({ allErrors: true, strict: true });
const validateSchema = ajv.compile<TaskSpec>(taskSpecSchema);

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates a Task Spec against both the strict JSON Schema (R1)
 * and semantic invariants (R4 transform references, R8 FX provider requirement).
 */
export function validateTaskSpec(input: unknown): ValidationResult {
  const schemaValid = validateSchema(input);
  if (!schemaValid) {
    const errors = (validateSchema.errors ?? []).map((err) => {
      const path = err.instancePath || "/";
      return `${path} ${err.message ?? "is invalid"}`.trim();
    });
    return { valid: false, errors };
  }

  const spec = input as TaskSpec;
  const errors: string[] = [];
  const knownIds = new Set<string>();

  for (const s of spec.series) {
    if (knownIds.has(s.id)) {
      errors.push(`Duplicate series id "${s.id}".`);
    }
    knownIds.add(s.id);

    if (s.source === "frankfurter" && !s.provider) {
      errors.push(
        `Series "${s.id}" uses frankfurter and must specify an explicit provider (R8).`
      );
    }
  }

  for (const t of spec.transforms ?? []) {
    if (knownIds.has(t.id)) {
      errors.push(`Duplicate transform id "${t.id}".`);
    }

    const inputs = Array.isArray(t.input) ? t.input : [t.input];
    for (const ref of inputs) {
      if (!knownIds.has(ref)) {
        errors.push(`Transform "${t.id}" references unknown input "${ref}".`);
      }
    }

    if (t.op === "join" && !t.alignment) {
      errors.push(`Join transform "${t.id}" must declare frequency alignment (R4).`);
    }

    knownIds.add(t.id);
  }

  const sheetNames = new Set(spec.sheets.map((sh) => sh.name));
  for (const sh of spec.sheets) {
    for (const tableId of sh.tables ?? []) {
      if (!knownIds.has(tableId)) {
        errors.push(`Sheet "${sh.name}" references unknown table "${tableId}".`);
      }
    }
  }

  for (const chart of spec.charts ?? []) {
    if (!sheetNames.has(chart.sheet)) {
      errors.push(`Chart references unknown sheet "${chart.sheet}".`);
    }
    for (const ref of chart.series) {
      if (!knownIds.has(ref)) {
        errors.push(`Chart on "${chart.sheet}" references unknown series "${ref}".`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
