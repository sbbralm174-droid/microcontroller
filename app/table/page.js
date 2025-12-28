'use client';

import { useEffect, useState } from 'react';

export default function Esp32TablePage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [durations, setDurations] = useState({});
  const [frozenDurations, setFrozenDurations] = useState({});
  const [summaryData, setSummaryData] = useState(null);

  // ✅ API থেকে ডেটা ফেচ
  const fetchData = async () => {
    try {
      const res = await fetch('/api/esp32-data', {
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Error fetching ESP32 data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ সারাংশ ডেটা ফেচ করার ফাংশন
  const fetchSummaryData = async () => {
    try {
      // আজকের তারিখ সেট করা
      const today = new Date();
      const startDate = new Date(today.setHours(0, 0, 0, 0)).toISOString();
      const endDate = new Date(today.setHours(23, 59, 59, 999)).toISOString();
      
      const encodedStartDate = encodeURIComponent(startDate);
      const encodedEndDate = encodeURIComponent(endDate);
      
      const res = await fetch(
        `http://localhost:3000/api/data/summary?startDate=${encodedStartDate}&endDate=${encodedEndDate}&deviceId=ESP32-ACS712`
      );
      const json = await res.json();
      
      if (json.success) {
        setSummaryData(json.data);
      }
    } catch (err) {
      console.error('Error fetching summary data:', err);
    }
  };

  // 🔁 প্রতি 10 সেকেন্ডে Auto Refresh
  useEffect(() => {
    fetchData();
    fetchSummaryData(); // সারাংশ ডেটাও ফেচ করুন
    
    const interval = setInterval(() => {
      fetchData();
      fetchSummaryData(); // সারাংশ ডেটাও রিফ্রেশ করুন
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  // ⏱️ Duration counter update every second - শুধু main table এর জন্য
  useEffect(() => {
    const interval = setInterval(() => {
      setDurations((prev) => {
        const updated = { ...prev };
        
        if (data.length > 0) {
          const firstItem = data[0];
          const id = firstItem._id;
          
          if (firstItem.status === 'ON') {
            const startTime = new Date(firstItem.createdAt).getTime();
            const now = Date.now();
            const elapsedSeconds = Math.floor((now - startTime) / 1000);

            const h = String(Math.floor(elapsedSeconds / 3600)).padStart(2, '0');
            const m = String(Math.floor((elapsedSeconds % 3600) / 60)).padStart(2, '0');
            const s = String(elapsedSeconds % 60).padStart(2, '0');

            updated[id] = `${h}:${m}:${s}`;
            
            setFrozenDurations((f) => {
              const newFrozen = { ...f };
              delete newFrozen[id];
              return newFrozen;
            });
          } else {
            if (!frozenDurations[id] && prev[id]) {
              setFrozenDurations((f) => ({
                ...f,
                [id]: prev[id]
              }));
            }
            updated[id] = frozenDurations[id] || prev[id] || '00:00:00';
          }
        }
        
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [data, frozenDurations]);

  // ✅ Helper function: API duration কে HH:MM:SS format এ convert করা
  const formatApiDuration = (seconds) => {
    if (!seconds && seconds !== 0) return '00:00:00';
    
    const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // ✅ Helper function: Details table এর জন্য PREVIOUS row এর duration calculate করা
  const getDetailsDuration = (item, index) => {
    // প্রথম row এর জন্য previous row নেই, তাই 00:00:00 return করো
    if (index === 0) return '00:00:00';
    
    // Previous row টি নাও
    const previousRow = data[index - 1];
    
    // Current row এর status অনুযায়ী previous row এর duration নাও
    if (item.status === 'ON') {
      // ON হলে previous row এর onDuration দেখাও
      return formatApiDuration(previousRow.onDuration);
    } else {
      // OFF হলে previous row এর offDuration দেখাও
      return formatApiDuration(previousRow.offDuration);
    }
  };

  // ✅ Helper function: End Time calculate করা (উপরের row এর Start Time)
  const getEndTime = (index) => {
    // প্রথম row এর জন্য উপরেও কোন row নেই, তাই '-' show করো
    if (index === 0) return '-';
    
    // উপররের row এর Start Time নাও
    const previousRow = data[index - 1];
    const previousStartTime = new Date(previousRow.createdAt);
    
    return previousStartTime.toLocaleTimeString();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg font-medium text-gray-600">Loading data...</p>
      </div>
    );
  }

  // ✅ Helper functions
  const getLineNo = (deviceId) => {
    if (deviceId === 'ESP32-ACS712') return '01';
    return '—';
  };

  const getReason = (deviceId, status) => {
    if (deviceId === 'ESP32-ACS712' && status === 'ON') return 'Machine Problem';
    return '-';
  };

  const getResponsiblePerson = (status) => {
    if (status === 'ON') return 'Faruk Ahmed';
    return '-';
  };

  // Show only the FIRST row data
  const displayData = data.length > 0 ? [data[0]] : [];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mt-12 mb-4 text-center text-blue-700">
        ⚡ ESP32 Current Monitoring Report
      </h1>

      {/* Today's Summary Section */}
      {summaryData && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200 shadow-sm">
          <h2 className="text-lg font-semibold text-center text-gray-800 mb-3">
            📊 Today Summary ({new Date().toLocaleDateString()})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="bg-white p-3 rounded-lg shadow">
              <p className="text-sm text-gray-600">Total ON Duration</p>
              <p className="text-xl font-bold text-green-600">
                {formatApiDuration(summaryData.summary?.totalOnDuration || 0)}
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow">
              <p className="text-sm text-gray-600">Total OFF Duration</p>
              <p className="text-xl font-bold text-red-600">
                {formatApiDuration(summaryData.summary?.totalOffDuration || 0)}
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow">
              <p className="text-sm text-gray-600">Total Records</p>
              <p className="text-xl font-bold text-blue-600">
                {summaryData.count || 0}
              </p>
            </div>
            <div className="bg-white p-3 rounded-lg shadow">
              <p className="text-sm text-gray-600">Device ID</p>
              <p className="text-lg font-semibold text-purple-600">
                {summaryData.records?.[0]?.deviceId || 'ESP32-ACS712'}
              </p>
            </div>
          </div>
        </div>
      )}

      <p className="text-center text-sm text-gray-500 mb-4">
        Auto-refresh every <span className="font-semibold text-blue-600">10 seconds</span> <br />
        Last Updated: <span className="font-semibold">{lastUpdated || '—'}</span>
      </p>

      <div className="overflow-x-auto shadow-lg rounded-lg border border-gray-200">
        <table className="min-w-full bg-white text-sm text-gray-800">
          <thead className="bg-blue-100 text-gray-700 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">#</th>
              <th className="px-4 py-3 text-left">Line No</th>
              <th className="px-4 py-3 text-left">Andon Status</th>
              <th className="px-4 py-3 text-left">Reason</th>
              <th className="px-4 py-3 text-left">Responsible Person</th>
              <th className="px-4 py-3 text-left">Duration</th>
              <th className="px-4 py-3 text-left">Start Time</th>
              <th className="px-4 py-3 text-left">End Time</th>
              <th className="px-4 py-3 text-left">Details</th>
            </tr>
          </thead>

          <tbody>
            {displayData.length > 0 ? (
              displayData.map((item, index) => {
                const startTime = new Date(item.createdAt);
                const endTime = getEndTime(index);

                return (
                  <tr
                    key={item._id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition"
                  >
                    <td className="px-4 py-2 font-medium text-gray-700">
                      {index + 1}
                    </td>
                    <td className="px-4 py-2 font-semibold text-blue-700">
                      {getLineNo(item.deviceId)}
                    </td>
                    
                    <td className="px-4 py-2">
                      <span
                        className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${
                          item.status === 'ON' ? 'bg-red-500' : 'bg-green-500'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {getReason(item.deviceId, item.status)}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {getResponsiblePerson(item.status)}
                    </td>
                    
                    <td className="px-4 py-2 text-red-600 font-medium">
                      {durations[item._id] || '00:00:00'}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {startTime.toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {endTime}
                    </td>
                    
                    <td className="px-4 py-2">
                      <button
                        onClick={() => setSelectedRow(selectedRow === item._id ? null : item._id)}
                        className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-xs"
                      >
                        {selectedRow === item._id ? 'Hide' : 'Show'} Details
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="9" className="text-center py-4 text-gray-500">
                  No data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details Section */}
      {selectedRow && (
        <div className="mt-8">
          <h2 className="text-xl font-bold mb-4 text-blue-700">📊 Full Report Details</h2>
          <div className="overflow-x-auto shadow-lg rounded-lg border border-gray-200">
            <table className="min-w-full bg-white text-sm text-gray-800">
              <thead className="bg-green-100 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Line No</th>
                  <th className="px-4 py-3 text-left">Device ID</th>
                  <th className="px-4 py-3 text-left">Current (A)</th>
                  <th className="px-4 py-3 text-left">Andon Status</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-left">Responsible Person</th>
                  <th className="px-4 py-3 text-left">Duration</th>
                  <th className="px-4 py-3 text-left">date</th>
                  <th className="px-4 py-3 text-left">Start Time</th>
                  <th className="px-4 py-3 text-left">End Time</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item, index) => {
                  const startTime = new Date(item.createdAt);
                  const detailsDuration = getDetailsDuration(item, index);
                  const endTime = getEndTime(index);

                  return (
                    <tr
                      key={item._id}
                      className="border-b border-gray-200 hover:bg-gray-50 transition"
                    >
                      <td className="px-4 py-2 font-medium text-gray-700">
                        {index + 1}
                      </td>
                      <td className="px-4 py-2 font-semibold text-blue-700">
                        {getLineNo(item.deviceId)}
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {item.deviceId}
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {item.current || '—'}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${
                            item.status === 'ON' ? 'bg-red-500' : 'bg-green-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {getReason(item.deviceId, item.status)}
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        {getResponsiblePerson(item.status)}
                      </td>

                      {/* Details table এ PREVIOUS row এর duration show করো */}
                      <td className="px-4 py-2 text-red-600 font-medium">
                        {detailsDuration}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {startTime.toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {startTime.toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-2 text-gray-500">
                        {endTime}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}






















