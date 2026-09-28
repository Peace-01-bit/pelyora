import { NextResponse } from "next/server";
const retired = () => NextResponse.json({ error: "Sign in through Better Auth at /admin." }, { status: 410 });
export async function GET() { return retired(); }
export async function POST() { return retired(); }
