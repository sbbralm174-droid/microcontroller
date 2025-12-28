'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export default function AnalysisPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [processedData, setProcessedData] = useState([]);

  // ✅ DeviceId থেকে Floor নাম বের করা
  const getFloorName = (deviceId) => {
    const parts = deviceId?.split('-');
    if (parts && parts.length >= 3) {
      const floorNumber = parts[2];
      switch(floorNumber) {
        case '1': return 'Poddo';
        case '2': return 'Shapla';
        case '3': return 'Kodom';
        case '4': return 'Belly';
        default: return 'Unknown';
      }
    }
    return 'Unknown';
  };

  // ✅ DeviceId থেকে Line Number বের করা
  const getLineNumber = (deviceId) => {
    const parts = deviceId?.split('-');
    if (parts && parts.length >= 4) {
      return parts[3]; // Line number (4th position)
    }
    return '—';
  };

  // ✅ DeviceId থেকে Reason বের করা
  const getReason = (deviceId) => {
    const parts = deviceId?.split('-');
    if (parts && parts.length >= 5) {
      const reasonNumber = parts[4];
      switch(reasonNumber) {
        case '1': return 'Input Gap';
        case '2': return 'Quality Problem';
        case '3': return 'Machine Problem';
        default: return 'Other';
      }
    }
    return 'Other';
  };

  // ✅ ডেটা প্রসেসিং ফাংশন
  const processData = (apiData) => {
    const groupedData = {};
    
    apiData.forEach(item => {
      // শুধুমাত্র OFF status যেগুলোতে onDuration আছে
      if (item.status === 'OFF' && item.onDuration) {
        const floor = getFloorName(item.deviceId);
        const line = getLineNumber(item.deviceId);
        const reason = getReason(item.deviceId);
        
        const key = `${floor}-${line}`;
        
        if (!groupedData[key]) {
          groupedData[key] = {
            floor,
            line,
            inputGap: 0,
            qualityProblem: 0,
            machineProblem: 0
          };
        }
        
        // Reason অনুযায়ী duration যোগ করা
        switch(reason) {
          case 'Input Gap':
            groupedData[key].inputGap += item.onDuration;
            break;
          case 'Quality Problem':
            groupedData[key].qualityProblem += item.onDuration;
            break;
          case 'Machine Problem':
            groupedData[key].machineProblem += item.onDuration;
            break;
        }
      }
    });
    
    return Object.values(groupedData);
  };

  // ✅ API থেকে ডেটা ফেচ করা
  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Format dates for API
      const formattedStartDate = startDate.toISOString().split('T')[0];
      const formattedEndDate = endDate.toISOString().split('T')[0];
      
      const response = await fetch(`/api/table?startDate=${formattedStartDate}&endDate=${formattedEndDate}`);
      const result = await response.json();
      
      if (result.success) {
        setData(result.data);
        const processed = processData(result.data);
        setProcessedData(processed);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ seconds কে HH:MM:SS format এ convert করা
  const formatDuration = (seconds) => {
    if (!seconds && seconds !== 0) return '00:00:00';
    
    const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const s = String(Math.floor(seconds % 60)).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // ✅ Calculate totals
  const calculateTotals = () => {
    return processedData.reduce((acc, item) => {
      acc.inputGapTotal += item.inputGap;
      acc.qualityProblemTotal += item.qualityProblem;
      acc.machineProblemTotal += item.machineProblem;
      return acc;
    }, { inputGapTotal: 0, qualityProblemTotal: 0, machineProblemTotal: 0 });
  };

  // ✅ Component mount এবং date change হলে data fetch
  useEffect(() => {
    fetchData();
  }, []);

  const handleSearch = () => {
    fetchData();
  };

  const totals = calculateTotals();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6 text-center text-blue-700">
        Andon Analysis Dashboard
      </h1>
      <Link
        href="/table2"
        className="inline-block px-3 mb-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition"
        >
        Go To Live preview page
        </Link>

      {/* Date Range Selector */}
      <div className="bg-white p-4 rounded-lg shadow-md mb-6 border border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <DatePicker
              selected={startDate}
              onChange={(date) => setStartDate(date)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              dateFormat="yyyy-MM-dd"
            />
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <DatePicker
              selected={endDate}
              onChange={(date) => setEndDate(date)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              dateFormat="yyyy-MM-dd"
            />
          </div>
          
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Search'}
            </button>
          </div>
        </div>
        
        <div className="mt-4 text-sm text-gray-600">
          <p>Selected Date Range: {startDate.toLocaleDateString()} to {endDate.toLocaleDateString()}</p>
        </div>
      </div>

      

      {/* Main Table */}
      <div className="overflow-x-auto shadow-lg rounded-lg border border-gray-200">


        {/* Additional Statistics */}
      {processedData.length > 0 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Issue Distribution</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-green-700">Input Gap</span>
                  <span className="text-sm text-gray-600">
                    {((totals.inputGapTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-600 h-2 rounded-full" 
                    style={{ width: `${(totals.inputGapTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-yellow-500">Quality Problem</span>
                  <span className="text-sm text-gray-600">
                    {((totals.qualityProblemTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-300 h-2 rounded-full" 
                    style={{ width: `${(totals.qualityProblemTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100}%` }}
                  ></div>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-red-700">Machine Problem</span>
                  <span className="text-sm text-gray-600">
                    {((totals.machineProblemTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-red-600 h-2 rounded-full" 
                    style={{ width: `${(totals.machineProblemTotal / (totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}



        <table className="min-w-full mt-10 bg-white text-sm text-gray-800">
          <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Floor</th>
              <th className="px-4 py-3 text-left font-semibold">Line No</th>
              <th className="px-4 py-3 text-left font-semibold bg-green-700 text-white">Input Gap</th>
              <th className="px-4 py-3 text-left font-bold bg-yellow-300 text-white">Quality Problem</th>
              <th className="px-4 py-3 text-left font-semibold bg-red-600 text-white">Machine Problem</th>
              <th className="px-4 py-3 text-left font-semibold bg-gray-50 text-gray-700">Total Downtime</th>
            </tr>
          </thead>
          
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="text-center py-8">
                  <div className="flex justify-center items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-3 text-gray-600">Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : processedData.length > 0 ? (
              <>
                {processedData.map((item, index) => {
                  const total = item.inputGap + item.qualityProblem + item.machineProblem;
                  
                  return (
                    <tr
                      key={`${item.floor}-${item.line}`}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.floor}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {item.line}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-blue-700 font-medium">
                            {formatDuration(item.inputGap)}
                          </span>
                          
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-orange-700 font-medium">
                            {formatDuration(item.qualityProblem)}
                          </span>
                          
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-red-700 font-medium">
                            {formatDuration(item.machineProblem)}
                          </span>
                          
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-gray-900 font-semibold">
                            {formatDuration(total)}
                          </span>
                          <span className="text-xs text-gray-500">
                            {total.toFixed(2)} seconds total
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                
                {/* Total Row */}
                <tr className="bg-gray-100 font-semibold">
                  <td className="px-4 py-3 text-gray-900" colSpan="2">
                    Total
                  </td>
                  <td className="px-4 py-3 text-blue-800">
                    {formatDuration(totals.inputGapTotal)}
                  </td>
                  <td className="px-4 py-3 text-orange-800">
                    {formatDuration(totals.qualityProblemTotal)}
                  </td>
                  <td className="px-4 py-3 text-red-800">
                    {formatDuration(totals.machineProblemTotal)}
                  </td>
                  <td className="px-4 py-3 text-gray-900">
                    {formatDuration(totals.inputGapTotal + totals.qualityProblemTotal + totals.machineProblemTotal)}
                  </td>
                </tr>
              </>
            ) : (
              <tr>
                <td colSpan="6" className="text-center py-8 text-gray-500">
                  No data found for the selected date range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      

      
      
    </div>
  );
}