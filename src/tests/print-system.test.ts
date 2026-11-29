/**
 * @fileOverview Comprehensive Print Infrastructure & Module Regression Test Suite
 * Tests the centralized printService, GlobalPrintPortal registration, all 12 printable
 * document templates, CSS/layout isolation rules, and page-level wiring.
 *
 * NOTE: Browser globals (window, document) are mocked for Node/tsx execution.
 * Mocked tests validate application logic, state lifecycle, and HTML output;
 * they do NOT prove physical OS print-spooler rendering.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { printService, waitForImagesToLoad } from "../services/print/printService";
import { StudentReportPrintDoc, StudentReportPrintData } from "../components/print/documents/StudentReportPrintDoc";
import { InvoicePrintDoc, InvoiceLedgerPrintDoc } from "../components/print/documents/InvoicePrintDoc";
import { ReceiptPrintDoc } from "../components/print/documents/ReceiptPrintDoc";
import { PayslipPrintDoc } from "../components/print/documents/PayslipPrintDoc";
import { TimetablePrintDoc } from "../components/print/documents/TimetablePrintDoc";
import { IdCardsPrintDoc } from "../components/print/documents/IdCardsPrintDoc";
import { AnalyticsPrintDoc } from "../components/print/documents/AnalyticsPrintDoc";
import { LessonPackPrintDoc } from "../components/print/documents/LessonPackPrintDoc";
import { AttendancePrintDoc } from "../components/print/documents/AttendancePrintDoc";
import { ExamSheetPrintDoc } from "../components/print/documents/ExamSheetPrintDoc";
import { ProfitLossPrintDoc } from "../components/print/documents/ProfitLossPrintDoc";
import { calculateGrade } from "../lib/academic-engine";

console.log("=== RUNNING YEBFA SCHOOL MANAGER GLOBAL PRINT SYSTEM REGRESSION SUITE ===");

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`[FAIL] ${name}:`, err?.stack || err?.message || err);
    failed++;
  }
}

const mockInstitution = {
  name: "Yebfa Heritage Academy",
  schoolCode: "YHA",
  logoUrl: "https://example.com/school-logo.png",
  address: "Goaso, Ahafo Region, Ghana",
  location: "Goaso, Ahafo",
  phone: "+233 24 000 0000",
  email: "info@yebfaheritage.edu.gh",
  motto: "Wisdom, Integrity & Service",
  academicYear: "2026/2027",
  currentTerm: "Term 2",
};

function setupMockBrowser(options?: {
  portalMissing?: boolean;
  portalEmpty?: boolean;
  inIframe?: boolean;
  emitBeforePrint?: boolean;
  emitAfterPrintSync?: boolean;
  throwOnPrint?: Error;
}) {
  const listeners: Record<string, Array<{ fn: () => void; once?: boolean }>> = {};
  const bodyAttrs: Record<string, string> = {};
  let printCallCount = 0;

  const portalElement = options?.portalMissing
    ? null
    : {
        childElementCount: options?.portalEmpty ? 0 : 1,
        querySelectorAll: () => [],
      };

  const mockDoc: any = {
    title: "YEBFA Dashboard",
    body: {
      setAttribute: (k: string, v: string) => {
        bodyAttrs[k] = v;
      },
      removeAttribute: (k: string) => {
        delete bodyAttrs[k];
      },
      getAttribute: (k: string) => bodyAttrs[k] ?? null,
    },
    getElementById: (id: string) => (id === "global-print-portal" ? portalElement : null),
    fonts: { ready: Promise.resolve() },
  };

  const emit = (eventName: string) => {
    const list = listeners[eventName] || [];
    const remaining: Array<{ fn: () => void; once?: boolean }> = [];
    for (const entry of list) {
      entry.fn();
      if (!entry.once) remaining.push(entry);
    }
    listeners[eventName] = remaining;
  };

  const mockWindow: any = {
    requestAnimationFrame: (cb: () => void) => {
      cb();
      return 1;
    },
    addEventListener: (eventName: string, fn: () => void, opts?: { once?: boolean }) => {
      if (!listeners[eventName]) listeners[eventName] = [];
      listeners[eventName].push({ fn, once: opts?.once });
    },
    removeEventListener: (eventName: string, fn: () => void) => {
      listeners[eventName] = (listeners[eventName] || []).filter((e) => e.fn !== fn);
    },
    print: () => {
      printCallCount++;
      if (options?.throwOnPrint) throw options.throwOnPrint;
      if (options?.emitBeforePrint !== false) {
        emit("beforeprint");
      }
      if (options?.emitAfterPrintSync) {
        emit("afterprint");
      }
    },
  };

  mockWindow.self = mockWindow;
  mockWindow.top = options?.inIframe ? { different: true } : mockWindow;

  (globalThis as any).window = mockWindow;
  (globalThis as any).document = mockDoc;

  return {
    bodyAttrs,
    mockDoc,
    emit,
    getPrintCallCount: () => printCallCount,
    teardown: () => {
      printService.clearActiveJob();
      delete (globalThis as any).window;
      delete (globalThis as any).document;
    },
  };
}

async function runTests() {
  // -------------------------------------------------------------------------
  // 1. PRINT SERVICE CORE EXECUTION & GUARDS
  // -------------------------------------------------------------------------
  await test("1. Non-browser environment returns status 'unavailable' safely", async () => {
    delete (globalThis as any).window;
    delete (globalThis as any).document;
    const res = await printService.printDocument({
      type: "report-card",
      title: "Test",
      data: { ok: true },
    });
    assert.strictEqual(res.status, "unavailable");
  });

  await test("2. Missing document type or data throws explicit error", async () => {
    const env = setupMockBrowser();
    try {
      await assert.rejects(
        () => printService.printDocument({ type: "report-card", title: "Empty", data: null as any }),
        /missing document type or report data/i
      );
      assert.strictEqual(printService.isJobInProgress(), false);
    } finally {
      env.teardown();
    }
  });

  await test("3. Missing #global-print-portal throws explicit error and cleans up body attributes", async () => {
    const env = setupMockBrowser({ portalMissing: true });
    try {
      await assert.rejects(
        () => printService.printDocument({ type: "report-card", title: "Test", data: { test: 1 } }),
        /failed to render/i
      );
      assert.strictEqual(env.bodyAttrs["data-printing"], undefined);
      assert.strictEqual(printService.isJobInProgress(), false);
      assert.strictEqual(printService.getActiveJob(), null);
    } finally {
      env.teardown();
    }
  });

  await test("4. Empty #global-print-portal throws explicit error without invoking window.print", async () => {
    const env = setupMockBrowser({ portalEmpty: true });
    try {
      await assert.rejects(
        () => printService.printDocument({ type: "invoice", title: "Inv", data: { test: 1 } }),
        /failed to render/i
      );
      assert.strictEqual(env.getPrintCallCount(), 0);
      assert.strictEqual(printService.isJobInProgress(), false);
    } finally {
      env.teardown();
    }
  });

  await test("5. Successful print lifecycle mounts job, sets title/data-printing, prints, and cleans up on afterprint", async () => {
    const env = setupMockBrowser({ emitAfterPrintSync: true });
    const observedJobTypes: Array<string | null> = [];
    const unsubscribe = printService.subscribe((job) => {
      observedJobTypes.push(job ? job.type : null);
    });

    try {
      const res = await printService.printDocument({
        type: "report-card",
        title: "Kwame_Boateng_Report_Card",
        data: { sample: true },
      });

      assert.strictEqual(res.status, "printed");
      assert.ok(res.jobId?.startsWith("print_"));
      assert.strictEqual(env.getPrintCallCount(), 1);
      assert.ok(observedJobTypes.includes("report-card"));
      assert.strictEqual(observedJobTypes[observedJobTypes.length - 1], null);
      assert.strictEqual(env.mockDoc.title, "YEBFA Dashboard");
      assert.strictEqual(env.bodyAttrs["data-printing"], undefined);
      assert.strictEqual(env.bodyAttrs["data-print-type"], undefined);
      assert.strictEqual(printService.isJobInProgress(), false);
    } finally {
      unsubscribe();
      env.teardown();
    }
  });

  await test("6. Duplicate concurrent print guard blocks re-entrant printDocument calls", async () => {
    const env = setupMockBrowser({ emitAfterPrintSync: false });
    try {
      const firstPromise = printService.printDocument({
        type: "report-card",
        title: "First Job",
        data: { id: 1 },
      });

      // Immediately dispatch a second job while first is awaiting frames/afterprint
      const secondRes = await printService.printDocument({
        type: "invoice",
        title: "Second Job",
        data: { id: 2 },
      });
      assert.strictEqual(secondRes.status, "blocked");

      const firstRes = await firstPromise;
      assert.strictEqual(firstRes.status, "printed");
      assert.strictEqual(env.getPrintCallCount(), 1);
    } finally {
      env.teardown();
    }
  });

  await test("7. Sandboxed iframe silent print suppression returns status 'blocked'", async () => {
    const env = setupMockBrowser({ inIframe: true, emitBeforePrint: false, emitAfterPrintSync: false });
    try {
      const res = await printService.printDocument({
        type: "report-card",
        title: "Iframe Test",
        data: { id: 99 },
      });
      assert.strictEqual(res.status, "blocked");
      assert.strictEqual(env.getPrintCallCount(), 1);
    } finally {
      env.teardown();
    }
  });

  await test("8. window.print() exception restores state and rethrows", async () => {
    const env = setupMockBrowser({ throwOnPrint: new Error("Printer spooler crashed") });
    try {
      await assert.rejects(
        () => printService.printDocument({ type: "receipt", title: "Fail", data: { ok: 1 } }),
        /Printer spooler crashed/
      );
      assert.strictEqual(printService.isJobInProgress(), false);
      assert.strictEqual(printService.getActiveJob(), null);
      assert.strictEqual(env.bodyAttrs["data-printing"], undefined);
    } finally {
      env.teardown();
    }
  });

  await test("9. waitForImagesToLoad resolves when images complete or error within timeout", async () => {
    const env = setupMockBrowser();
    try {
      const listeners: Record<string, () => void> = {};
      const mockImgPending = {
        complete: false,
        addEventListener: (ev: string, fn: () => void) => {
          listeners[ev] = fn;
        },
        removeEventListener: () => {},
      };
      const mockRoot = {
        querySelectorAll: () => [
          { complete: true, decode: () => Promise.resolve() },
          mockImgPending,
        ],
      } as unknown as ParentNode;

      setTimeout(() => listeners.error?.(), 15);
      await waitForImagesToLoad(mockRoot, 500);
      assert.ok(true);
    } finally {
      env.teardown();
    }
  });

  // -------------------------------------------------------------------------
  // 2. STUDENT REPORT DOCUMENT RENDERING & INTEGRITY
  // -------------------------------------------------------------------------
  await test("10. StudentReportPrintDoc renders school identity, student details, marks, grades, attendance, remarks, and signatures", () => {
    const mathGrade = calculateGrade(88);
    const sciGrade = calculateGrade(74);

    const payload: StudentReportPrintData = {
      institution: mockInstitution,
      student: {
        id: "stu_101",
        firstName: "Abena",
        lastName: "Mensah",
        otherNames: "Serwaa",
        admissionNumber: "YHA-2026-014",
        gradeLevel: "Basic 6",
      },
      academicYear: "2026/2027",
      term: "Term 2",
      reportData: {
        results: [
          {
            subjectId: "math",
            subject: "Mathematics",
            ca: 28,
            exam: 60,
            total: 88,
            numericTotal: 88,
            grade: mathGrade.grade,
            remark: mathGrade.remark,
          },
          {
            subjectId: "sci",
            subject: "Integrated Science",
            ca: 24,
            exam: 50,
            total: 74,
            numericTotal: 74,
            grade: sciGrade.grade,
            remark: sciGrade.remark,
          },
          {
            subjectId: "ict",
            subject: "Computing",
            ca: "—",
            exam: "—",
            total: "—",
            numericTotal: null,
            grade: "Incomplete",
            remark: "Pending Assessment",
          },
        ],
        totalMarks: 162,
        average: 81,
        overallGrade: "A",
        position: "1st",
        cohortSize: 24,
        attendance: { total: 60, present: 58, absent: 2, late: 0, percentage: 97 },
        promotion: "Promoted",
        assessedSubjectsCount: 2,
        totalSubjectsCount: 3,
      },
      teacherRemark: "Consistent problem-solving skills in class.",
      headRemark: "Approved for excellence honors list.",
      generatedDate: "2026-11-28",
    };

    const html = renderToStaticMarkup(React.createElement(StudentReportPrintDoc, { data: payload }));

    assert.ok(html.includes("Yebfa Heritage Academy"));
    assert.ok(html.includes("https://example.com/school-logo.png"));
    assert.ok(html.includes("Wisdom, Integrity &amp; Service"));
    assert.ok(html.includes("Abena Mensah"));
    assert.ok(html.includes("(Serwaa)"));
    assert.ok(html.includes("YHA-2026-014"));
    assert.ok(html.includes("Basic 6"));
    assert.ok(html.includes("2026/2027"));
    assert.ok(html.includes("Term 2"));
    assert.ok(html.includes("Mathematics"));
    assert.ok(html.includes("88"));
    assert.ok(html.includes(mathGrade.grade));
    assert.ok(html.includes("Pending Assessment"));
    assert.ok(html.includes("58 / 60 days (97%)"));
    assert.ok(html.includes("1st of 24"));
    assert.ok(html.includes("Consistent problem-solving skills in class."));
    assert.ok(html.includes("Approved for excellence honors list."));
    assert.ok(html.includes("Class Teacher Signature"));
    assert.ok(html.includes("Head Teacher Signature"));
    assert.ok(html.includes("Official School Seal / Stamp"));
  });

  await test("11. StudentReportPrintDoc shows explicit unavailable indicators instead of fabricating missing remarks or attendance", () => {
    const payload: StudentReportPrintData = {
      institution: mockInstitution,
      student: {
        id: "stu_102",
        firstName: "Kojo",
        lastName: "Appiah",
        gradeLevel: "Basic 4",
      },
      academicYear: "2026/2027",
      term: "Term 1",
      reportData: {
        results: [],
        totalMarks: 0,
        average: 0,
        overallGrade: "Incomplete",
        position: "—",
        cohortSize: 0,
        attendance: { total: 0, present: 0, percentage: 0 },
        promotion: "Pending",
        assessedSubjectsCount: 0,
        totalSubjectsCount: 0,
      },
      teacherRemark: "",
      headRemark: "",
    };

    const html = renderToStaticMarkup(React.createElement(StudentReportPrintDoc, { data: payload }));

    assert.ok(html.includes("No class teacher narrative recorded."));
    assert.ok(html.includes("No head teacher remarks recorded."));
    assert.ok(html.includes("No attendance records"));
    assert.ok(html.includes("No subject assessments recorded for this period."));
    assert.ok(!html.includes("Satisfactory academic performance and steady class engagement."));
    assert.ok(!html.includes("Promoted on merits of terminal evaluation."));
  });

  // -------------------------------------------------------------------------
  // 3. ALL OTHER PRINT MODULE DOCUMENTS RENDERING
  // -------------------------------------------------------------------------
  await test("12. InvoicePrintDoc and InvoiceLedgerPrintDoc render accurate billing & totals", () => {
    const invHtml = renderToStaticMarkup(
      React.createElement(InvoicePrintDoc, {
        data: {
          institution: mockInstitution,
          invoice: {
            invoiceNumber: "YHA-INV-009",
            studentName: "Esi Owusu",
            gradeLevel: "Basic 5",
            term: "Term 2",
            academicYear: "2026/2027",
            totalAmount: 1800,
            amountPaid: 1000,
            amountDue: 800,
            status: "Partial",
          },
          generatedDate: "2026-11-28",
        },
      })
    );
    assert.ok(invHtml.includes("YHA-INV-009"));
    assert.ok(invHtml.includes("Esi Owusu"));
    assert.ok(invHtml.includes("1,800"));
    assert.ok(invHtml.includes("800"));

    const ledgerHtml = renderToStaticMarkup(
      React.createElement(InvoiceLedgerPrintDoc, {
        data: {
          institution: mockInstitution,
          term: "Term 2",
          academicYear: "2026/2027",
          gradeFilter: "All",
          invoices: [
            {
              id: "1",
              invoiceNumber: "YHA-INV-009",
              studentName: "Esi Owusu",
              gradeLevel: "Basic 5",
              totalAmount: 1800,
              amountPaid: 1000,
              amountDue: 800,
              status: "Partial",
            },
          ],
        },
      })
    );
    assert.ok(ledgerHtml.includes("TERM FEE LEDGER"));
    assert.ok(ledgerHtml.includes("YHA-INV-009"));
  });

  await test("13. ReceiptPrintDoc and PayslipPrintDoc render transaction & salary details", () => {
    const receiptHtml = renderToStaticMarkup(
      React.createElement(ReceiptPrintDoc, {
        data: {
          institution: mockInstitution,
          transaction: {
            reference: "YHA-RCPT-402",
            invoiceNumber: "YHA-INV-009",
            studentName: "Esi Owusu",
            paymentMethod: "MTN MoMo",
            amount: 1000,
            date: "2026-11-28T10:00:00.000Z",
          },
        },
      })
    );
    assert.ok(receiptHtml.includes("OFFICIAL PAYMENT RECEIPT"));
    assert.ok(receiptHtml.includes("YHA-RCPT-402"));
    assert.ok(receiptHtml.includes("MTN MoMo"));

    const payslipHtml = renderToStaticMarkup(
      React.createElement(PayslipPrintDoc, {
        data: {
          institution: mockInstitution,
          record: {
            id: "pay_77",
            staffName: "Yaw Darko",
            staffNumber: "STF-022",
            staffRole: "Mathematics Teacher",
            month: "November",
            year: "2026",
            baseSalary: 3200,
            allowances: 300,
            deductions: 250,
            netSalary: 3250,
            status: "Paid",
          },
        },
      })
    );
    assert.ok(payslipHtml.includes("OFFICIAL FACULTY PAYSLIP"));
    assert.ok(payslipHtml.includes("Yaw Darko"));
    assert.ok(payslipHtml.includes("3,250"));
  });

  await test("14. TimetablePrintDoc, IdCardsPrintDoc, AnalyticsPrintDoc, LessonPackPrintDoc, AttendancePrintDoc, ExamSheetPrintDoc, and ProfitLossPrintDoc render cleanly", () => {
    const ttHtml = renderToStaticMarkup(
      React.createElement(TimetablePrintDoc, {
        data: {
          institution: mockInstitution,
          className: "Basic 6",
          term: "Term 2",
          academicYear: "2026/2027",
          days: ["Monday", "Tuesday"],
          times: ["08:00 AM", "10:00 AM"],
          breaks: { "10:00 AM": { label: "Short Break", duration: "30 Mins" } },
          slots: [{ day: "Monday", time: "08:00 AM", subject: "Mathematics", teacher: "Mr. Darko" }],
        },
      })
    );
    assert.ok(ttHtml.includes("Mathematics"));
    assert.ok(ttHtml.includes("Short Break"));

    const idHtml = renderToStaticMarkup(
      React.createElement(IdCardsPrintDoc, {
        data: {
          institution: mockInstitution,
          cards: [
            {
              id: "stu_1",
              firstName: "Abena",
              lastName: "Mensah",
              gradeLevel: "Basic 6",
              admissionNumber: "YHA-2026-014",
              issued: "01 Sep 2026",
              expires: "01 Sep 2029",
            },
          ],
        },
      })
    );
    assert.ok(idHtml.includes("Abena Mensah"));
    assert.ok(idHtml.includes("YHA-2026-014"));

    const analyticsHtml = renderToStaticMarkup(
      React.createElement(AnalyticsPrintDoc, {
        data: {
          institution: mockInstitution,
          totalRevenue: 45000,
          totalStudents: 120,
          attendanceCount: 2400,
          enrollmentData: [{ name: "Basic 6", total: 32 }],
          maleCount: 62,
          femaleCount: 58,
        },
      })
    );
    assert.ok(analyticsHtml.includes("EXECUTIVE INTELLIGENCE REPORT"));
    assert.ok(analyticsHtml.includes("45,000"));

    const lessonHtml = renderToStaticMarkup(
      React.createElement(LessonPackPrintDoc, {
        data: {
          institution: mockInstitution,
          subjectName: "Mathematics",
          gradeLevel: "Basic 6",
          topic: "Fractions",
          duration: "60 minutes",
          objectives: ["Add fractions with like denominators"],
          lessonNotes: "Fraction fundamentals",
          procedure: [{ step: "Warm-up", duration: "10m", activity: "Visual pizza slicing" }],
          classActivities: [{ name: "Pair Drill", interactionType: "Pairs", description: "Solve 5 problems" }],
          assessment: "Exit ticket",
          homework: "Worksheet p.12",
        },
      })
    );
    assert.ok(lessonHtml.includes("LESSON PACK: Fractions"));
    assert.ok(lessonHtml.includes("Add fractions with like denominators"));

    const attHtml = renderToStaticMarkup(
      React.createElement(AttendancePrintDoc, {
        data: {
          institution: mockInstitution,
          gradeLevel: "Basic 6",
          date: "2026-11-28",
          students: [{ id: "1", name: "Abena Mensah", admissionNumber: "YHA-014", present: true }],
        },
      })
    );
    assert.ok(attHtml.includes("DAILY ATTENDANCE ROLL CALL"));
    assert.ok(attHtml.includes("Abena Mensah"));

    const examHtml = renderToStaticMarkup(
      React.createElement(ExamSheetPrintDoc, {
        data: {
          institution: mockInstitution,
          gradeLevel: "Basic 6",
          subjectName: "Mathematics",
          term: "Term 2",
          academicYear: "2026/2027",
          students: [{ id: "1", name: "Abena Mensah", admissionNumber: "YHA-014", ca: 28, exam: 60, total: 88 }],
        },
      })
    );
    assert.ok(examHtml.includes("EXAMINATION MARKSHEET"));
    assert.ok(examHtml.includes("88"));

    const pnlHtml = renderToStaticMarkup(
      React.createElement(ProfitLossPrintDoc, {
        data: {
          institution: mockInstitution,
          periodLabel: "Term 2",
          academicYear: "2026/2027",
          term: "Term 2",
          generatedDate: "2026-11-28",
          incomeItems: [{ category: "Tuition", description: "Fee collection", amount: 5000 }],
          expenseItems: [{ category: "Utilities", description: "Power", amount: 1200, type: "Operations" }],
          totalIncome: 5000,
          operationalExpenses: 1200,
          payrollExpenses: 0,
          totalExpenses: 1200,
          netProfit: 3800,
          margin: 76,
        },
      })
    );
    assert.ok(pnlHtml.includes("PROFIT &amp; LOSS"));
    assert.ok(pnlHtml.includes("3,800"));
  });

  // -------------------------------------------------------------------------
  // 4. ARCHITECTURE, CSS & PAGE WIRING INTEGRITY CHECKS
  // -------------------------------------------------------------------------
  await test("15. No dashboard page or component calls window.print() directly outside printService.ts", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const filesWithDirectPrint: string[] = [];

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "tests") continue;
          walk(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          const rel = path.relative(srcRoot, fullPath).replace(/\\/g, "/");
          if (rel === "services/print/printService.ts") continue;
          const content = fs.readFileSync(fullPath, "utf8");
          if (/window\.print\s*\(/.test(content)) {
            filesWithDirectPrint.push(rel);
          }
        }
      }
    }

    walk(srcRoot);
    assert.deepStrictEqual(filesWithDirectPrint, [], `Unexpected direct window.print() in: ${filesWithDirectPrint.join(", ")}`);
  });

  await test("16. No dashboard page uses fragile 'body * { visibility: hidden }' print CSS hacks", () => {
    const dashboardRoot = path.resolve(process.cwd(), "src/app/dashboard");
    const offendingFiles: string[] = [];

    function walk(dir: string) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(fullPath);
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(fullPath, "utf8");
          if (/body\s*\*\s*\{\s*visibility:\s*hidden/.test(content)) {
            offendingFiles.push(path.relative(dashboardRoot, fullPath));
          }
        }
      }
    }

    walk(dashboardRoot);
    assert.deepStrictEqual(offendingFiles, []);
  });

  await test("17. globals.css and dashboard/layout.tsx enforce isolated portal printing & multi-page table rules", () => {
    const globalsCss = fs.readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf8");
    const layoutTsx = fs.readFileSync(path.resolve(process.cwd(), "src/app/dashboard/layout.tsx"), "utf8");
    const portalTsx = fs.readFileSync(path.resolve(process.cwd(), "src/components/print/GlobalPrintPortal.tsx"), "utf8");

    assert.ok(globalsCss.includes("#global-print-portal"));
    assert.ok(globalsCss.includes("@media print"));
    assert.ok(globalsCss.includes('body[data-printing="true"] .dashboard-app-shell'));
    assert.ok(globalsCss.includes('body[data-printing="true"] #global-print-portal.print-portal-active'));
    assert.ok(globalsCss.includes("display: table-header-group"));
    assert.ok(globalsCss.includes("break-inside: avoid"));

    // Portal must sit outside SidebarProvider (.dashboard-app-shell)
    const shellIdx = layoutTsx.indexOf("dashboard-app-shell");
    const portalIdx = layoutTsx.indexOf("<GlobalPrintPortal />");
    assert.ok(shellIdx !== -1 && portalIdx > shellIdx, "GlobalPrintPortal must be mounted outside dashboard-app-shell");

    const requiredTypes = [
      "profit-loss",
      "report-card",
      "invoice",
      "invoice-ledger",
      "receipt",
      "payslip",
      "timetable",
      "id-cards",
      "analytics",
      "lesson-pack",
      "attendance",
      "exam-sheet",
    ];
    for (const type of requiredTypes) {
      assert.ok(portalTsx.includes(`"${type}"`), `GlobalPrintPortal missing registration for ${type}`);
    }
  });

  await test("18. All print-enabled modules dispatch through printService.printDocument and timetable grid is not hidden by .no-print", () => {
    const modulePaths = [
      "src/app/dashboard/reports/page.tsx",
      "src/app/dashboard/finance/invoices/page.tsx",
      "src/app/dashboard/finance/payments/page.tsx",
      "src/app/dashboard/finance/payroll/page.tsx",
      "src/app/dashboard/finance/p-and-l/page.tsx",
      "src/app/dashboard/timetable/page.tsx",
      "src/app/dashboard/students/id-cards/page.tsx",
      "src/app/dashboard/analytics/page.tsx",
      "src/app/dashboard/academic/ai-assistant/page.tsx",
      "src/app/dashboard/attendance/page.tsx",
      "src/app/dashboard/exams/page.tsx",
    ];

    for (const rel of modulePaths) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      assert.ok(content.includes("printService.printDocument"), `${rel} is not wired to printService.printDocument`);
    }

    const timetableContent = fs.readFileSync(path.resolve(process.cwd(), "src/app/dashboard/timetable/page.tsx"), "utf8");
    assert.ok(!timetableContent.includes("grid gap-8 lg:grid-cols-4 no-print"), "Timetable grid wrapper must not carry no-print");
  });

  console.log(`\n=== PRINT SYSTEM TEST RESULTS: ${passed} PASSED, ${failed} FAILED ===\n`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
