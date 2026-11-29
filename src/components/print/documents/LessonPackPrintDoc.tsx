"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface LessonPackPrintData {
  institution?: SchoolSettingsData | null;
  subjectName: string;
  gradeLevel: string;
  topic: string;
  duration?: string;
  objectives: string[];
  lessonNotes: string;
  procedure: Array<{ step: string; duration: string; activity: string }>;
  classActivities: Array<{ name: string; interactionType: string; description: string }>;
  assessment: string;
  homework: string;
  generatedDate?: string;
}

export const LessonPackPrintDoc: React.FC<{ data: LessonPackPrintData }> = ({ data }) => {
  const {
    institution,
    subjectName,
    gradeLevel,
    topic,
    duration,
    objectives = [],
    lessonNotes,
    procedure = [],
    classActivities = [],
    assessment,
    homework,
    generatedDate,
  } = data;

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle={`Lesson_Pack_${subjectName}_${topic}`}>
      <div className="bg-white text-black font-sans space-y-5">
        <PrintHeader
          institution={institution}
          title={`LESSON PACK: ${topic}`}
          subtitle={`${subjectName} • ${gradeLevel}${duration ? ` • ${duration}` : ""}`}
          generatedDate={generatedDate}
          badgeLabel="Lesson Plan"
        />

        {objectives.length > 0 && (
          <div className="border border-black p-4 space-y-2 break-inside-avoid">
            <h3 className="text-xs font-black uppercase tracking-wider border-b border-black pb-1">
              Learning Objectives
            </h3>
            <ol className="list-decimal list-inside space-y-1 text-xs">
              {objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="border border-black p-4 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider border-b border-black pb-1">
            Lesson Notes
          </h3>
          <div className="text-xs whitespace-pre-wrap leading-relaxed">{lessonNotes}</div>
        </div>

        {procedure.length > 0 && (
          <div className="border border-black">
            <h3 className="text-xs font-black uppercase tracking-wider bg-slate-100 border-b border-black p-2.5">
              Instructional Procedure
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black bg-slate-50">
                  <th className="p-2 border-r border-black w-16">Duration</th>
                  <th className="p-2 border-r border-black w-40">Step</th>
                  <th className="p-2">Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {procedure.map((p, idx) => (
                  <tr key={idx}>
                    <td className="p-2 border-r border-slate-300 font-bold">{p.duration}</td>
                    <td className="p-2 border-r border-slate-300 font-bold">{p.step}</td>
                    <td className="p-2">{p.activity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {classActivities.length > 0 && (
          <div className="border border-black p-4 space-y-2 break-inside-avoid">
            <h3 className="text-xs font-black uppercase tracking-wider border-b border-black pb-1">
              Class Activities
            </h3>
            <div className="space-y-2 text-xs">
              {classActivities.map((act, idx) => (
                <div key={idx}>
                  <p className="font-bold">
                    {act.name} ({act.interactionType})
                  </p>
                  <p className="text-slate-700">{act.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 break-inside-avoid">
          <div className="border border-black p-3 text-xs space-y-1">
            <h4 className="font-black uppercase text-[10px]">Formative Assessment</h4>
            <p className="whitespace-pre-wrap">{assessment}</p>
          </div>
          <div className="border border-black p-3 text-xs space-y-1">
            <h4 className="font-black uppercase text-[10px]">Homework / Extended Learning</h4>
            <p className="whitespace-pre-wrap">{homework}</p>
          </div>
        </div>

        <PrintFooter institution={institution} generatedDate={generatedDate} />
      </div>
    </PrintDocumentLayout>
  );
};
