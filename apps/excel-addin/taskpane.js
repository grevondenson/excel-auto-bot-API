/* global Office, document */

import { supportsCustomFunctions } from "./support.js";

await Office.onReady();

const status = document.querySelector("#support-status");
if (supportsCustomFunctions(Office.context.requirements)) {
  status.textContent =
    "Custom functions are supported. Try =AUTOSHEET.HELLO() in a cell.";
} else {
  status.textContent =
    "Custom functions are unavailable in this Excel environment. AutoSheet requires CustomFunctionsRuntime 1.1.";
}
