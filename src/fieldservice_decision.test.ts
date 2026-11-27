import test from "node:test";
import assert from "node:assert/strict";
import { shouldFollowUp } from "./fieldservice_workflow.ts";

test("an unfinished work order with no OCR text needs technician follow-up", () => {
  assert.equal(shouldFollowUp("in_progress", "  "), true);
  assert.equal(shouldFollowUp("complete", "  "), false);
  assert.equal(shouldFollowUp("in_progress", "pump replaced"), false);
});
