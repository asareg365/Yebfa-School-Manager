"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";
import { PrintSignatureBlock } from "../PrintSignatureBlock";

export interface PayslipPrintData {
  institution?: SchoolSettingsData | null;
  record: {
    id?: string;
    staffName: string;
    staffNumber?: string;
    staffRole?: string;
    month: string;
    year: string;
    baseSalary: number;
    allowances?: number;
    deductions?: number;
    netSalary: number;
    status?: string;
  };
  generatedDate?: string;
}

export const PayslipPrintDoc: React.FC<{ data: PayslipPrintData }> = ({ data }) => {
  const { institution, record, generatedDate } = data;
  const base = Number(record.baseSalary || 0);
  const allowances = Number(record.allowances || 0);
  const deductions = Number(record.deductions || 0);
  const net = Number(record.netSalary || 0);

  return (
    <PrintDocumentLayout
      orientation="portrait"
      documentTitle={`Payslip_${record.staffName}_${record.month}_${record.year}`}
    >
      <div className="bg-white text-black font-sans space-y-6">
        <PrintHeader
          institution={institution}
          title="OFFICIAL FACULTY PAYSLIP"
          subtitle={`Disbursement Period: ${record.month} ${record.year}`}
          generatedDate={generatedDate}
          badgeLabel="Payslip"
        />

        <div className="grid grid-cols-2 gap-6 border border-black p-4 bg-slate-50/50 text-xs break-inside-avoid">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-600">Faculty Employee</p>
            <p className="text-base font-black uppercase">{record.staffName}</p>
            <p className="font-bold uppercase text-slate-700">{record.staffRole || "Faculty"}</p>
            <p className="font-mono text-[10px] text-slate-600">ID: {record.staffNumber || "N/A"}</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-600">Payroll Reference</p>
            <p className="font-mono font-bold text-[11px]">#{(record.id || "PAY").toUpperCase()}</p>
            <p className="text-xs font-bold uppercase">Status: {record.status || "Paid"}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 break-inside-avoid">
          <div className="border border-black p-4 space-y-2 text-xs">
            <h4 className="text-[10px] font-black uppercase border-b border-black pb-1">Earnings</h4>
            <div className="flex justify-between">
              <span>Basic Salary</span>
              <span className="font-bold">GH₵ {base.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Allowances</span>
              <span className="font-bold">GH₵ {allowances.toLocaleString()}</span>
            </div>
          </div>

          <div className="border border-black p-4 space-y-2 text-xs">
            <h4 className="text-[10px] font-black uppercase border-b border-black pb-1">Deductions</h4>
            <div className="flex justify-between">
              <span>Statutory &amp; Tax Deductions</span>
              <span className="font-bold">- GH₵ {deductions.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="border-2 border-black bg-slate-50 p-5 flex justify-between items-center break-inside-avoid">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Net Payable Amount</p>
            <p className="text-[10px] italic text-slate-600">Verified Institutional Disbursement</p>
          </div>
          <p className="text-2xl font-black">GH₵ {net.toLocaleString()}</p>
        </div>

        <PrintSignatureBlock
          signatories={[
            { role: "Prepared By: Accounts / Bursar", name: "Finance Office" },
            { role: "Received By: Staff Member", name: record.staffName },
          ]}
        />

        <PrintFooter
          institution={institution}
          generatedDate={generatedDate}
          reportCode={record.id?.toUpperCase()}
        />
      </div>
    </PrintDocumentLayout>
  );
};
