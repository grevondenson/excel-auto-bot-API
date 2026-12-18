import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: [
            "packages/*/test/**/*.test.ts",
            "packages/connectors/*/test/**/*.test.ts",
            "apps/*/test/**/*.test.ts"
          ],
          exclude: ["**/*.contract.test.ts", "**/*.golden.test.ts"]
        }
      },
      {
        test: {
          name: "contract",
          include: ["packages/connectors/*/test/**/*.contract.test.ts"]
        }
      },
      {
        test: {
          name: "golden",
          include: ["packages/renderer/test/**/*.golden.test.ts"]
        }
      }
    ]
  }
});
