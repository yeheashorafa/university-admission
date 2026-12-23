import test from "node:test";
import assert from "node:assert/strict";
import { normalizeHeadApplication } from "../src/services/department-head.service";
import { mapBackendApplicationToWorkflowApplication } from "../src/features/admin/applications/data/applications-workflow.data";

// What the pages show: the normalized object goes through the workflow mapper before it is rendered.
const shown = (raw: Record<string, unknown>) =>
  mapBackendApplicationToWorkflowApplication(normalizeHeadApplication(raw) as unknown as Record<string, unknown>);

test("a list row keeps the average, national ID and record status", () => {
  const row = {
    id: 1,
    average: "95.00",
    secondary_record_status: "unconfirmed",
    national_id: "000000000",
    user: { name: "qa-student" },
  };
  const head = normalizeHeadApplication(row);

  assert.equal(head.average, "95.00");
  assert.equal(head.secondary_record_status, "unconfirmed");
  assert.equal(head.nationalId, "000000000");
  assert.equal(shown(row).average, "95%");
  assert.equal(shown(row).secondaryRecordStatus, "unconfirmed");
});

test("a details response gives the national ID from the applicant's personal information", () => {
  const detail = {
    id: 1,
    average: "95.00",
    secondary_record_status: "confirmed",
    applicant: { name: "qa-student", personal_information: { national_id: "000000000" } },
    secondary_school_record: { average: "95.00", verification_status: "confirmed" },
  };

  assert.equal(normalizeHeadApplication(detail).nationalId, "000000000");
  assert.equal(shown(detail).nationalId, "000000000");
});

test("a response without these fields does not break", () => {
  for (const raw of [{ id: 1 }, { id: 2, applicant: { personal_information: null } }]) {
    const head = normalizeHeadApplication(raw);

    assert.equal(head.average, undefined);
    assert.equal(head.secondary_record_status, undefined);
    assert.equal(head.nationalId, "—");
    assert.equal(shown(raw).average, "—");
    assert.equal(shown(raw).secondaryRecordStatus, undefined);
  }
});
