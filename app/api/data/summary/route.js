// app/api/data/summary/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';

// Data Model (আপনার existing model use করুন)
const DataSchema = new mongoose.Schema({
  temperature: Number,
  humidity: Number,
  current: Number,
  deviceId: String,
  status: String,
  onDuration: Number,
  offDuration: Number,
}, { timestamps: true });

const Data = mongoose.models.Data || mongoose.model('Data', DataSchema);

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const deviceId = searchParams.get('deviceId');

    // Validate required parameters
    if (!startDate || !endDate) {
      return NextResponse.json({
        success: false,
        message: 'startDate and endDate are required'
      }, { status: 400 });
    }

    // Create date objects and validate
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({
        success: false,
        message: 'Invalid date format'
      }, { status: 400 });
    }

    // Build query
    let query = {
      createdAt: {
        $gte: start,
        $lte: end
      }
    };

    // Add deviceId filter if provided
    if (deviceId) {
      query.deviceId = deviceId;
    }

    // Connect to MongoDB if not connected
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI);
    }

    // Get data and calculate totals
    const data = await Data.find(query).sort({ createdAt: -1 });

    const totals = data.reduce((acc, item) => {
      acc.totalOnDuration += item.onDuration || 0;
      acc.totalOffDuration += item.offDuration || 0;
      return acc;
    }, { totalOnDuration: 0, totalOffDuration: 0 });

    return NextResponse.json({
      success: true,
      data: {
        summary: totals,
        records: data,
        count: data.length,
        dateRange: {
          startDate: start.toISOString(),
          endDate: end.toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Error fetching data summary:', error);
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 });
  }
}