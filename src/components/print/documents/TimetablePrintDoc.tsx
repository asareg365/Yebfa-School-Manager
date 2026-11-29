"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { PrintHeader, SchoolSettingsData } from "../PrintHeader";
import { PrintFooter } from "../PrintFooter";

export interface TimetablePrintData {
  institution?: SchoolSettingsData | null;
  className: string;
  term: string;
  academicYear: string;
  days: string[];
  times: string[];
  breaks: Record<string, { label: string; duration: string }>;
  slots: Array<{
    day: string;
    time: string;
    subject: string;
    teacher: string;
    isDoublePeriod?: boolean;
  }>;
  generatedDate?: string;
}

export const TimetablePrintDoc: React.FC<{ data: TimetablePrintData }> = ({ data }) => {
  const {
    institution,
    className,
    term,
    academicYear,
    days = [],
    times = [],
    breaks = {},
    slots = [],
    generatedDate,
  } = data;

  const getSlot = (day: string, time: string) => {
    const exact = slots.find((s) => s.day === day && s.time === time);
    if (exact) return { ...exact, occupancy: "primary" };

    const timeIdx = times.indexOf(time);
    if (timeIdx > 0) {
      const prevTime = times[timeIdx - 1];
      const prevSlot = slots.find((s) => s.day === day && s.time === prevTime);
      if (prevSlot?.isDoublePeriod) {
        return { ...prevSlot, occupancy: "extended" };
      }
    }
    return null;
  };

  return (
    <PrintDocumentLayout orientation="landscape" documentTitle={`Timetable_${className}_${term}`}>
      <div className="bg-white text-black font-sans space-y-5">
        <PrintHeader
          institution={institution}
          title={`CLASS TIMETABLE — ${className}`}
          subtitle="Official Instructional Schedule"
          academicYear={academicYear}
          term={term}
          generatedDate={generatedDate}
          badgeLabel="Timetable"
        />

        <div className="border border-black">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-black">
                <th className="p-2.5 border-r border-black text-left font-bold uppercase text-[10px] w-28">
                  Period
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    className="p-2.5 border-r last:border-r-0 border-black text-center font-bold uppercase text-[10px]"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {times.map((time) => {
                const breakInfo = breaks[time];
                if (breakInfo) {
                  return (
                    <tr key={time} className="bg-slate-100 border-b border-black">
                      <td className="p-2 border-r border-black font-mono text-[10px] font-bold text-center">
                        {time}
                      </td>
                      <td colSpan={days.length} className="p-2 text-center font-black uppercase text-[10px] tracking-widest">
                        {breakInfo.label} ({breakInfo.duration})
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={time} className="border-b last:border-b-0 border-black">
                    <td className="p-2.5 border-r border-black font-mono text-[10px] font-bold bg-slate-50">
                      {time}
                    </td>
                    {days.map((day) => {
                      const slot = getSlot(day, time);
                      return (
                        <td
                          key={`${day}-${time}`}
                          className="p-2 border-r last:border-r-0 border-black align-top"
                        >
                          {slot ? (
                            <div className={slot.occupancy === "extended" ? "opacity-75" : ""}>
                              <p className="font-bold text-[11px] leading-tight">{slot.subject}</p>
                              <p className="text-[9px] text-slate-700 mt-0.5">{slot.teacher}</p>
                            </div>
                          ) : (
                            <span className="text-[9px] text-slate-400">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <PrintFooter
          institution={institution}
          generatedDate={generatedDate}
          metadata={`Official Class Timetable • ${className} • ${term}`}
        />
      </div>
    </PrintDocumentLayout>
  );
};
