"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Loader2, 
  Printer, 
  Calculator, 
  Table as TableIcon, 
  User, 
  Search,
  CheckCircle2, 
  Save,
  AlertCircle,
  X,
  GraduationCap,
  ShieldCheck,
  Calendar,
  Layers,
  School,
  Clock,
  Sparkles
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, useTenant } from "@/firebase"
import { collection, query, where, doc, setDoc, serverTimestamp } from "firebase/firestore"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { calculateGrade, calculatePositions, calculateAttendanceSummary, DEFAULT_GRADING, determinePromotion } from "@/lib/academic-engine"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { printService } from "@/services/print/printService"
import { StudentReportPrintData } from "@/components/print/documents/StudentReportPrintDoc"

export default function StudentReportsPage() {
  const db = useFirestore()
  const { user } = useUser()
  const { institutionId, institution, profile } = useTenant()

  // State
  const [selectedTerm, setSelectedTerm] = useState("Term 1")
  const [selectedGrade, setSelectedGrade] = useState("")
  const [selectedStudentId, setSelectedStudentId] = useState("")
  const [studentSearch, setStudentSearch] = useState("")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isComputing, setIsComputing] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  
  const [teacherRemark, setTeacherRemark] = useState("")
  const [headRemark, setHeadRemark] = useState("")

  const searchRef = useRef<HTMLDivElement>(null)

  // Sync default term from institution
  useEffect(() => {
    if (institution?.currentTerm) {
      setSelectedTerm(institution.currentTerm)
    }
  }, [institution?.currentTerm])

  // Queries
  const classesQuery = useMemoFirebase(() => 
    institutionId ? query(collection(db, "classes"), where("tenantId", "==", institutionId)) : null, 
    [db, institutionId]
  )
  
  const studentsQuery = useMemoFirebase(() => 
    institutionId ? query(collection(db, "students"), where("tenantId", "==", institutionId)) : null, 
    [db, institutionId]
  )
  
  const subjectsQuery = useMemoFirebase(() => 
    institutionId ? query(collection(db, "subjects"), where("tenantId", "==", institutionId)) : null, 
    [db, institutionId]
  )

  const termsQuery = useMemoFirebase(() => 
    institutionId ? query(collection(db, "terms"), where("tenantId", "==", institutionId)) : null, 
    [db, institutionId]
  )

  const academicYearsQuery = useMemoFirebase(() => 
    institutionId ? query(collection(db, "academic_years"), where("tenantId", "==", institutionId)) : null, 
    [db, institutionId]
  )

  // Direct student exams query (always retrieves selected student's marks for selected term)
  const studentExamsQuery = useMemoFirebase(() => 
    institutionId && selectedStudentId && selectedTerm ? query(
      collection(db, "exam_records"), 
      where("tenantId", "==", institutionId), 
      where("studentId", "==", selectedStudentId), 
      where("termId", "==", selectedTerm)
    ) : null, 
    [db, institutionId, selectedStudentId, selectedTerm]
  )

  // Class exams query (for computing cohort rank and averages)
  const classExamsQuery = useMemoFirebase(() => 
    institutionId && selectedGrade && selectedTerm ? query(
      collection(db, "exam_records"), 
      where("tenantId", "==", institutionId), 
      where("gradeLevel", "==", selectedGrade), 
      where("termId", "==", selectedTerm)
    ) : null, 
    [db, institutionId, selectedGrade, selectedTerm]
  )
  
  const attendanceQuery = useMemoFirebase(() => 
    institutionId && selectedStudentId ? query(
      collection(db, "attendance"), 
      where("tenantId", "==", institutionId),
      where("studentId", "==", selectedStudentId)
    ) : null, 
    [db, institutionId, selectedStudentId]
  )

  const savedReportQuery = useMemoFirebase(() => 
    institutionId && selectedStudentId && selectedTerm ? query(
      collection(db, "final_reports"),
      where("tenantId", "==", institutionId),
      where("studentId", "==", selectedStudentId),
      where("termId", "==", selectedTerm)
    ) : null,
    [db, institutionId, selectedStudentId, selectedTerm]
  )

  // Query results
  const { data: classes = [] } = useCollection(classesQuery)
  const { data: students = [] } = useCollection(studentsQuery)
  const { data: subjects = [] } = useCollection(subjectsQuery)
  const { data: rawTerms = [] } = useCollection(termsQuery)
  const { data: rawYears = [] } = useCollection(academicYearsQuery)
  const { data: directStudentExams = [] } = useCollection(studentExamsQuery)
  const { data: allClassExams = [] } = useCollection(classExamsQuery)
  const { data: studentAttendance = [] } = useCollection(attendanceQuery)
  const { data: savedReports = [] } = useCollection(savedReportQuery)

  // Available Terms & Years
  const availableTerms = useMemo(() => {
    const list = ["Term 1", "Term 2", "Term 3"]
    rawTerms.forEach((t: any) => {
      if (t.name && !list.includes(t.name)) list.push(t.name)
    })
    return list
  }, [rawTerms])

  const activeAcademicYear = useMemo(() => {
    const activeDoc = rawYears.find((y: any) => y.status === "Active")
    return activeDoc?.year || institution?.academicYear || "2026/2027"
  }, [rawYears, institution?.academicYear])

  // Click-outside and Escape key handlers for global search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  // Restore saved remarks when switching student or term
  useEffect(() => {
    if (savedReports.length > 0) {
      const saved = savedReports[0]
      setTeacherRemark(saved.teacherRemark || "")
      setHeadRemark(saved.headRemark || "")
    } else {
      setTeacherRemark("")
      setHeadRemark("")
    }
  }, [savedReports, selectedStudentId, selectedTerm])

  // Global search suggestions matching first, last, other names, and admission number
  const filteredStudentsSuggestions = useMemo(() => {
    const q = studentSearch.trim().toLowerCase()
    if (!q) return []
    return students.filter((s: any) => {
      const first = (s.firstName || "").toLowerCase()
      const last = (s.lastName || "").toLowerCase()
      const other = (s.otherNames || s.middleName || "").toLowerCase()
      const full = `${first} ${last} ${other}`.trim()
      const reverse = `${last} ${first}`.trim()
      const adm = (s.admissionNumber || "").toLowerCase()
      const id = (s.id || "").toLowerCase()
      return (
        first.includes(q) ||
        last.includes(q) ||
        other.includes(q) ||
        full.includes(q) ||
        reverse.includes(q) ||
        adm.includes(q) ||
        id.includes(q)
      )
    }).slice(0, 10)
  }, [students, studentSearch])

  // Active student entity
  const selectedStudent = useMemo(
    () => students.find((s: any) => s.id === selectedStudentId), 
    [students, selectedStudentId]
  )

  // Students in selected Grade Module (Class Roster)
  const classStudents = useMemo(() => {
    if (!selectedGrade) return []
    return students.filter((s: any) => {
      const val = s.gradeLevel || s.classId || ""
      return (
        val === selectedGrade ||
        val.toLowerCase() === selectedGrade.toLowerCase() ||
        s.classId === selectedGrade
      )
    })
  }, [students, selectedGrade])

  // Combined student exams: direct student query prioritized, augmented by class exams if present
  const studentExams = useMemo(() => {
    if (directStudentExams.length > 0) return directStudentExams
    if (selectedStudentId && allClassExams.length > 0) {
      return allClassExams.filter((e: any) => e.studentId === selectedStudentId)
    }
    return []
  }, [directStudentExams, allClassExams, selectedStudentId])

  // Report computation
  const reportData = useMemo(() => {
    if (!selectedStudentId || studentExams.length === 0) return null

    const results = studentExams.map((e: any) => {
      const subject = subjects.find((s: any) => s.id === e.subjectId || s.name === e.subjectId)
      
      const caScore = typeof e.classScore === "number" 
        ? e.classScore 
        : (e.classScore !== undefined && e.classScore !== null && e.classScore !== "" ? parseFloat(e.classScore) : null)
      
      const examScore = typeof e.examScore === "number" 
        ? e.examScore 
        : (e.examScore !== undefined && e.examScore !== null && e.examScore !== "" ? parseFloat(e.examScore) : null)
      
      const totalScore = typeof e.totalScore === "number"
        ? e.totalScore
        : (e.totalScore !== undefined && e.totalScore !== null && e.totalScore !== ""
          ? parseFloat(e.totalScore)
          : (caScore !== null || examScore !== null ? (caScore || 0) + (examScore || 0) : null))

      const hasTotal = totalScore !== null && !isNaN(totalScore)
      const gradeInfo = hasTotal 
        ? calculateGrade(totalScore) 
        : { grade: "Incomplete", remark: "Pending Assessment" }

      return {
        subjectId: e.subjectId,
        subject: subject?.name || e.subjectName || e.subjectId || "Subject",
        ca: caScore !== null && !isNaN(caScore) ? caScore : "—",
        exam: examScore !== null && !isNaN(examScore) ? examScore : "—",
        total: hasTotal ? totalScore : "—",
        numericTotal: hasTotal ? totalScore : null,
        grade: gradeInfo.grade,
        remark: gradeInfo.remark
      }
    })

    const validTotals = results
      .map(r => r.numericTotal)
      .filter((n): n is number => n !== null && typeof n === "number" && !isNaN(n))

    const totalMarks = validTotals.reduce((acc, curr) => acc + curr, 0)
    const average = validTotals.length > 0 ? totalMarks / validTotals.length : 0
    const overallGrade = validTotals.length > 0 ? calculateGrade(average) : { grade: "Incomplete", remark: "Pending Assessment" }
    const failedCount = validTotals.filter(t => t < 50).length

    // Class position computation
    const studentScoresMap = new Map<string, number[]>()
    allClassExams.forEach((e: any) => {
      const score = typeof e.totalScore === "number" ? e.totalScore : parseFloat(e.totalScore)
      if (!isNaN(score)) {
        if (!studentScoresMap.has(e.studentId)) studentScoresMap.set(e.studentId, [])
        studentScoresMap.get(e.studentId)!.push(score)
      }
    })

    const studentAverages = Array.from(studentScoresMap.entries()).map(([sid, scores]) => ({
      studentId: sid,
      average: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
    }))

    const positions = calculatePositions(studentAverages)
    const studentPosition = positions[selectedStudentId] || (studentAverages.length === 1 ? "1st" : "—")
    const cohortSize = studentAverages.length

    const attSummary = calculateAttendanceSummary(studentAttendance)

    return {
      results,
      totalMarks,
      average: parseFloat(average.toFixed(2)),
      overallGrade: overallGrade.grade,
      position: studentPosition,
      cohortSize,
      attendance: attSummary,
      promotion: determinePromotion(average, failedCount),
      assessedSubjectsCount: validTotals.length,
      totalSubjectsCount: results.length
    }
  }, [selectedStudentId, studentExams, subjects, allClassExams, studentAttendance])

  // Select student handler
  const handleSelectStudent = (s: any) => {
    setSelectedStudentId(s.id)
    if (s.gradeLevel) setSelectedGrade(s.gradeLevel)
    setStudentSearch(`${s.firstName} ${s.lastName}`)
    setShowSuggestions(false)
  }

  // Clear student selection
  const handleClearStudent = () => {
    setSelectedStudentId("")
    setStudentSearch("")
    setShowSuggestions(false)
  }

  // Publish / Save report
  const handleSaveReport = async () => {
    if (!selectedStudentId || !reportData || !institutionId || !selectedStudent) return
    setIsComputing(true)
    try {
      const cleanTerm = selectedTerm.replace(/\s+/g, '')
      const cleanYear = activeAcademicYear.replace(/[^a-zA-Z0-9]/g, '')
      const reportId = `${selectedStudentId}_${cleanTerm}_${cleanYear}`

      await setDoc(doc(db, "final_reports", reportId), {
        tenantId: institutionId,
        institutionId,
        studentId: selectedStudentId,
        studentName: `${selectedStudent.firstName} ${selectedStudent.lastName}`,
        gradeLevel: selectedGrade || selectedStudent.gradeLevel || "Unassigned",
        termId: selectedTerm,
        academicYear: activeAcademicYear,
        metrics: reportData,
        teacherRemark,
        headRemark,
        status: "Published",
        updatedAt: serverTimestamp(),
        createdAt: savedReports.length > 0 ? savedReports[0].createdAt || serverTimestamp() : serverTimestamp()
      }, { merge: true })

      toast({ title: "Report Published", description: `Terminal report synchronized for ${selectedStudent.firstName}.` })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Publication Failed", description: e.message })
    } finally {
      setIsComputing(false)
    }
  }

  const handlePrint = async () => {
    if (!reportData || !selectedStudent || isPrinting) return
    setIsPrinting(true)
    try {
      const res = await printService.printDocument<StudentReportPrintData>({
        type: "report-card",
        title: `${selectedStudent.firstName}_${selectedStudent.lastName}_Report_Card_${selectedTerm}`,
        data: {
          institution,
          student: {
            id: selectedStudent.id,
            firstName: selectedStudent.firstName,
            lastName: selectedStudent.lastName,
            otherNames: selectedStudent.otherNames,
            admissionNumber: selectedStudent.admissionNumber,
            gradeLevel: selectedGrade || selectedStudent.gradeLevel,
          },
          academicYear: activeAcademicYear,
          term: selectedTerm,
          reportData,
          teacherRemark,
          headRemark,
          generatedDate: new Date().toLocaleDateString(),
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
      console.error("[StudentReportsPage] Print failed:", err)
      toast({
        variant: "destructive",
        title: "Print Failed",
        description: err?.message || "Could not prepare the student report card for printing.",
      })
    } finally {
      setIsPrinting(false)
    }
  }

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 no-print">
        <div className="space-y-1">
          <h1 className="text-3xl font-headline font-bold text-primary tracking-tight">Report Hub</h1>
          <p className="text-muted-foreground font-medium text-sm">
            Terminal academic transcripts & qualitative narrative for <span className="text-accent font-bold uppercase">{selectedTerm}</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <Button 
            variant="outline" 
            className="flex-1 md:flex-none h-11 rounded-xl gap-2 text-xs font-bold uppercase" 
            onClick={handlePrint} 
            disabled={!reportData || isPrinting}
          >
            {isPrinting ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />} Print PDF
          </Button>
          <Button 
            className="flex-1 md:flex-none bg-primary h-11 rounded-xl shadow-lg gap-2 text-xs font-bold uppercase px-8" 
            onClick={handleSaveReport} 
            disabled={!reportData || isComputing}
          >
            {isComputing ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} 
            {savedReports.length > 0 ? "Update Published Report" : "Publish Result"}
          </Button>
        </div>
      </div>

      {/* Grid: Strategic Controls & Report Card */}
      <div className="grid gap-6 lg:grid-cols-4 no-print">
        {/* Left Column: Strategic Context Panel */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-xl rounded-3xl bg-white overflow-hidden h-fit">
            <CardHeader className="bg-slate-50 border-b p-6">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Calculator className="size-4 text-primary" /> Strategic Context
              </CardTitle>
              <CardDescription className="text-xs">
                Term context and cohort performance controls.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Academic Term Selector */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="size-3 text-primary" /> Academic Term
                </Label>
                <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                  <SelectTrigger className="h-11 rounded-xl bg-white">
                    <SelectValue placeholder="Select Term" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTerms.map(t => (
                      <SelectItem key={t} value={t}>
                        {t} {t === institution?.currentTerm && "(Active)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Find Student (Global) */}
              <div className="space-y-2 relative" ref={searchRef}>
                <Label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1.5">
                  <Search className="size-3 text-primary" /> Find Student (Global)
                </Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
                  <Input 
                    placeholder="Name, other names, or ID..." 
                    className="pl-10 pr-9 h-11 rounded-xl bg-white"
                    value={studentSearch}
                    onChange={(e) => {
                      const val = e.target.value
                      setStudentSearch(val)
                      if (!val.trim()) {
                        setSelectedStudentId("")
                      }
                      setShowSuggestions(true)
                    }}
                    onFocus={() => setShowSuggestions(true)}
                  />
                  {studentSearch && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      className="absolute right-3 top-3.5 text-muted-foreground hover:text-primary transition-colors"
                      onClick={handleClearStudent}
                    >
                      <X className="size-4" />
                    </button>
                  )}
                  {showSuggestions && studentSearch.trim().length >= 1 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                      <ScrollArea className="max-h-[250px]">
                        <div className="p-2 space-y-1">
                          {filteredStudentsSuggestions.length > 0 ? (
                            filteredStudentsSuggestions.map((s: any) => (
                              <button
                                key={s.id}
                                type="button"
                                className={`w-full text-left p-3 rounded-xl transition-all flex items-center gap-3 border border-transparent ${
                                  selectedStudentId === s.id ? 'bg-primary/5 border-primary/10' : 'hover:bg-slate-50'
                                }`}
                                onClick={() => handleSelectStudent(s)}
                              >
                                <div className="size-8 rounded-lg bg-primary/5 flex items-center justify-center font-bold text-primary text-[10px]">
                                  {s.firstName?.charAt(0)}{s.lastName?.charAt(0)}
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span className="font-bold text-sm text-primary truncate">
                                    {s.firstName} {s.lastName} {s.otherNames ? `(${s.otherNames})` : ""}
                                  </span>
                                  <span className="text-[9px] text-muted-foreground font-mono font-bold">
                                    {s.admissionNumber || s.id} • {s.gradeLevel || "Unassigned"}
                                  </span>
                                </div>
                              </button>
                            ))
                          ) : (
                            <div className="p-6 text-center text-xs text-muted-foreground italic">
                              No students found matching &quot;{studentSearch}&quot;
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
              </div>

              {/* Grade Module (Class Selector) */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1.5">
                  <Layers className="size-3 text-primary" /> Grade Module
                </Label>
                <Select 
                  value={selectedGrade} 
                  onValueChange={(v) => { 
                    setSelectedGrade(v)
                    // If current student is not in this class, clear student selection
                    if (selectedStudent && !classStudents.some(s => s.id === selectedStudentId)) {
                      setSelectedStudentId("")
                      setStudentSearch("")
                    }
                  }}
                >
                  <SelectTrigger className="h-11 rounded-xl bg-white">
                    <SelectValue placeholder="Filter by Grade Module" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.filter((c: any) => !!c.id).map((c: any) => (
                      <SelectItem key={c.id} value={c.name || c.id || "unspecified"}>
                        {c.name || "Unnamed Class"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Class Student Roster Selector (Appears when Grade is chosen) */}
              {selectedGrade && (
                <div className="space-y-2 animate-in fade-in duration-200">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1.5">
                    <User className="size-3 text-primary" /> Students in {selectedGrade} ({classStudents.length})
                  </Label>
                  <Select 
                    value={selectedStudentId} 
                    onValueChange={(id) => {
                      const s = students.find((item: any) => item.id === id)
                      if (s) handleSelectStudent(s)
                    }}
                  >
                    <SelectTrigger className="h-11 rounded-xl bg-white">
                      <SelectValue placeholder={classStudents.length > 0 ? "Select student from class" : "No students in this class"} />
                    </SelectTrigger>
                    <SelectContent>
                      {classStudents.map((s: any) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.firstName} {s.lastName} {s.admissionNumber ? `(${s.admissionNumber})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Strategic Summary Metrics */}
              {reportData ? (
                <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-3 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground font-bold text-[9px] uppercase">Mean Average</span>
                    <span className="font-bold text-primary">{reportData.average}%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground font-bold text-[9px] uppercase">Class Position</span>
                    <span className="font-bold text-accent">
                      {reportData.position}
                      {reportData.cohortSize > 1 ? ` of ${reportData.cohortSize}` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground font-bold text-[9px] uppercase">Assessed Subjects</span>
                    <span className="font-bold text-slate-700">
                      {reportData.assessedSubjectsCount} / {reportData.totalSubjectsCount}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground font-bold text-[9px] uppercase">Attendance Rate</span>
                    <span className="font-bold text-slate-700">
                      {reportData.attendance.total > 0 ? `${reportData.attendance.percentage}%` : "No records"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs pt-2 border-t border-primary/10">
                    <span className="text-muted-foreground font-bold text-[9px] uppercase">Annual Status</span>
                    <Badge className="bg-green-600 text-white border-none text-[8px] font-bold uppercase h-5">
                      {reportData.promotion}
                    </Badge>
                  </div>
                  {savedReports.length > 0 && (
                    <div className="pt-2 border-t border-primary/10 flex items-center justify-between text-[10px]">
                      <span className="text-green-700 font-bold flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> Published
                      </span>
                      <span className="text-muted-foreground text-[9px]">
                        {activeAcademicYear}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-600">Cohort Roster Ready</p>
                  <p className="text-[10px] text-muted-foreground">
                    Select an enrolled student to compute verified terminal analytics.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Report Display & Narrative Editing */}
        <div className="lg:col-span-3 space-y-6">
          {!selectedStudentId ? (
            <Card className="h-full min-h-[460px] flex flex-col items-center justify-center border-2 border-dashed rounded-[2.5rem] bg-muted/5 p-12 text-center space-y-6">
              <div className="size-20 rounded-full bg-primary/5 flex items-center justify-center text-primary/30 shadow-inner">
                <TableIcon className="size-10" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-xl font-bold font-headline text-primary/80 uppercase">Awaiting Student Selection</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Choose a Grade Module or search for an active student by name or ID to generate their official terminal report card for <span className="font-bold text-primary">{selectedTerm}</span>.
                </p>
              </div>
            </Card>
          ) : !reportData ? (
            <Card className="h-full min-h-[460px] flex flex-col items-center justify-center border-2 border-dashed rounded-[2.5rem] bg-muted/5 p-12 text-center space-y-6">
              <div className="size-20 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 shadow-inner">
                <AlertCircle className="size-10" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-xl font-bold font-headline text-slate-800">No Assessment Records Found</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  No examination records have been submitted for <span className="font-bold text-primary">{selectedStudent?.firstName} {selectedStudent?.lastName}</span> in <span className="font-bold text-accent">{selectedTerm}</span>.
                </p>
                <p className="text-xs text-muted-foreground">
                  Check that subject marks have been finalized in the Examination Center for this term.
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right-2 duration-300">
              {/* Report Card Preview Card */}
              <Card className="border-none shadow-2xl rounded-3xl overflow-hidden bg-white">
                <CardHeader className="bg-slate-50 border-b p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="size-16 rounded-2xl bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/10">
                      <GraduationCap className="size-8" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl font-headline font-bold text-primary">
                        {selectedStudent?.firstName} {selectedStudent?.lastName}
                      </CardTitle>
                      <CardDescription className="font-bold uppercase tracking-tight text-accent">
                        {selectedStudent?.admissionNumber || "No ID"} • {selectedGrade || selectedStudent?.gradeLevel || "Grade"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <Badge variant="outline" className="text-[10px] font-bold uppercase px-4 py-1.5 rounded-full border-primary/20 text-primary bg-white shadow-sm">
                      {selectedTerm} • {activeAcademicYear}
                    </Badge>
                    {savedReports.length > 0 && (
                      <span className="text-[10px] font-bold text-green-700 uppercase flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> Published in Hub
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto w-full">
                    <Table className="min-w-[700px]">
                      <TableHeader className="bg-muted/10">
                        <TableRow>
                          <TableHead className="font-bold px-8 py-5 text-primary uppercase text-[10px] tracking-widest">Instructional Area</TableHead>
                          <TableHead className="text-center font-bold text-primary uppercase text-[10px] tracking-widest">CA (30)</TableHead>
                          <TableHead className="text-center font-bold text-primary uppercase text-[10px] tracking-widest">Exam (70)</TableHead>
                          <TableHead className="text-center font-bold text-primary uppercase text-[10px] tracking-widest">Total (100)</TableHead>
                          <TableHead className="text-center font-bold text-primary uppercase text-[10px] tracking-widest">Grade</TableHead>
                          <TableHead className="text-right font-bold pr-8 text-primary uppercase text-[10px] tracking-widest">Remark</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.results.map((r, i) => (
                          <TableRow key={i} className="hover:bg-slate-50/50 transition-colors border-b last:border-none">
                            <TableCell className="font-bold text-primary px-8 py-4">{r.subject}</TableCell>
                            <TableCell className="text-center font-medium text-slate-600">{r.ca}</TableCell>
                            <TableCell className="text-center font-medium text-slate-600">{r.exam}</TableCell>
                            <TableCell className="text-center font-black text-primary">{r.total}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="font-bold bg-white">
                                {r.grade}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right pr-8">
                              <span className="text-[10px] font-black uppercase text-accent tracking-tighter">{r.remark}</span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Remarks Editor Panel */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="border-none shadow-xl rounded-[2rem] bg-white p-8 space-y-4">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                    <User className="size-3.5" /> Class Teacher&apos;s Narrative
                  </Label>
                  <Textarea 
                    placeholder="Provide qualitative feedback on growth, attitude, and learning trajectory..." 
                    className="min-h-[120px] rounded-2xl text-sm bg-slate-50 border-none italic font-medium p-4"
                    value={teacherRemark}
                    onChange={(e) => setTeacherRemark(e.target.value)}
                  />
                </Card>
                <Card className="border-none shadow-xl rounded-[2rem] bg-white p-8 space-y-4">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-accent flex items-center gap-2">
                    <ShieldCheck className="size-3.5" /> Head Teacher&apos;s Authorization
                  </Label>
                  <Textarea 
                    placeholder="Official closing remarks and institutional recommendations..." 
                    className="min-h-[120px] rounded-2xl text-sm bg-slate-50 border-none italic font-medium p-4"
                    value={headRemark}
                    onChange={(e) => setHeadRemark(e.target.value)}
                  />
                </Card>
              </div>

              <div className="flex justify-center pt-2">
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter flex items-center gap-2">
                  <CheckCircle2 className="size-3 text-green-600" /> Authorized Registry Computation • {institution?.name || "Yebfa School Manager"}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
