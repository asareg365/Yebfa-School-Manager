import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

// Public login lookup intentionally returns only the fields needed to construct
// the Firebase Auth email. Never return the institution document to anonymous callers.
export async function GET(request: NextRequest) {
  const schoolCode = (request.nextUrl.searchParams.get("schoolCode") || "")
    .trim()
    .toUpperCase();

  if (!/^[A-Z0-9]{2,8}$/.test(schoolCode)) {
    return NextResponse.json({ error: "Invalid school code." }, { status: 400 });
  }

  try {
    const snapshot = await adminDb
      .collection("institutions")
      .where("schoolCode", "==", schoolCode)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ error: "Institution not found." }, { status: 404 });
    }

    const institution = snapshot.docs[0].data();
    const emailDomain = String(institution.emailDomain || `${schoolCode.toLowerCase()}.ysm.local`)
      .trim()
      .toLowerCase()
      .replace(/^https?:\\/\\//, "")
      .replace(/\\/+$/, "")
      .replace(/\\s+/g, "");

    return NextResponse.json(
      { schoolCode, emailDomain },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[Institution Lookup] Failed:", error);
    return NextResponse.json({ error: "Unable to look up institution." }, { status: 500 });
  }
}
