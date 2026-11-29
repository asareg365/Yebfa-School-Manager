"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface InvoicePrintData {
  institution?: SchoolSettingsData | null;
  invoice: {
    id?: string;
    invoiceNumber: string;
    studentName: string;
    gradeLevel?: string;
    term?: string;
    academicYear?: string;
    totalAmount: number;
    amountPaid?: number;
    amountDue?: number;
    status?: string;
  };
  generatedDate?: string;
}

export interface InvoiceLedgerPrintData {
  institution?: SchoolSettingsData | null;
  term: string;
  academicYear: string;
  gradeFilter?: string;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    studentName: string;
    gradeLevel?: string;
    totalAmount: number;
    amountPaid: number;
    amountDue: number;
    status?: string;
  }>;
  generatedDate?: string;
}

export const InvoicePrintDoc: React.FC<{ data: InvoicePrintData }> = ({ data }) => {
  const { institution, invoice, generatedDate } = data;
  const total = Number(invoice.totalAmount || 0);
  const paid = Number(invoice.amountPaid || 0);
  const due = Number(invoice.amountDue ?? Math.max(0, total - paid));

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Invoice_${invoice.invoiceNumber}`}>
      <div className="bg-white text-black font-sans space-y-6">
        <PrintHeader
          institution={institution}
          title="OFFICIAL STUDENT FEE BILL"
          subtitle={`Invoice Reference: ${invoice.invoiceNumber}`}
          academicYear={invoice.academicYear || institution?.academicYear}
          term={invoice.term || institution?.currentTerm}
          generatedDate={generatedDate}
          badgeLabel="Fee Bill"
        />

        <div className="grid grid-cols-2 gap-6 border border-black p-5 bg-slate-50/50 break-inside-avoid">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Billed To</p>
            <p className="text-lg font-black text-black">{invoice.studentName}</p>
            <p className="text-xs font-bold uppercase text-slate-700">{invoice.gradeLevel || "Unassigned"}</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Billing Details</p>
            <p className="text-sm font-mono font-black">{invoice.invoiceNumber}</p>
            <p className="text-xs font-bold uppercase">Status: {invoice.status || "Unpaid"}</p>
          </div>
        </div>

        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="py-3 px-4 font-bold uppercase">Description</th>
                <th className="py-3 px-4 font-bold uppercase text-right">Amount (GH₵)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              <tr>
                <td className="py-4 px-4 font-bold">Terminal Mandatory Fees &amp; Tuition</td>
                <td className="py-4 px-4 text-right font-bold">GH₵ {total.toLocaleString()}</td>
              </tr>
              <tr>
                <td className="py-3 px-4 text-slate-700">Payments Credited to Date</td>
                <td className="py-3 px-4 text-right font-semibold text-emerald-800">
                  - GH₵ {paid.toLocaleString()}
                </td>
              </tr>
              <tr className="bg-slate-100 border-t-2 border-black font-black text-sm">
                <td className="py-3 px-4 uppercase">Outstanding Balance Due</td>
                <td className="py-3 px-4 text-right">GH₵ {due.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <PrintFooter
          institution={institution}
          generatedDate={generatedDate}
          reportCode={invoice.invoiceNumber}
          metadata={`Official Student Fee Statement • ${institution?.name || "YEBFA School Manager"}`}
        />
      </div>
    </PrintDocumentLayout>
  );
};

export const InvoiceLedgerPrintDoc: React.FC<{ data: InvoiceLedgerPrintData }> = ({ data }) => {
  const { institution, term, academicYear, gradeFilter, invoices = [], generatedDate } = data;
  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + Number(inv.amountPaid || 0), 0);
  const totalDue = invoices.reduce((sum, inv) => sum + Number(inv.amountDue || 0), 0);

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Term_Fee_Ledger_${term}`}>
      <div className="bg-white text-black font-sans space-y-6">
        <PrintHeader
          institution={institution}
          title="TERM FEE LEDGER"
          subtitle={gradeFilter && gradeFilter !== "All" ? `Grade Filter: ${gradeFilter}` : "All Enrolled Grades"}
          academicYear={academicYear}
          term={term}
          generatedDate={generatedDate}
          badgeLabel="Fee Ledger"
        />

        <div className="grid grid-cols-3 gap-3 border border-black p-3 text-center text-xs break-inside-avoid">
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Total Billed</p>
            <p className="text-base font-black">GH₵ {totalBilled.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Total Collected</p>
            <p className="text-base font-black">GH₵ {totalPaid.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Outstanding Due</p>
            <p className="text-base font-black">GH₵ {totalDue.toLocaleString()}</p>
          </div>
        </div>

        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px]">Invoice #</th>
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px]">Student Name</th>
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px]">Grade</th>
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px] text-right">Billed</th>
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px] text-right">Paid</th>
                <th className="py-2.5 px-3 font-bold uppercase text-[10px] text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2 px-3 font-mono text-[10px] border-r border-slate-300">{inv.invoiceNumber}</td>
                  <td className="py-2 px-3 font-bold border-r border-slate-300">{inv.studentName}</td>
                  <td className="py-2 px-3 uppercase text-[10px] border-r border-slate-300">{inv.gradeLevel || "—"}</td>
                  <td className="py-2 px-3 text-right border-r border-slate-300">GH₵ {(inv.totalAmount || 0).toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-semibold border-r border-slate-300">GH₵ {(inv.amountPaid || 0).toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-black">GH₵ {(inv.amountDue || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PrintFooter institution={institution} generatedDate={generatedDate} />
      </div>
    </PrintDocumentLayout>
  );
};
