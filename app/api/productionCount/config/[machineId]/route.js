import { connectDB } from "@/lib/db";
import Machine from "@/models/ProductionCount";
import { NextResponse } from "next/server";

export async function GET(req, { params }) {

  try {

    await connectDB();

    const machine = await Machine.findOne({
      machineId: params.machineId,
    });

    if (!machine) {

      return NextResponse.json({
        success: false,
        message: "Machine not found",
      });
    }

    return NextResponse.json({
      success: true,

      irDebounce: machine.irDebounce,

      currentDebounce: machine.currentDebounce,
    });

  } catch (error) {

    return NextResponse.json({
      success: false,
      error: error.message,
    });
  }
}