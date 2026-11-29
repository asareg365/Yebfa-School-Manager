"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface AttendancePrintData {
  institution?: SchoolSettingsData | null;
  gradeLevel: string;
  date: string;
  students: Array<{
    id: string;
    name: string;
    admissionNumber?: string;
    present: boolean;
  }>;
  generatedDate?: string;
}

export const AttendancePrintDoc: React.FC<{ data: AttendancePrintData }> = ({ data }) => {
  const { institution, gradeLevel, date, students = [], generatedDate } = data;
  const presentCount = students.filter((s) => s.present).length;
  const absentCount = students.length - presentCount;

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Attendance_${gradeLevel}_${date}`}>
      <div className="bg-white text-black font-sans space-y-5">
        <PrintHeader
          institution={institution}
          title={`DAILY ATTENDANCE ROLL CALL — ${gradeLevel}`}
          subtitle={`Roll Call Date: ${date}`}
          academicYear={institution?.academicYear}
          term={institution?.currentTerm}
          generatedDate={generatedDate}
          badgeLabel="Attendance"
        />

        <div className="grid grid-cols-3 gap-3 border border-black p-3 text-center text-xs break-inside-avoid">
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Total Roster</p>
            <p className="text-base font-black">{students.length}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Present</p>
            <p className="text-base font-black text-emerald-800">{presentCount}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600">Absent</p>
            <p className="text-base font-black text-rose-800">{absentCount}</p>
          </div>
        </div>

        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px] w-12">#</th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px]">Admission No</th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px]">Student Name</th>
                <th className="py-2 px-3 font-bold uppercase text-[10px] text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {students.map((stu, idx) => (
                <tr key={stu.id}>
                  <td className="py-2 px-3 border-r border-slate-300">{idx + 1}</td>
                  <td className="py-2 px-3 border-r border-slate-300 font-mono text-[10px]">
                    {stu.admissionNumber || "—"}
                  </td>
                  <td className="py-2 px-3 border-r border-slate-300 font-bold">{stu.name}</td>
                  <td className="py-2 px-3 text-right font-black uppercase text-[10px]">
                    {stu.present ? "Present" : "Absent"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-4 flex justify-between text-[10px] text-slate-700 break-inside-avoid">
          <span>Class Teacher Signature: _______________________</span>
          <span>Date: {date}</span>
        </div>

        <PrintFooter institution={institution} generatedDate={generatedDate} />
      </div>
    </PrintDocumentLayout>
  );
};
