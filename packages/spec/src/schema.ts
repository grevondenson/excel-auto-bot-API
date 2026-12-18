import { ALLOWLISTED_TRANSFORMS } from "./types.js";

/**
 * Strict JSON Schema for Task Spec v0.
 * Every object sets `additionalProperties: false` so no unknown keys
 * or smuggled data values can pass validation (R1).
 */
export const taskSpecSchema = {
  type: "object",
  additionalProperties: false,
  required: ["task", "version", "params", "series", "sheets"],
  properties: {
    task: { type: "string", minLength: 1, maxLength: 120 },
    version: { type: "integer", const: 1 },
    params: {
      type: "object",
      additionalProperties: false,
      required: ["countries", "from", "to"],
      properties: {
        countries: {
          type: "array",
          minItems: 1,
          items: {
            type: "string",
            pattern: "^(?:[A-Z]{3}|\\d{3})$"
          }
        },
        from: {
          anyOf: [
            { type: "integer", minimum: 1900, maximum: 2100 },
            { type: "string", pattern: "^\\d{4}(?:-\\d{2}-\\d{2})?$" }
          ]
        },
        to: {
          anyOf: [
            { type: "string", const: "latest" },
            { type: "integer", minimum: 1900, maximum: 2100 },
            { type: "string", pattern: "^\\d{4}(?:-\\d{2}-\\d{2})?$" }
          ]
        }
      }
    },
    series: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "source", "code"],
        properties: {
          id: { type: "string", minLength: 1, pattern: "^[a-zA-Z0-9_-]+$" },
          source: { type: "string", minLength: 1 },
          provider: { type: "string", minLength: 1 },
          code: { type: "string", minLength: 1 }
        }
      }
    },
    transforms: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "op", "input"],
        properties: {
          id: { type: "string", minLength: 1, pattern: "^[a-zA-Z0-9_-]+$" },
          op: { type: "string", enum: [...ALLOWLISTED_TRANSFORMS] },
          input: {
            anyOf: [
              { type: "string", minLength: 1 },
              { type: "array", minItems: 1, items: { type: "string", minLength: 1 } }
            ]
          },
          by: { type: "string", enum: ["geo", "period"] },
          alignment: { type: "string", enum: ["mean", "sum", "last"] },
          on_series_break: { type: "string", enum: ["refuse", "split", "allow"] },
          base_period: { type: "string", pattern: "^\\d{4}(?:-\\d{2}-\\d{2})?$" },
          target_currency: { type: "string", pattern: "^[A-Z]{3}$" },
          fx_series: { type: "string", minLength: 1 }
        }
      }
    },
    sheets: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 31 },
          layout: { type: "string", enum: ["summary", "data"] },
          formulas: { type: "string", enum: ["live", "cached"] },
          tables: {
            type: "array",
            minItems: 1,
            items: { type: "string", minLength: 1 }
          },
          shape: { type: "string", enum: ["long", "wide"] }
        }
      }
    },
    charts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["sheet", "type", "series"],
        properties: {
          sheet: { type: "string", minLength: 1 },
          type: { type: "string", enum: ["line", "bar", "column"] },
          series: {
            type: "array",
            minItems: 1,
            items: { type: "string", minLength: 1 }
          }
        }
      }
    },
    refresh: {
      type: "object",
      additionalProperties: false,
      properties: {
        schedule: { type: "string", enum: ["daily", "weekly", "monthly"] }
      }
    }
  }
} as const;
