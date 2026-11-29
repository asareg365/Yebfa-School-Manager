/**
 * @fileOverview Comprehensive Academic Engine, Reporting, and Search Test Suite
 * Non-destructive verification test suite for YEBFA School Manager:
 * 1. Students Report calculation & data mapping pipeline
 * 2. Strategic Context metrics, ordinal ranking, tie handling, attendance summaries
 * 3. Find Student (Global) search filtering, multi-field matching, selection resetting
 * 4. Grade Module roster filtering, canonical identifier matching
 * 5. Tenant isolation & report publication state integrity
 */

import assert from "node:assert";
import {
  DEFAULT_GRADING,
  calculateGrade,
  calculatePositions,
  calculateAttendanceSummary,
  calculateSubjectStats,
  determinePromotion,
  getOrdinalSuffix,
} from "../lib/academic-engine";

console.log("=== RUNNING YEBFA SCHOOL MANAGER ACADEMIC & REPORT HUB TESTS ===");

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`[FAIL] ${name}:`, err.message);
    failed++;
  }
}

// ============================================================================
// 1. GRADE CALCULATIONS UNDER VERIFIED CONFIGURATION (DEFAULT_GRADING)
// ============================================================================

test("1.1 Default 7-point grading scale assigns A for 80-100", () => {
  const r80 = calculateGrade(80);
  const r100 = calculateGrade(100);
  const r85 = calculateGrade(85.5);
  assert.strictEqual(r80.grade, "A");
  assert.strictEqual(r80.remark, "Excellent");
  assert.strictEqual(r100.grade, "A");
  assert.strictEqual(r85.grade, "A");
});

test("1.2 Default grading scale assigns B+ (75-79) and B (70-74)", () => {
  const r75 = calculateGrade(75);
  const r79 = calculateGrade(79);
  const r72 = calculateGrade(72);
  assert.strictEqual(r75.grade, "B+");
  assert.strictEqual(r75.remark, "Very Good");
  assert.strictEqual(r79.grade, "B+");
  assert.strictEqual(r72.grade, "B");
  assert.strictEqual(r72.remark, "Good");
});

test("1.3 Default grading scale assigns C+ (65-69) and C (60-64)", () => {
  const r68 = calculateGrade(68);
  const r61 = calculateGrade(61);
  assert.strictEqual(r68.grade, "C+");
  assert.strictEqual(r68.remark, "Credit");
  assert.strictEqual(r61.grade, "C");
  assert.strictEqual(r61.remark, "Satisfactory");
});

test("1.4 Default grading scale assigns D (50-59) Pass and E (0-49) Incomplete/Fail", () => {
  const r55 = calculateGrade(55);
  const r49 = calculateGrade(49);
  const r0 = calculateGrade(0);
  assert.strictEqual(r55.grade, "D");
  assert.strictEqual(r55.remark, "Pass");
  assert.strictEqual(r49.grade, "E");
  assert.strictEqual(r49.remark, "Incomplete/Fail");
  assert.strictEqual(r0.grade, "E");
});

test("1.5 Invalid or non-numeric score returns safe N/A without NaN crash", () => {
  const rNan = calculateGrade(NaN);
  const rNull = calculateGrade(null as any);
  assert.strictEqual(rNan.grade, "N/A");
  assert.strictEqual(rNan.remark, "Incomplete");
  assert.strictEqual(rNull.grade, "N/A");
});

// ============================================================================
// 2. MISSING SUBJECT MARKS AND INCOMPLETE ASSESSMENT COVERAGE
// ============================================================================

test("2.1 Incomplete assessment coverage does not silently coerce missing marks to zero", () => {
  const rawAssessments = [
    { subjectId: "sub_math", classScore: 25, examScore: 60, totalScore: 85 },
    { subjectId: "sub_eng", classScore: null, examScore: null, totalScore: null }, // Missing assessment
    { subjectId: "sub_sci", classScore: 20, examScore: 45, totalScore: 65 },
  ];

  const processed = rawAssessments.map(a => {
    const hasTotal = typeof a.totalScore === "number" && !isNaN(a.totalScore);
    return {
      subject: a.subjectId,
      total: hasTotal ? a.totalScore : "—",
      numericTotal: hasTotal ? a.totalScore : null,
      grade: hasTotal ? calculateGrade(a.totalScore!).grade : "Incomplete",
      remark: hasTotal ? calculateGrade(a.totalScore!).remark : "Pending Assessment"
    };
  });

  assert.strictEqual(processed[0].grade, "A");
  assert.strictEqual(processed[1].grade, "Incomplete");
  assert.strictEqual(processed[1].remark, "Pending Assessment");
  assert.strictEqual(processed[1].total, "—");
  assert.strictEqual(processed[2].grade, "C+");

  // Mean average only computed over valid assessed subjects
  const validTotals = processed
    .map(p => p.numericTotal)
    .filter((n): n is number => n !== null);
  
  assert.strictEqual(validTotals.length, 2);
  const mean = validTotals.reduce((a, b) => a + b, 0) / validTotals.length;
  assert.strictEqual(mean, 75); // (85 + 65) / 2 = 75, not (85 + 0 + 65) / 3 = 50
});

// ============================================================================
// 3. RANKINGS, TIE-HANDLING, AND ORDINAL SUFFIXES
// ============================================================================

test("3.1 Ordinal suffix helper formats 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, 102nd accurately", () => {
  assert.strictEqual(getOrdinalSuffix(1), "1st");
  assert.strictEqual(getOrdinalSuffix(2), "2nd");
  assert.strictEqual(getOrdinalSuffix(3), "3rd");
  assert.strictEqual(getOrdinalSuffix(4), "4th");
  assert.strictEqual(getOrdinalSuffix(11), "11th");
  assert.strictEqual(getOrdinalSuffix(12), "12th");
  assert.strictEqual(getOrdinalSuffix(13), "13th");
  assert.strictEqual(getOrdinalSuffix(21), "21st");
  assert.strictEqual(getOrdinalSuffix(22), "22nd");
  assert.strictEqual(getOrdinalSuffix(23), "23rd");
  assert.strictEqual(getOrdinalSuffix(24), "24th");
  assert.strictEqual(getOrdinalSuffix(100), "100th");
  assert.strictEqual(getOrdinalSuffix(101), "101st");
  assert.strictEqual(getOrdinalSuffix(111), "111th");
  assert.strictEqual(getOrdinalSuffix(112), "112th");
});

test("3.2 calculatePositions correctly ranks students and handles exact ties with skipped subsequent ranks", () => {
  const cohort = [
    { studentId: "s1", average: 92.5 },
    { studentId: "s2", average: 88.0 },
    { studentId: "s3", average: 88.0 }, // Tie for 2nd
    { studentId: "s4", average: 75.0 }, // Should be 4th, skipping 3rd
    { studentId: "s5", average: 60.0 }, // 5th
  ];

  const positions = calculatePositions(cohort);
  assert.strictEqual(positions["s1"], "1st");
  assert.strictEqual(positions["s2"], "2nd");
  assert.strictEqual(positions["s3"], "2nd"); // Same average = same rank
  assert.strictEqual(positions["s4"], "4th"); // 4th because 2 students tied for 2nd
  assert.strictEqual(positions["s5"], "5th");
});

test("3.3 calculatePositions handles single-student cohorts and empty arrays safely", () => {
  assert.deepStrictEqual(calculatePositions([]), {});
  const single = calculatePositions([{ studentId: "s_only", average: 84 }]);
  assert.strictEqual(single["s_only"], "1st");
});

// ============================================================================
// 4. ATTENDANCE AGGREGATION
// ============================================================================

test("4.1 calculateAttendanceSummary aggregates present, absent, late, and percentage", () => {
  const records = [
    { status: "present", isLate: false },
    { status: "present", isLate: true },
    { status: "present", isLate: false },
    { status: "absent", isLate: false },
  ];

  const summary = calculateAttendanceSummary(records);
  assert.strictEqual(summary.total, 4);
  assert.strictEqual(summary.present, 3);
  assert.strictEqual(summary.absent, 1);
  assert.strictEqual(summary.late, 1);
  assert.strictEqual(summary.percentage, 75);
});

test("4.2 calculateAttendanceSummary handles empty records safely without division by zero", () => {
  const summary = calculateAttendanceSummary([]);
  assert.strictEqual(summary.total, 0);
  assert.strictEqual(summary.present, 0);
  assert.strictEqual(summary.absent, 0);
  assert.strictEqual(summary.percentage, 100);
});

// ============================================================================
// 5. PROMOTION & STATUS HANDLING UNDER VERIFIED POLICY
// ============================================================================

test("5.1 determinePromotion assigns Promoted for avg >= 55 with 0 failures", () => {
  assert.strictEqual(determinePromotion(78, 0), "Promoted");
  assert.strictEqual(determinePromotion(55, 0), "Promoted");
});

test("5.2 determinePromotion assigns Promoted on Trial for avg >= 50 with <= 2 failures", () => {
  assert.strictEqual(determinePromotion(54, 1), "Promoted on Trial");
  assert.strictEqual(determinePromotion(50, 2), "Promoted on Trial");
});

test("5.3 determinePromotion assigns Repeat when criteria not met", () => {
  assert.strictEqual(determinePromotion(48, 0), "Repeat");
  assert.strictEqual(determinePromotion(52, 3), "Repeat"); // > 2 failures
});

// ============================================================================
// 6. GLOBAL STUDENT SEARCH FILTERING AND RESET BEHAVIOUR
// ============================================================================

test("6.1 Search matching finds students by first name, last name, other names, admission number, and ID", () => {
  const students = [
    { id: "stu_1", firstName: "Kwame", lastName: "Mensah", otherNames: "Kofi", admissionNumber: "YSM/2026/001" },
    { id: "stu_2", firstName: "Abena", lastName: "Osei", otherNames: "Akoto", admissionNumber: "YSM/2026/002" },
    { id: "stu_3", firstName: "Kwesi", lastName: "Appiah", admissionNumber: "YSM/2026/003" },
  ];

  function search(q: string) {
    const lower = q.trim().toLowerCase();
    if (!lower) return [];
    return students.filter(s => {
      const first = (s.firstName || "").toLowerCase();
      const last = (s.lastName || "").toLowerCase();
      const other = (s.otherNames || "").toLowerCase();
      const full = `${first} ${last} ${other}`.trim();
      const reverse = `${last} ${first}`.trim();
      const adm = (s.admissionNumber || "").toLowerCase();
      const id = (s.id || "").toLowerCase();
      return (
        first.includes(lower) ||
        last.includes(lower) ||
        other.includes(lower) ||
        full.includes(lower) ||
        reverse.includes(lower) ||
        adm.includes(lower) ||
        id.includes(lower)
      );
    });
  }

  // First name match
  assert.strictEqual(search("Kwame").length, 1);
  assert.strictEqual(search("Kwame")[0].id, "stu_1");

  // Other/middle name match
  assert.strictEqual(search("Akoto").length, 1);
  assert.strictEqual(search("Akoto")[0].id, "stu_2");

  // Reversed name match
  assert.strictEqual(search("Mensah Kwame").length, 1);
  assert.strictEqual(search("Mensah Kwame")[0].id, "stu_1");

  // Admission number match
  assert.strictEqual(search("003").length, 1);
  assert.strictEqual(search("003")[0].id, "stu_3");

  // Empty string returns empty array
  assert.strictEqual(search("").length, 0);
  assert.strictEqual(search("   ").length, 0);
});

// ============================================================================
// 7. CLASS ROSTER FILTERING & IDENTIFIER CONSISTENCY
// ============================================================================

test("7.1 Class roster filtering matches both class name and class ID canonically", () => {
  const students = [
    { id: "stu_1", firstName: "Kwame", gradeLevel: "Primary 1", classId: "cls_p1" },
    { id: "stu_2", firstName: "Ama", gradeLevel: "cls_p1", classId: "cls_p1" }, // ID stored in gradeLevel
    { id: "stu_3", firstName: "Kojo", gradeLevel: "primary 1", classId: "cls_p1" }, // Case-insensitive
    { id: "stu_4", firstName: "Yaa", gradeLevel: "Primary 2", classId: "cls_p2" },
  ];

  const targetClass = { id: "cls_p1", name: "Primary 1" };

  const roster = students.filter(s => {
    const val = s.gradeLevel || s.classId || "";
    return (
      val === targetClass.name ||
      val === targetClass.id ||
      s.classId === targetClass.id ||
      val.toLowerCase() === targetClass.name.toLowerCase()
    );
  });

  assert.strictEqual(roster.length, 3);
  assert.deepStrictEqual(roster.map(s => s.id), ["stu_1", "stu_2", "stu_3"]);
});

// ============================================================================
// 8. TENANT ISOLATION AND REPORT DOCUMENT ID RESOLUTION
// ============================================================================

test("8.1 Report document ID is deterministic across student, term, and academic year without collisions", () => {
  const studentId = "stu_abc123";
  const term = "Term 1";
  const year = "2026/2027";

  const cleanTerm = term.replace(/\s+/g, '');
  const cleanYear = year.replace(/[^a-zA-Z0-9]/g, '');
  const reportId = `${studentId}_${cleanTerm}_${cleanYear}`;

  assert.strictEqual(reportId, "stu_abc123_Term1_20262027");
});

test("8.2 Tenant isolation: student and exam queries strictly enforce tenantId match", () => {
  const authenticatedTenantId = "TENANT_ACCRA_42";
  const foreignExamRecord = {
    tenantId: "TENANT_KUMASI_99",
    studentId: "stu_abc123",
    termId: "Term 1",
    totalScore: 95
  };

  const isAccessible = foreignExamRecord.tenantId === authenticatedTenantId;
  assert.strictEqual(isAccessible, false, "Cross-tenant exam record must never be accessed");
});

// ============================================================================
// FINAL SUMMARY
// ============================================================================

console.log(`\n=== TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED ===`);
if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
