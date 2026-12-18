import type { LicenseStatus } from "@autosheet/model";

export interface ConnectorManifest {
  id: string;
  name: string;
  baseUrl: string;
  allowedHosts: readonly string[];
  authType: "none" | "platform_key" | "byok";
  rateLimit: {
    requestsPerSecond: number;
    burst: number;
  };
  licenseUrl: string;
  license_status: LicenseStatus;
  redistribution_policy: string;
  attributionText: string;
  updateCadence: string;
  cacheTtlMs: number;
  supportedDimensions: readonly string[];
  canarySeries: {
    id: string;
    code: string;
    countries: readonly string[];
    from: number;
    to: number;
  };
}

export const worldBankManifest: ConnectorManifest = {
  id: "worldbank",
  name: "World Bank Indicators",
  baseUrl: "https://api.worldbank.org/v2",
  allowedHosts: ["api.worldbank.org"],
  authType: "none",
  rateLimit: {
    requestsPerSecond: 5,
    burst: 10
  },
  licenseUrl: "https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets",
  license_status: "stated",
  redistribution_policy:
    "CC BY 4.0 for World Bank-produced datasets; third-party datasets may carry separate restrictions.",
  attributionText: "Source: World Bank Open Data (CC BY 4.0).",
  updateCadence: "Annual / Quarterly",
  cacheTtlMs: 24 * 60 * 60 * 1000,
  supportedDimensions: ["geo", "period"],
  canarySeries: {
    id: "worldbank:NY.GDP.MKTP.KD.ZG",
    code: "NY.GDP.MKTP.KD.ZG",
    countries: ["KEN", "NGA", "GHA"],
    from: 2020,
    to: 2023
  }
};
