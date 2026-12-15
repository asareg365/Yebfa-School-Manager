import fs from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
} from "firebase/firestore";

const projectId = "demo-yebfa-school-manager";
const rules = fs.readFileSync("firestore.rules", "utf8");
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules },
});

const schoolAAdmin = testEnv.authenticatedContext("admin-a").firestore();
const schoolATeacher = testEnv.authenticatedContext("teacher-a").firestore();
const schoolBAdmin = testEnv.authenticatedContext("admin-b").firestore();
const unauthenticated = testEnv.unauthenticatedContext().firestore();

async function seed() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users/admin-a"), { role: "administrator", tenantId: "school-a" });
    await setDoc(doc(db, "users/teacher-a"), { role: "teacher", tenantId: "school-a" });
    await setDoc(doc(db, "users/admin-b"), { role: "administrator", tenantId: "school-b" });
    await setDoc(doc(db, "institutions/school-a"), { tenantId: "school-a", schoolCode: "SCA", ownerUid: "admin-a" });
    await setDoc(doc(db, "institutions/school-b"), { tenantId: "school-b", schoolCode: "SCB", ownerUid: "admin-b" });
    await setDoc(doc(db, "counters/SCA_students"), { shortCode: "SCA", nextNumber: 4 });
    await setDoc(doc(db, "counters/SCB_students"), { shortCode: "SCB", nextNumber: 7 });

    await setDoc(doc(db, "students/student-b"), { tenantId: "school-b", firstName: "Private" });
    await setDoc(doc(db, "attendance/attendance-b"), { tenantId: "school-b", present: true });
    await setDoc(doc(db, "exam_records/exam-b"), { tenantId: "school-b", score: 90 });
    await setDoc(doc(db, "staff/staff-b"), { tenantId: "school-b", firstName: "Private" });
    await setDoc(doc(db, "parents/parent-b"), { tenantId: "school-b", firstName: "Private" });
    await setDoc(doc(db, "student_parents/link-b"), { tenantId: "school-b", parentId: "parent-b" });
    await setDoc(doc(db, "admissions/admission-b"), { tenantId: "school-b", applicantName: "Private" });
    await setDoc(doc(db, "classes/class-b"), { tenantId: "school-b", name: "B Class" });
    await setDoc(doc(db, "payroll_records/payroll-b"), { tenantId: "school-b", amount: 100 });
    await setDoc(doc(db, "inventory/item-b"), { tenantId: "school-b", name: "B Item" });
    await setDoc(doc(db, "invoices/invoice-b"), { tenantId: "school-b", amountDue: 100 });

    await setDoc(doc(db, "students/student-a"), { tenantId: "school-a", firstName: "Local" });
    await setDoc(doc(db, "attendance/attendance-a"), { tenantId: "school-a", present: true });
  });
}

try {
  await seed();

  // A school administrator must not read another school's student record.
  await assertFails(getDoc(doc(schoolAAdmin, "students/student-b")));
  // Cross-tenant creation and tenant reassignment are rejected.
  await assertFails(setDoc(doc(schoolAAdmin, "students/forged"), { tenantId: "school-b" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "students/student-a"), { tenantId: "school-b" }));
  // Same-tenant administration remains functional.
  await assertSucceeds(setDoc(doc(schoolAAdmin, "students/student-a2"), { tenantId: "school-a" }));

  // Teachers can work within their own tenant, not across tenants.
  await assertFails(setDoc(doc(schoolATeacher, "students/teacher-forged"), { tenantId: "school-b" }));
  await assertSucceeds(setDoc(doc(schoolATeacher, "attendance/attendance-a2"), { tenantId: "school-a", present: true }));
  await assertFails(setDoc(doc(schoolATeacher, "attendance/attendance-forged"), { tenantId: "school-b" }));
  await assertFails(updateDoc(doc(schoolATeacher, "attendance/attendance-a"), { tenantId: "school-b" }));
  await assertFails(setDoc(doc(schoolATeacher, "exam_records/exam-forged"), { tenantId: "school-b", score: 1 }));

  // Administrative collections must preserve tenant ownership on writes.
  await assertFails(updateDoc(doc(schoolAAdmin, "staff/staff-b"), { firstName: "Changed" }));
  await assertFails(setDoc(doc(schoolAAdmin, "staff/staff-forged"), { tenantId: "school-b" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "parents/parent-b"), { firstName: "Changed" }));
  await assertFails(setDoc(doc(schoolAAdmin, "student_parents/link-forged"), { tenantId: "school-b", parentId: "x" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "admissions/admission-b"), { applicantName: "Changed" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "classes/class-b"), { tenantId: "school-a" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "payroll_records/payroll-b"), { tenantId: "school-a" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "inventory/item-b"), { tenantId: "school-a" }));
  await assertFails(updateDoc(doc(schoolAAdmin, "invoices/invoice-b"), { tenantId: "school-a" }));

  // Unauthenticated clients cannot read tenant records.
  await assertFails(getDoc(doc(unauthenticated, "students/student-a")));
  await assertFails(getDoc(doc(schoolAAdmin, "counters/SCB_students")));
  await assertFails(updateDoc(doc(schoolAAdmin, "counters/SCA_students"), { shortCode: "SCB", nextNumber: 99 }));
  await assertSucceeds(updateDoc(doc(schoolAAdmin, "counters/SCA_students"), { nextNumber: 5 }));

  console.log("Firestore tenant-isolation tests passed.");
} finally {
  await testEnv.cleanup();
}
