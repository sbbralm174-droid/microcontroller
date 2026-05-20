import { connectDB } from "@/lib/db";
import Machine from "@/models/ProductionCount";
import { NextResponse } from "next/server";

export async function POST(req) {

  try {

    await connectDB();

    const body = await req.json();

    const {
      machineId,
      irDebounce,
      currentDebounce,
    } = body;

    const machine = await Machine.findOneAndUpdate(
      { machineId },
      {
        irDebounce,
        currentDebounce,
      },
      { new: true }
    );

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