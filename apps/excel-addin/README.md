# AutoSheet Excel custom-function spike

This minimal add-in registers `=AUTOSHEET.HELLO()` and reports whether the
current Excel host supports `CustomFunctionsRuntime` 1.1. It does not read or
write workbook cells or connect to AutoSheet services.

## Run locally

1. Install and trust the local Office development certificate:

   ```sh
   npx office-addin-dev-certs install
   ```

2. Start the local server and sideload the manifest. Choose the host:

   Excel on the web:
   ```powershell
   npm run debug --workspace @autosheet/excel-addin
   ```

   Excel desktop on Windows:
   ```powershell
   npm run debug:desktop --workspace @autosheet/excel-addin
   ```

3. In a workbook, enter `=AUTOSHEET.HELLO()`. The add-in's **Support status**
   ribbon button opens the task pane with the host's runtime support result.
4. Stop the debugging session with:

   ```sh
   npm run stop --workspace @autosheet/excel-addin
   ```

The local server serves only the add-in's declared static assets over HTTPS on
`localhost:3000`. The development certificate is generated and trusted by the
Microsoft Office Add-in development certificate tool.

## Compatibility and verification

The task pane uses `Office.context.requirements.isSetSupported` to check
`CustomFunctionsRuntime` 1.1. Unsupported hosts are told that the function is
unavailable; they are not given a success-shaped fallback. Custom functions
are not supported in Excel on iPad. See Microsoft's
[custom functions overview](https://learn.microsoft.com/en-us/office/dev/add-ins/excel/custom-functions-overview),
[requirement-set matrix](https://learn.microsoft.com/en-us/javascript/api/requirement-sets/excel/custom-functions-requirement-sets?view=word-js-preview),
and [requirement support API](https://learn.microsoft.com/en-us/javascript/api/office/office.requirementsetsupport?view=common-js-preview).

Unit tests exercise the support check. Real Excel verification on web and
desktop remains outstanding; this spike is `unverified-in-excel` until a human
tests both hosts.
