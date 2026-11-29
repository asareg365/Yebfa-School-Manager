"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";

export interface StudentReportPrintData {
  institution?: SchoolSettingsData | null;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    otherNames?: string;
    admissionNumber?: string;
    gradeLevel?: string;
  };
  academicYear: string;
  term: string;
  reportData: {
    results: Array<{
      subjectId?: string;
      subject: string;
      ca: number | string;
      exam: number | string;
      total: number | string;
      numericTotal: number | null;
      grade: string;
      remark: string;
    }>;
    totalMarks: number;
    average: number;
    overallGrade: string;
    position: string;
    cohortSize: number;
    attendance: {
      total: number;
      present: number;
      absent?: number;
      late?: number;
      percentage: number;
    };
    promotion: string;
    assessedSubjectsCount: number;
    totalSubjectsCount: number;
  };
  teacherRemark?: string;
  headRemark?: string;
  generatedDate?: string;
}

interface StudentReportPrintDocProps {
  data: StudentReportPrintData;
}

export const StudentReportPrintDoc: React.FC<StudentReportPrintDocProps> = ({ data }) => {
  const {
    institution,
    student,
    academicYear,
    term,
    reportData,
    teacherRemark,
    headRemark,
    generatedDate,
  } = data;

  const fullName = [student?.firstName, student?.lastName].filter(Boolean).join(" ") || "Student";
  const otherNames = student?.otherNames ? ` (${student.otherNames})` : "";
  const admissionNo = student?.admissionNumber || student?.id || "Not Assigned";
  const gradeLevel = student?.gradeLevel || "Unassigned";
  const results = reportData?.results || [];

  const attendanceText =
    reportData?.attendance && reportData.attendance.total > 0
      ? `${reportData.attendance.present} / ${reportData.attendance.total} days (${reportData.attendance.percentage}%)`
      : "No attendance records";

  const positionText = reportData?.position
    ? `${reportData.position}${reportData.cohortSize > 1 ? ` of ${reportData.cohortSize}` : ""}`
    : "—";

  return (
    <PrintDocumentLayout
      orientation="portrait"
      documentTitle={`${fullName}_Report_Card_${term}_${academicYear}`}
    >
      <div className="bg-white text-black font-sans space-y-5">
        {/* Official School Header & Logo */}
        <PrintHeader
          institution={institution}
          title="OFFICIAL TERMINAL REPORT CARD"
          subtitle="Verified Academic Performance & Conduct Transcript"
          academicYear={academicYear}
          term={term}
          generatedDate={generatedDate}
          badgeLabel="Report Card"
        />

        {/* Student Bio & Summary Meta (kept together) */}
        <div className="grid grid-cols-2 gap-4 border border-black p-4 text-xs bg-slate-50/50 break-inside-avoid">
          <div className="space-y-1.5">
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Student Name:{" "}
              </span>
              <span className="font-black text-sm">
                {fullName}
                {otherNames}
              </span>
            </p>
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Admission No:{" "}
              </span>
              <span className="font-mono font-bold">{admissionNo}</span>
            </p>
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Class / Grade:{" "}
              </span>
              <span className="font-bold uppercase">{gradeLevel}</span>
            </p>
          </div>
          <div className="space-y-1.5 text-right">
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Class Position:{" "}
              </span>
              <span className="font-black">{positionText}</span>
            </p>
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Term Average:{" "}
              </span>
              <span className="font-black">
                {reportData?.average ?? "—"}% ({reportData?.overallGrade || "—"})
              </span>
            </p>
            <p>
              <span className="font-bold uppercase text-[10px] tracking-wider text-slate-700">
                Attendance:{" "}
              </span>
              <span className="font-semibold">{attendanceText}</span>
            </p>
          </div>
        </div>

        {/* Academic Subject Performance Table */}
        <div className="border border-black">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black text-black">
                <th className="py-2.5 px-3 font-bold border-r border-black uppercase text-[10px] tracking-wider">
                  Subject / Instructional Area
                </th>
                <th className="py-2.5 px-2 text-center font-bold border-r border-black uppercase text-[10px] tracking-wider w-16">
                  CA (30)
                </th>
                <th className="py-2.5 px-2 text-center font-bold border-r border-black uppercase text-[10px] tracking-wider w-20">
                  Exam (70)
                </th>
                <th className="py-2.5 px-2 text-center font-bold border-r border-black uppercase text-[10px] tracking-wider w-20">
                  Total (100)
                </th>
                <th className="py-2.5 px-2 text-center font-bold border-r border-black uppercase text-[10px] tracking-wider w-16">
                  Grade
                </th>
                <th className="py-2.5 px-3 font-bold uppercase text-[10px] tracking-wider">
                  Remark
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black">
              {results.length > 0 ? (
                results.map((r, i) => (
                  <tr key={`${r.subjectId || r.subject}-${i}`}>
                    <td className="py-2 px-3 font-bold border-r border-black">{r.subject}</td>
                    <td className="py-2 px-2 text-center border-r border-black">{r.ca}</td>
                    <td className="py-2 px-2 text-center border-r border-black">{r.exam}</td>
                    <td className="py-2 px-2 text-center font-black border-r border-black">{r.total}</td>
                    <td className="py-2 px-2 text-center font-bold border-r border-black">{r.grade}</td>
                    <td className="py-2 px-3 uppercase text-[10px] font-bold">{r.remark}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-4 px-3 text-center italic text-slate-600">
                    No subject assessments recorded for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Aggregate Summary Box */}
        <div className="grid grid-cols-4 gap-3 border border-black p-3 text-xs font-bold text-center break-inside-avoid">
          <div>
            <p className="text-[9px] text-slate-600 uppercase">Assessed Subjects</p>
            <p className="text-sm font-black mt-0.5">
              {reportData?.assessedSubjectsCount ?? 0} / {reportData?.totalSubjectsCount ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[9px] text-slate-600 uppercase">Total Marks</p>
            <p className="text-sm font-black mt-0.5">{reportData?.totalMarks ?? "—"}</p>
          </div>
          <div>
            <p className="text-[9px] text-slate-600 uppercase">Terminal Mean</p>
            <p className="text-sm font-black mt-0.5">{reportData?.average ?? "—"}%</p>
          </div>
          <div>
            <p className="text-[9px] text-slate-600 uppercase">Promotion Status</p>
            <p className="text-sm font-black mt-0.5 uppercase">{reportData?.promotion || "—"}</p>
          </div>
        </div>

        {/* Qualitative Narrative & Official Signatures (kept together) */}
        <div className="space-y-4 pt-1 break-inside-avoid">
          <div className="border border-black p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-black">
              Class Teacher&apos;s Narrative
            </p>
            <p className="text-xs italic mt-1 text-slate-800 min-h-[34px]">
              {teacherRemark && teacherRemark.trim().length > 0
                ? teacherRemark
                : "No class teacher narrative recorded."}
            </p>
            <div className="mt-4 pt-2 border-t border-dashed border-slate-400 flex justify-between text-[10px] text-slate-700">
              <span>Class Teacher Signature: _______________________</span>
              <span>Date: ___________________</span>
            </div>
          </div>

          <div className="border border-black p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-black">
              Head Teacher&apos;s Remarks &amp; Authorization
            </p>
            <p className="text-xs italic mt-1 text-slate-800 min-h-[34px]">
              {headRemark && headRemark.trim().length > 0
                ? headRemark
                : "No head teacher remarks recorded."}
            </p>
            <div className="mt-4 pt-2 border-t border-dashed border-slate-400 flex justify-between items-end text-[10px] text-slate-700">
              <span>Head Teacher Signature: _______________________</span>
              <span className="border border-black px-3 py-1.5 text-[9px] uppercase font-bold">
                Official School Seal / Stamp
              </span>
              <span>Date: ___________________</span>
            </div>
          </div>
        </div>

        {/* Verification Footer */}
        <div className="text-center pt-2 text-[9px] text-slate-600 uppercase tracking-widest border-t border-slate-300">
          Verified Academic Transcript • {institution?.name || "YEBFA School Manager"}
          {generatedDate ? ` • Printed ${generatedDate}` : ""}
        </div>
      </div>
    </PrintDocumentLayout>
  );
};
