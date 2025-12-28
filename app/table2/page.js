'use client';

import Link from 'next/link';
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
    fetchSummaryData();
    
    const interval = setInterval(() => {
      fetchData();
      fetchSummaryData();
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  // ✅ প্রতিটি ডিভাইসের জন্য আলাদা Duration calculation
  useEffect(() => {
    const interval = setInterval(() => {
      setDurations((prev) => {
        const updated = { ...prev };
        
        data.forEach((item) => {
          const id = item._id;
          
          if (item.status === 'ON') {
            const startTime = new Date(item.createdAt).getTime();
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
        });
        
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

  // ✅ CORRECTED: DeviceId থেকে Floor নাম বের করা
  const getFloorName = (deviceId) => {
    const parts = deviceId.split('-');
    if (parts.length >= 3) {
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

  // ✅ CORRECTED: DeviceId থেকে Line Number বের করা
  const getLineNumber = (deviceId) => {
    const parts = deviceId.split('-');
    if (parts.length >= 4) {
      return parts[3]; // Line number (4th position)
    }
    return '—';
  };

  // ✅ CORRECTED: DeviceId থেকে Reason বের করা - শুধু ON status এর জন্য
  const getReason = (deviceId, status) => {
    if (status !== 'ON') return '-';
    
    const parts = deviceId.split('-');
    console.log('DeviceId for Reason:', deviceId);
    console.log('Parts for Reason:', parts);
    
    if (parts.length >= 5) {
      const reasonNumber = parts[4]; // 5th position এ reason number
      console.log('Reason Number Found:', reasonNumber);
      
      switch(reasonNumber) {
        case '1': return 'Input Gap';
        case '2': return 'Quality Problem';
        case '3': return 'Machine Problem';
        default: return `Unknown Reason (${reasonNumber})`;
      }
    } else {
      console.log('Not enough parts in deviceId for reason:', deviceId);
    }
    return 'No Reason';
  };

  // ✅ CORRECTED: Responsible Person নির্ধারণ করা
  const getResponsiblePerson = (deviceId, status) => {
    if (status !== 'ON') return '-';
    
    const floor = getFloorName(deviceId);
    const reason = getReason(deviceId, status);
    
    console.log('Responsible Person Calculation:', { 
      deviceId, 
      floor, 
      reason 
    });
    
    // Poddo floor এর জন্য specific rules
    if (floor === 'Poddo') {
      switch(reason) {
        case 'Input Gap': return 'MR. Zahid';
        case 'Quality Problem': return 'MR. Aziz';
        case 'Machine Problem': return 'MR. Faruk';
        default: return 'Supervisor';
      }
    }
    
    // অন্যান্য floor এর জন্য default person
    return 'Floor Manager';
  };

  // ✅ NEW: শুধু unique এবং latest ডিভাইসগুলো দেখাবে
  const getUniqueLatestDevices = () => {
    const deviceMap = new Map();
    
    data.forEach(item => {
      const deviceKey = item.deviceId;
      if (!deviceMap.has(deviceKey) || new Date(item.createdAt) > new Date(deviceMap.get(deviceKey).createdAt)) {
        deviceMap.set(deviceKey, item);
      }
    });
    
    return Array.from(deviceMap.values());
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-lg font-medium text-gray-600">Loading data...</p>
      </div>
    );
  }

  // ✅ প্রতিটি ডিভাইসের সর্বশেষ status দেখাবে
  const displayData = getUniqueLatestDevices();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mt-12 mb-4 text-center text-blue-700">
        Andon Monitoring Table 
      </h1>

      {/* Today's Summary Section */}
      {summaryData && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200 shadow-sm">
          <h2 className="text-lg font-semibold text-center text-gray-800 mb-3">
             Today Summary ({new Date().toLocaleDateString()})
          </h2>
          
          
        </div>
      )}
      <Link
            href="/table2/summery"
            className="inline-block px-3 mb-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition"
            >
            Go To Summery Page
          </Link>

      <div className="overflow-x-auto shadow-lg rounded-lg border border-gray-200">
        <table className="min-w-full bg-white text-sm text-gray-800">
          <thead className="bg-blue-100 text-gray-700 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">#</th>
              <th className="px-4 py-3 text-left">Floor</th>
              <th className="px-4 py-3 text-left">Line No</th>
              <th className="px-4 py-3 text-left">Device ID</th>
              <th className="px-4 py-3 text-left">Andon Status</th>
              <th className="px-4 py-3 text-left">Reason</th>
              <th className="px-4 py-3 text-left">Responsible Person</th>
              <th className="px-4 py-3 text-left">Duration</th>
              <th className="px-4 py-3 text-left">Start Time</th>
              {/* <th className="px-4 py-3 text-left">Details</th> */}
            </tr>
          </thead>

          <tbody>
            {displayData.length > 0 ? (
              displayData.map((item, index) => {
                const startTime = new Date(item.createdAt);
                const reason = getReason(item.deviceId, item.status);
                const responsiblePerson = getResponsiblePerson(item.deviceId, item.status);

                console.log('Final Table Row:', { 
                  index: index + 1,
                  deviceId: item.deviceId, 
                  status: item.status, 
                  reason, 
                  responsiblePerson 
                });

                return (
                  <tr
                    key={item._id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition"
                  >
                    <td className="px-4 py-2 font-medium text-gray-700">
                      {index + 1}
                    </td>
                    <td className="px-4 py-2 font-semibold text-blue-700">
                      {getFloorName(item.deviceId)}
                    </td>
                    <td className="px-4 py-2 font-semibold text-blue-700">
                      {getLineNumber(item.deviceId)}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {item.deviceId}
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
                      {reason}
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      {responsiblePerson}
                    </td>
                    
                    <td className="px-4 py-2 text-red-600 font-medium">
                      {durations[item._id] || '00:00:00'}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {startTime.toLocaleTimeString()}
                    </td>
                    
                    {/* <td className="px-4 py-2">
                      <button
                        onClick={() => setSelectedRow(selectedRow === item.deviceId ? null : item.deviceId)}
                        className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-xs"
                      >
                        {selectedRow === item.deviceId ? 'Hide' : 'Show'} Details
                      </button>
                    </td> */}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="10" className="text-center py-4 text-gray-500">
                  No data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details Section - শুধু selected device এর details দেখাবে */}
      {selectedRow && (
        <div className="mt-8">
          <h2 className="text-xl font-bold mb-4 text-blue-700">
            📊 Full Report Details - {selectedRow}
          </h2>
          <div className="overflow-x-auto shadow-lg rounded-lg border border-gray-200">
            <table className="min-w-full bg-white text-sm text-gray-800">
              <thead className="bg-green-100 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Floor</th>
                  <th className="px-4 py-3 text-left">Line No</th>
                  <th className="px-4 py-3 text-left">Device ID</th>
                  <th className="px-4 py-3 text-left">Current (A)</th>
                  <th className="px-4 py-3 text-left">Andon Status</th>
                  <th className="px-4 py-3 text-left">Reason</th>
                  <th className="px-4 py-3 text-left">Responsible Person</th>
                  <th className="px-4 py-3 text-left">Duration</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Start Time</th>
                </tr>
              </thead>
              <tbody>
                {data
                  .filter(item => item.deviceId === selectedRow && item.status === 'ON')
                  .map((item, index) => {
                    const startTime = new Date(item.createdAt);
                    const reason = getReason(item.deviceId, item.status);
                    const responsiblePerson = getResponsiblePerson(item.deviceId, item.status);
                    
                    return (
                      <tr
                        key={item._id}
                        className="border-b border-gray-200 hover:bg-gray-50 transition"
                      >
                        <td className="px-4 py-2 font-medium text-gray-700">
                          {index + 1}
                        </td>
                        <td className="px-4 py-2 font-semibold text-blue-700">
                          {getFloorName(item.deviceId)}
                        </td>
                        <td className="px-4 py-2 font-semibold text-blue-700">
                          {getLineNumber(item.deviceId)}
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
                          {reason}
                        </td>
                        <td className="px-4 py-2 text-gray-700">
                          {responsiblePerson}
                        </td>
                        <td className="px-4 py-2 text-red-600 font-medium">
                          {durations[item._id] || '00:00:00'}
                        </td>
                        <td className="px-4 py-2 text-gray-500">
                          {startTime.toLocaleDateString()}
                        </td>
                        <td className="px-4 py-2 text-gray-500">
                          {startTime.toLocaleTimeString()}
                        </td>
                      </tr>
                    );
                  })
                }
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}