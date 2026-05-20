import { connectDB } from "@/lib/db";
import Machine from "@/models/ProductionCount";
import { NextResponse } from "next/server";

export async function POST(req) {

  try {

    await connectDB();

    const body = await req.json();

    const machine = await Machine.create(body);

    return NextResponse.json({
      success: true,
      machine,
    });

  } catch (error) {

    return NextResponse.json({
      success: false,
      error: error.message,
    });
  }
}