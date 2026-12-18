import type { LicenseStatus } from "@autosheet/model";

export type FrankfurterProviderKey = "CBK" | "CBN" | "BOG";

export interface FrankfurterProviderConfig {
  key: FrankfurterProviderKey;
  apiKey: string;
  name: string;
  countryIso3: "KEN" | "NGA" | "GHA";
  pivotCurrency: "KES" | "NGN" | "GHS";
  rateType: string;
  dataUrl: string;
  termsUrl: string | null;
  license_status: LicenseStatus;
  startDate: string;
  currencies: readonly string[];
}

export const FRANKFURTER_PROVIDERS: Record<
  FrankfurterProviderKey,
  FrankfurterProviderConfig
> = {
  CBK: {
    key: "CBK",
    apiKey: "cbk",
    name: "Central Bank of Kenya",
    countryIso3: "KEN",
    pivotCurrency: "KES",
    // R8: Label Kenya's rate "indicative" and nothing more precise.
    rateType: "indicative",
    dataUrl: "https://www.centralbank.go.ke/forex/",
    termsUrl: null,
    license_status: "unstated",
    startDate: "2003-09-12",
    currencies: [
      "AED", "AUD", "BIF", "CAD", "CHF", "CNY", "DKK", "EUR", "GBP", "HKD",
      "INR", "JPY", "KES", "NOK", "RWF", "SAR", "SEK", "SGD", "TZS", "UGX",
      "USD", "ZAR"
    ]
  },
  CBN: {
    key: "CBN",
    apiKey: "cbn",
    name: "Central Bank of Nigeria",
    countryIso3: "NGA",
    pivotCurrency: "NGN",
    rateType: "official exchange rate",
    dataUrl: "https://www.cbn.gov.ng/rates/exchratebycurrency.asp",
    termsUrl: "https://www.cbn.gov.ng/Legal.html",
    license_status: "stated",
    startDate: "2001-12-11",
    currencies: [
      "AED", "CHF", "CNY", "DKK", "EUR", "GBP", "JPY", "NGN", "SAR", "USD",
      "XDR", "XOF", "ZAR"
    ]
  },
  BOG: {
    key: "BOG",
    apiKey: "bog",
    name: "Bank of Ghana",
    countryIso3: "GHA",
    pivotCurrency: "GHS",
    rateType: "interbank middle rate",
    dataUrl: "https://www.bog.gov.gh/treasury-and-the-markets/historical-interbank-fx-rates/",
    termsUrl: "https://www.bog.gov.gh/legal/",
    license_status: "stated",
    startDate: "1996-01-02",
    currencies: [
      "AUD", "CAD", "CHF", "CNY", "DKK", "EUR", "GBP", "GHC", "GHS", "GMD",
      "JPY", "MRO", "NGN", "NOK", "NZD", "SEK", "SLE", "SLL", "USD", "XOF",
      "ZAR"
    ]
  }
};

export const frankfurterManifest = {
  id: "frankfurter",
  name: "Frankfurter FX (Central Bank Providers)",
  baseUrl: "https://api.frankfurter.dev/v2",
  allowedHosts: ["api.frankfurter.dev"] as readonly string[],
  authType: "none" as const,
  rateLimit: {
    requestsPerSecond: 5,
    burst: 10
  },
  licenseUrl: "https://frankfurter.dev/license",
  license_status: "stated" as LicenseStatus,
  redistribution_policy:
    "Frankfurter code is MIT. Rates belong to source central banks; per-provider terms apply (CBK terms are unstated).",
  attributionText: "Source: Central bank reference rates via Frankfurter v2.",
  updateCadence: "Daily",
  cacheTtlMs: 60 * 60 * 1000,
  supportedDimensions: ["provider", "geo", "period", "currency"] as readonly string[],
  providers: FRANKFURTER_PROVIDERS,
  canarySeries: {
    id: "frankfurter:BOG:USD/GHS",
    provider: "BOG" as FrankfurterProviderKey,
    base: "USD",
    quote: "GHS"
  }
};
