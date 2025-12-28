import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Data from "@/models/DataModel";

function toLocalDate(dateString, end = false) {
  const [y, m, d] = dateString.split("-").map(Number);
  return end
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);

    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    if (!startDateParam || !endDateParam) {
      return NextResponse.json(
        { success: false, message: "startDate এবং endDate দিতে হবে" },
        { status: 400 }
      );
    }

    const startDate = toLocalDate(startDateParam);
    const endDate = toLocalDate(endDateParam, true);

    const data = await Data.find({
      createdAt: { $gte: startDate, $lte: endDate },
    }).sort({ createdAt: 1 });

    return NextResponse.json({
      success: true,
      startDate,
      endDate,
      count: data.length,
      data,
    });

  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
