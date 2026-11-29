"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";
import { calculateGrade } from "@/lib/academic-engine";

export interface ExamSheetPrintData {
  institution?: SchoolSettingsData | null;
  gradeLevel: string;
  subjectName: string;
  term: string;
  academicYear?: string;
  students: Array<{
    id: string;
    name: string;
    admissionNumber?: string;
    ca: number;
    exam: number;
    total: number;
  }>;
  generatedDate?: string;
}

export const ExamSheetPrintDoc: React.FC<{ data: ExamSheetPrintData }> = ({ data }) => {
  const { institution, gradeLevel, subjectName, term, academicYear, students = [], generatedDate } = data;

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Exam_Sheet_${gradeLevel}_${subjectName}_${term}`}>
      <div className="bg-white text-black font-sans space-y-5">
        <PrintHeader
          institution={institution}
          title={`EXAMINATION MARKSHEET — ${subjectName}`}
          subtitle={`Class / Grade: ${gradeLevel}`}
          academicYear={academicYear || institution?.academicYear}
          term={term}
          generatedDate={generatedDate}
          badgeLabel="Marksheet"
        />

        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px]">Student Name</th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px] text-center w-20">
                  CA (30)
                </th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px] text-center w-20">
                  Exam (70)
                </th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px] text-center w-20">
                  Total (100)
                </th>
                <th className="py-2 px-3 border-r border-black font-bold uppercase text-[10px] text-center w-16">
                  Grade
                </th>
                <th className="py-2 px-3 font-bold uppercase text-[10px]">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {students.map((s) => {
                const g = calculateGrade(s.total);
                return (
                  <tr key={s.id}>
                    <td className="py-2 px-3 border-r border-slate-300 font-bold">{s.name}</td>
                    <td className="py-2 px-3 border-r border-slate-300 text-center">{s.ca}</td>
                    <td className="py-2 px-3 border-r border-slate-300 text-center">{s.exam}</td>
                    <td className="py-2 px-3 border-r border-slate-300 text-center font-black">{s.total}</td>
                    <td className="py-2 px-3 border-r border-slate-300 text-center font-bold">{g.grade}</td>
                    <td className="py-2 px-3 uppercase text-[10px] font-bold">{g.remark}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pt-4 flex justify-between text-[10px] text-slate-700 break-inside-avoid">
          <span>Subject Teacher Signature: _______________________</span>
          <span>Head of Academics / Examiner: _______________________</span>
        </div>

        <PrintFooter institution={institution} generatedDate={generatedDate} />
      </div>
    </PrintDocumentLayout>
  );
};
