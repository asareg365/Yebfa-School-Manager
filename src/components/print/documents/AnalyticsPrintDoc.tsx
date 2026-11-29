"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface AnalyticsPrintData {
  institution?: SchoolSettingsData | null;
  totalRevenue: number;
  totalStudents: number;
  attendanceCount: number;
  enrollmentData: Array<{ name: string; total: number }>;
  maleCount: number;
  femaleCount: number;
  generatedDate?: string;
}

export const AnalyticsPrintDoc: React.FC<{ data: AnalyticsPrintData }> = ({ data }) => {
  const {
    institution,
    totalRevenue,
    totalStudents,
    attendanceCount,
    enrollmentData = [],
    maleCount,
    femaleCount,
    generatedDate,
  } = data;

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle="Executive_Intelligence_Report">
      <div className="bg-white text-black font-sans space-y-6">
        <PrintHeader
          institution={institution}
          title="EXECUTIVE INTELLIGENCE REPORT"
          subtitle="Institutional Enrollment, Revenue & Operational Summary"
          academicYear={institution?.academicYear}
          term={institution?.currentTerm}
          generatedDate={generatedDate}
          badgeLabel="Analytics"
        />

        <div className="grid grid-cols-4 gap-3 break-inside-avoid">
          <div className="border border-black p-3 bg-slate-50">
            <p className="text-[9px] font-bold uppercase text-slate-600">Net Revenue</p>
            <p className="text-lg font-black mt-1">GH₵ {totalRevenue.toLocaleString()}</p>
          </div>
          <div className="border border-black p-3 bg-slate-50">
            <p className="text-[9px] font-bold uppercase text-slate-600">Total Enrollment</p>
            <p className="text-lg font-black mt-1">{totalStudents}</p>
          </div>
          <div className="border border-black p-3 bg-slate-50">
            <p className="text-[9px] font-bold uppercase text-slate-600">Attendance Logs</p>
            <p className="text-lg font-black mt-1">{attendanceCount}</p>
          </div>
          <div className="border border-black p-3 bg-slate-50">
            <p className="text-[9px] font-bold uppercase text-slate-600">Gender Split</p>
            <p className="text-sm font-black mt-1">
              M: {maleCount} / F: {femaleCount}
            </p>
          </div>
        </div>

        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="py-2.5 px-4 font-bold border-r border-black uppercase text-[10px]">
                  Grade / Class Level
                </th>
                <th className="py-2.5 px-4 font-bold uppercase text-[10px] text-right">
                  Enrolled Students
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {enrollmentData.length > 0 ? (
                enrollmentData.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 px-4 font-bold border-r border-slate-300">{row.name}</td>
                    <td className="py-2 px-4 text-right font-black">{row.total}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={2} className="py-4 px-4 text-center italic text-slate-600">
                    No enrollment breakdown available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PrintFooter
          institution={institution}
          generatedDate={generatedDate}
          metadata={`Executive Analytics Report • ${institution?.name || "YEBFA School Manager"}`}
        />
      </div>
    </PrintDocumentLayout>
  );
};
