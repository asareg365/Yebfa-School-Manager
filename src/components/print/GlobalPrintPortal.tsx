"use client";

import React, { useEffect, useState } from "react";
import { printService, PrintJob } from "@/services/print/printService";
import { ProfitLossPrintDoc } from "./documents/ProfitLossPrintDoc";
import { StudentReportPrintDoc } from "./documents/StudentReportPrintDoc";
import { InvoicePrintDoc, InvoiceLedgerPrintDoc } from "./documents/InvoicePrintDoc";
import { ReceiptPrintDoc } from "./documents/ReceiptPrintDoc";
import { PayslipPrintDoc } from "./documents/PayslipPrintDoc";
import { TimetablePrintDoc } from "./documents/TimetablePrintDoc";
import { IdCardsPrintDoc } from "./documents/IdCardsPrintDoc";
import { AnalyticsPrintDoc } from "./documents/AnalyticsPrintDoc";
import { LessonPackPrintDoc } from "./documents/LessonPackPrintDoc";
import { AttendancePrintDoc } from "./documents/AttendancePrintDoc";
import { ExamSheetPrintDoc } from "./documents/ExamSheetPrintDoc";

/**
 * Centralized Global Print Portal.
 * Renders active print jobs dynamically and provides isolated print rendering.
 */
export const GlobalPrintPortal: React.FC = () => {
  const [activeJob, setActiveJob] = useState<PrintJob | null>(null);

  useEffect(() => {
    const unsubscribe = printService.subscribe((job) => {
      setActiveJob(job);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  if (!activeJob) {
    return <div id="global-print-portal" className="hidden" aria-hidden="true" />;
  }

  return (
    <div id="global-print-portal" className="print-portal-active">
      {activeJob.type === "profit-loss" && <ProfitLossPrintDoc data={activeJob.data} />}
      {activeJob.type === "report-card" && <StudentReportPrintDoc data={activeJob.data} />}
      {activeJob.type === "invoice" && <InvoicePrintDoc data={activeJob.data} />}
      {activeJob.type === "invoice-ledger" && <InvoiceLedgerPrintDoc data={activeJob.data} />}
      {activeJob.type === "receipt" && <ReceiptPrintDoc data={activeJob.data} />}
      {activeJob.type === "payslip" && <PayslipPrintDoc data={activeJob.data} />}
      {activeJob.type === "timetable" && <TimetablePrintDoc data={activeJob.data} />}
      {activeJob.type === "id-cards" && <IdCardsPrintDoc data={activeJob.data} />}
      {activeJob.type === "analytics" && <AnalyticsPrintDoc data={activeJob.data} />}
      {activeJob.type === "lesson-pack" && <LessonPackPrintDoc data={activeJob.data} />}
      {activeJob.type === "attendance" && <AttendancePrintDoc data={activeJob.data} />}
      {activeJob.type === "exam-sheet" && <ExamSheetPrintDoc data={activeJob.data} />}
    </div>
  );
};
