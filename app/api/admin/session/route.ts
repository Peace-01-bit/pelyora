import { NextResponse } from "next/server";
export async function GET() { return NextResponse.json({ error: "Use the Better Auth session endpoint." }, { status: 410 }); }
