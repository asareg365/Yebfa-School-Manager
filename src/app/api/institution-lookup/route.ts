import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

// Return only the non-sensitive login-domain data required by staff and student sign-in.
export async function GET(request: NextRequest) {
  const schoolCode = (request.nextUrl.searchParams.get("schoolCode") || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{2,8}$/.test(schoolCode)) {
    return NextResponse.json({ error: "Invalid school code." }, { status: 400 });
  }

  try {
    const snapshot = await adminDb.collection("institutions")
      .where("schoolCode", "==", schoolCode).limit(1).get();
    if (snapshot.empty) {
      return NextResponse.json({ error: "Institution not found." }, { status: 404 });
    }

    const institution = snapshot.docs[0].data();
    let emailDomain = String(institution.emailDomain || (schoolCode.toLowerCase() + ".ysm.local")).trim().toLowerCase();
    emailDomain = emailDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "").replace(/\s+/g, "");
    if (!/^[a-z0-9.-]+$/.test(emailDomain)) {
      return NextResponse.json({ error: "Institution login configuration is invalid." }, { status: 500 });
    }

    return NextResponse.json({ schoolCode, emailDomain }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Institution Lookup] Failed:", error);
    return NextResponse.json({ error: "Unable to look up institution." }, { status: 500 });
  }
}
