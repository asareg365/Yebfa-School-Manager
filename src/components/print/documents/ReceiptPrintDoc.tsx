"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface ReceiptPrintData {
  institution?: SchoolSettingsData | null;
  transaction: {
    id?: string;
    reference: string;
    invoiceNumber?: string;
    studentName: string;
    paymentMethod: string;
    amount: number;
    date?: string;
  };
  generatedDate?: string;
}

export const ReceiptPrintDoc: React.FC<{ data: ReceiptPrintData }> = ({ data }) => {
  const { institution, transaction, generatedDate } = data;
  const paidDate = transaction.date ? new Date(transaction.date).toLocaleDateString() : "N/A";

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Receipt_${transaction.reference}`}>
      <div className="bg-white text-black font-sans space-y-6">
        <PrintHeader
          institution={institution}
          title="OFFICIAL PAYMENT RECEIPT"
          subtitle="Verified Tuition & Fee Collection Voucher"
          generatedDate={generatedDate}
          badgeLabel="Receipt"
        />

        <div className="border-2 border-black p-6 space-y-5 break-inside-avoid">
          <div className="flex justify-between items-center border-b border-dashed border-slate-400 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Receipt Reference</p>
              <p className="text-lg font-mono font-black">{transaction.reference}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Payment Date</p>
              <p className="text-sm font-bold">{paidDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-300 p-4 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-600">Billed Student</p>
              <p className="text-base font-black mt-0.5">{transaction.studentName}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-600">Payment Method</p>
              <p className="text-sm font-bold mt-0.5">{transaction.paymentMethod}</p>
              {transaction.invoiceNumber && (
                <p className="text-[10px] font-mono text-slate-600 mt-1">
                  Invoice: {transaction.invoiceNumber}
                </p>
              )}
            </div>
          </div>

          <div className="text-center border-t border-b border-black py-5 bg-slate-50/50">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Amount Paid</p>
            <p className="text-3xl font-black mt-1">
              GH₵ {Number(transaction.amount || 0).toLocaleString()}
            </p>
          </div>

          <div className="pt-4 flex justify-between items-end text-[10px] text-slate-700">
            <span>Received By / Bursar: _______________________</span>
            <span className="border border-black px-3 py-1 font-bold uppercase">Paid / Verified</span>
          </div>
        </div>

        <PrintFooter
          institution={institution}
          generatedDate={generatedDate}
          reportCode={transaction.reference}
          metadata={`Automated Registry Receipt • Retain for Academic Financial Records`}
        />
      </div>
    </PrintDocumentLayout>
  );
};
