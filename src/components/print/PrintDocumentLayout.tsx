"use client";

import React from "react";

interface PrintDocumentLayoutProps {
  children: React.ReactNode;
  orientation?: "portrait" | "landscape";
  documentTitle?: string;
}

export const PrintDocumentLayout: React.FC<PrintDocumentLayoutProps> = ({
  children,
  orientation = "portrait",
}) => {
  return (
    <div
      className={`print-document-layout bg-white text-black font-sans leading-relaxed ${
        orientation === "landscape" ? "print-landscape" : "print-portrait"
      }`}
    >
      <div
        className={`mx-auto w-full ${
          orientation === "landscape" ? "max-w-[297mm]" : "max-w-[210mm]"
        } p-6 sm:p-10 print:p-0 print:max-w-none print:w-full`}
      >
        {children}
      </div>
    </div>
  );
};
