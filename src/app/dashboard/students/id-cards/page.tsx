
"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Printer, ArrowLeft, User, Search, School as SchoolIcon, Phone, MapPin, ShieldCheck, Camera, Upload, Loader2, Calendar } from "lucide-react"
import { useUser, useFirestore, useCollection, useDoc, useTenant } from "@/firebase"
import { collection, query, where, doc, updateDoc, serverTimestamp } from "firebase/firestore"
import { useState, useMemo, useEffect, useRef } from "react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/hooks/use-toast"
import { printService } from "@/services/print/printService"
import { IdCardsPrintData } from "@/components/print/documents/IdCardsPrintDoc"

export default function StudentIDCardsPage() {
  const db = useFirestore()
  const { institutionId, institution } = useTenant()
  const [searchQuery, setSearchQuery] = useState("")
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [isPrinting, setIsPrinting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [targetStudentId, setTargetStudentId] = useState<string | null>(null)

  const studentsQuery = useMemo(() => {
    if (!db || !institutionId) return null;
    return query(collection(db, "students"), where("tenantId", "==", institutionId), where("status", "==", "active"));
  }, [db, institutionId]);

  const { data: students = [] } = useCollection(studentsQuery)

  const filteredStudents = useMemo(() => {
    return students.filter(s => 
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.admissionNumber?.toLowerCase().includes(searchQuery.toLowerCase())
    ).sort((a, b) => (a.admissionNumber || "").localeCompare(b.admissionNumber || ""))
  }, [students, searchQuery])

  const handlePrint = async () => {
    if (filteredStudents.length === 0 || isPrinting) return
    setIsPrinting(true)
    try {
      const res = await printService.printDocument<IdCardsPrintData>({
        type: "id-cards",
        title: `Student_ID_Cards_${institution?.schoolCode || "Registry"}`,
        data: {
          institution,
          cards: filteredStudents.map((stu: any) => {
            const validity = getValidityDates(stu.createdAt)
            return {
              id: stu.id,
              firstName: stu.firstName,
              lastName: stu.lastName,
              gradeLevel: stu.gradeLevel,
              admissionNumber: stu.admissionNumber,
              photoUrl: stu.photoUrl || null,
              issued: validity.issued,
              expires: validity.expires,
            }
          }),
        },
      })
      if (res.status === "blocked") {
        toast({
          variant: "destructive",
          title: "Print Blocked by Browser",
          description: "Your browser or embedded preview blocked the print dialog. Open in a standalone tab or press Ctrl+P / Cmd+P.",
        })
      }
    } catch (err: any) {
      console.error("[StudentIDCardsPage] Print failed:", err)
      toast({
        variant: "destructive",
        title: "Print Failed",
        description: err?.message || "Could not prepare ID cards for printing.",
      })
    } finally {
      setIsPrinting(false)
    }
  }

  const getValidityDates = (stuCreatedAt: any) => {
    const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };

    // Priority 1: Institutional Global Settings (Managed in Security Settings)
    if (institution?.idCardIssuedDate && institution?.idCardExpiryDate) {
      const issued = new Date(institution.idCardIssuedDate);
      const expires = new Date(institution.idCardExpiryDate);
      return {
        issued: issued.toLocaleDateString('en-GB', options),
        expires: expires.toLocaleDateString('en-GB', options)
      }
    }

    // Priority 2: Automatic Cycle Fallback
    const issued = stuCreatedAt ? new Date(stuCreatedAt.toMillis()) : new Date();
    const expires = new Date(issued);
    expires.setFullYear(issued.getFullYear() + 3); // Standard 3-year academic cycle
    
    return {
      issued: issued.toLocaleDateString('en-GB', options),
      expires: expires.toLocaleDateString('en-GB', options)
    }
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !targetStudentId || !db) return

    if (file.size > 800000) {
      toast({ variant: "destructive", title: "File Too Large", description: "Portrait must be under 800KB." })
      return
    }

    setUpdatingId(targetStudentId)
    const reader = new FileReader()
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string
        await updateDoc(doc(db, "students", targetStudentId), {
          photoUrl: base64,
          updatedAt: serverTimestamp()
        })
        toast({ title: "Identity Synchronized", description: "Portrait updated in registry." })
      } catch (err) {
        toast({ variant: "destructive", title: "Sync Failed" })
      } finally {
        setUpdatingId(null)
        setTargetStudentId(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    }
    reader.readAsDataURL(file)
  }

  const triggerUpload = (studentId: string) => {
    setTargetStudentId(studentId)
    fileInputRef.current?.click()
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handlePhotoUpload} 
        accept="image/*" 
        className="hidden" 
      />

      <div className="no-print space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild className="rounded-xl h-11 w-11">
              <Link href="/dashboard/students"><ArrowLeft className="size-5" /></Link>
            </Button>
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary tracking-tight">ID Card Generator</h1>
              <p className="text-muted-foreground font-medium">Authorizing physical identification for the 2026 registry.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input placeholder="Search registry..." className="pl-10 h-11 rounded-xl" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
            <Button className="gap-2 bg-primary h-11 px-6 rounded-xl shadow-lg shadow-primary/10 whitespace-nowrap font-bold" onClick={handlePrint} disabled={filteredStudents.length === 0 || isPrinting}>
              {isPrinting ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />} Print Registry
            </Button>
          </div>
        </div>

        <Tabs defaultValue="front" className="w-full">
          <TabsList className="bg-muted/50 p-1 rounded-2xl mb-8 w-fit h-auto">
            <TabsTrigger value="front" className="rounded-xl px-10 py-2.5 text-xs font-bold uppercase tracking-widest">Card Fronts</TabsTrigger>
            <TabsTrigger value="back" className="rounded-xl px-10 py-2.5 text-xs font-bold uppercase tracking-widest">Card Backs</TabsTrigger>
          </TabsList>

          <TabsContent value="front" className="mt-0">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStudents.map((stu: any) => {
                const validity = getValidityDates(stu.createdAt);
                return (
                  <div key={stu.id} className="w-[3.375in] h-[2.125in] bg-white rounded-2xl shadow-xl border-2 border-primary/5 p-5 flex flex-col relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
                    <div className="flex items-start gap-5 flex-1 relative z-10">
                      <div 
                        className="size-28 rounded-2xl border-2 border-white bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center shadow-md relative group/photo cursor-pointer"
                        onClick={() => triggerUpload(stu.id)}
                        title="Update Portrait (Gallery/Camera)"
                      >
                        {stu.photoUrl ? (
                          <img src={stu.photoUrl} className="w-full h-full object-cover" alt="Student" />
                        ) : (
                          <User className="size-14 text-primary/10" />
                        )}
                        <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity gap-1">
                          {updatingId === stu.id ? (
                            <Loader2 className="size-6 text-white animate-spin" />
                          ) : (
                            <>
                              <Camera className="size-5 text-white" />
                              <span className="text-[7px] text-white font-bold uppercase tracking-widest text-center px-2">Gallery/Camera</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col justify-between py-1 h-28 flex-1 min-w-0">
                        <div>
                          <h3 className="text-[13px] font-bold text-primary leading-tight uppercase truncate">{stu.firstName} {stu.lastName}</h3>
                          <p className="text-[10px] text-accent font-bold uppercase tracking-tighter mt-0.5">{stu.gradeLevel || "UNASSIGNED"}</p>
                        </div>
                        <div className="bg-primary/5 p-2 rounded-xl border border-primary/10">
                          <p className="text-[8px] uppercase tracking-widest text-muted-foreground font-black">Student ID Number</p>
                          <p className="text-[12px] font-mono font-bold text-primary tracking-tight truncate">{stu.admissionNumber || "PENDING"}</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-auto flex items-center justify-between border-t pt-3 relative z-10">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {institution?.logoUrl ? (
                          <img src={institution.logoUrl} className="size-7 object-contain" alt="Logo" />
                        ) : (
                          <div className="size-7 bg-primary rounded-lg flex items-center justify-center text-[10px] text-white font-bold shrink-0 shadow-sm">Y</div>
                        )}
                        <span className="text-[9px] font-black text-primary uppercase tracking-tighter leading-tight break-words">{institution?.name || "System Hub"}</span>
                      </div>
                      <div className="text-right ml-4 shrink-0">
                        <p className="text-[6px] text-muted-foreground font-black uppercase">Issued: {validity.issued}</p>
                        <p className="text-[6px] text-accent font-black uppercase">Expires: {validity.expires}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="back" className="mt-0">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStudents.map((stu: any) => (
                <div key={stu.id + '_back'} className="w-[3.375in] h-[2.125in] bg-slate-50 rounded-2xl shadow-xl border-2 border-primary/5 p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] scale-[5]">
                    {institution?.logoUrl ? <img src={institution.logoUrl} className="size-12" alt="Logo Watermark" /> : <SchoolIcon className="size-12" />}
                  </div>
                  <div className="space-y-4 z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-widest border border-primary/10">
                      <ShieldCheck className="size-3" /> Security Authorization
                    </div>
                    <div className="space-y-1.5">
                      <p className="flex items-center justify-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                        <MapPin className="size-3 text-accent" /> {institution?.location || "Ahafo Region, Ghana"}
                      </p>
                      <p className="flex items-center justify-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                        <Phone className="size-3 text-accent" /> {institution?.phone || "Registry Hotline"}
                      </p>
                    </div>
                    <p className="text-[8px] text-muted-foreground px-6 leading-relaxed font-medium">
                      This digital identity token is the property of {institution?.name}. If found, please return to the school administration or contact the registry.
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
