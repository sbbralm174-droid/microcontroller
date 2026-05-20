import { connectDB } from "@/lib/db";
import Machine from "@/models/ProductionCount";
import { NextResponse } from "next/server";

export async function GET() {

  try {

    await connectDB();

    const machines = await Machine.find().sort({
      createdAt: -1,
    });

    return NextResponse.json({
      success: true,
      machines,
    });

  } catch (error) {

    return NextResponse.json({
      success: false,
      error: error.message,
    });
  }
}