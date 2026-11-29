"use client";

import React from "react";
import { PrintDocumentLayout } from "../PrintDocumentLayout";
import { SchoolSettingsData } from "../PrintHeader";

export interface IdCardsPrintData {
  institution?: SchoolSettingsData | null;
  cards: Array<{
    id: string;
    firstName: string;
    lastName: string;
    gradeLevel?: string;
    admissionNumber?: string;
    photoUrl?: string | null;
    issued: string;
    expires: string;
  }>;
}

export const IdCardsPrintDoc: React.FC<{ data: IdCardsPrintData }> = ({ data }) => {
  const { institution, cards = [] } = data;
  const schoolName = institution?.name || "System Hub";
  const logoUrl = institution?.logoUrl || "/logo-icon.png";

  return (
    <PrintDocumentLayout orientation="portrait" documentTitle="Student_ID_Cards_Registry">
      <div className="bg-white text-black font-sans">
        <div className="grid grid-cols-2 gap-4 justify-items-center">
          {cards.map((stu) => (
            <React.Fragment key={stu.id}>
              {/* Front Card */}
              <div className="w-[3.375in] h-[2.125in] border border-slate-300 rounded-xl p-3.5 flex flex-col justify-between bg-white text-black break-inside-avoid">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                  <img
                    src={logoUrl}
                    alt="School Logo"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="size-6 object-contain shrink-0"
                  />
                  <span className="text-[9px] font-black uppercase tracking-tight leading-tight line-clamp-2">
                    {schoolName}
                  </span>
                </div>

                <div className="flex items-center gap-3 py-1">
                  <div className="w-[76px] h-[76px] border border-slate-300 rounded-md overflow-hidden bg-slate-50 shrink-0 flex items-center justify-center">
                    {stu.photoUrl ? (
                      <img
                        src={stu.photoUrl}
                        alt={`${stu.firstName} ${stu.lastName}`}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-400">
                        {stu.firstName?.charAt(0)}
                        {stu.lastName?.charAt(0)}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="text-[11px] font-black uppercase leading-tight truncate">
                      {stu.firstName} {stu.lastName}
                    </h3>
                    <p className="text-[8px] font-bold uppercase text-amber-700">
                      {stu.gradeLevel || "UNASSIGNED"}
                    </p>
                    <div className="bg-slate-100 border border-slate-200 rounded px-1.5 py-1">
                      <span className="block text-[6px] font-black uppercase text-slate-600">
                        Official Registry ID
                      </span>
                      <span className="text-[10px] font-mono font-bold">
                        {stu.admissionNumber || "PENDING"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-1 flex justify-between items-end text-[6px] font-bold uppercase text-slate-600">
                  <div>
                    <span className="block">Issued: {stu.issued}</span>
                    <span>Expires: {stu.expires}</span>
                  </div>
                  <span className="tracking-wider">IDENTITY VERIFIED</span>
                </div>
              </div>

              {/* Back Card */}
              <div className="w-[3.375in] h-[2.125in] border border-slate-300 rounded-xl p-4 flex flex-col items-center justify-center text-center bg-slate-50 text-black relative overflow-hidden break-inside-avoid">
                <div className="space-y-2 z-10">
                  <div className="inline-block px-2.5 py-0.5 rounded-full border border-slate-400 text-[7px] font-black uppercase tracking-widest">
                    Security Authorization
                  </div>
                  <div className="text-[8px] font-bold text-slate-700 uppercase space-y-0.5">
                    {institution?.location && <p>{institution.location}</p>}
                    <p>{institution?.phone || "Registry Hotline"}</p>
                  </div>
                  <p className="text-[7px] text-slate-600 leading-snug px-3">
                    Property of {schoolName}. If found, please return to the school administration.
                  </p>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </PrintDocumentLayout>
  );
};
