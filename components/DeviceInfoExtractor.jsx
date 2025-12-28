'use client';

import React from 'react';

/**
 * DeviceBasicInfo Component
 * Device ID থেকে শুধুমাত্র Device ID, Line, Floor extract করে
 * 
 * Props:
 * - deviceId: ডিভাইস আইডি (string, required)
 * - showDeviceId: ডিভাইস আইডি দেখাবে কি না (default: true)
 * - variant: 'compact', 'table', 'card' (default: 'compact')
 * - className: অতিরিক্ত ক্লাস
 * 
 * Usage:
 * <DeviceBasicInfo deviceId="ESP32-ACS712-1-4-2" />
 */

const DeviceBasicInfo = ({ 
  deviceId, 
  showDeviceId = true,
  variant = 'compact',
  className = ''
}) => {
  // ✅ Helper function: DeviceId থেকে Floor নাম বের করা
  const getFloorName = (id) => {
    if (!id) return 'Unknown';
    const parts = id.split('-');
    if (parts.length >= 3) {
      const floorNumber = parts[2];
      switch(floorNumber) {
        case '1': return 'Poddo';
        case '2': return 'Shapla';
        case '3': return 'Kodom';
        case '4': return 'Belly';
        default: return `Floor ${floorNumber}`;
      }
    }
    return 'Unknown';
  };

  // ✅ Helper function: DeviceId থেকে Line Number বের করা
  const getLineNumber = (id) => {
    if (!id) return '—';
    const parts = id.split('-');
    if (parts.length >= 4) {
      return `Line ${parts[3]}`;
    }
    return 'Line —';
  };

  // ✅ সকল তথ্য একটি object হিসেবে পেতে
  const getDeviceInfo = () => {
    return {
      deviceId: deviceId,
      floor: getFloorName(deviceId),
      line: getLineNumber(deviceId),
      rawLine: deviceId?.split('-')[3] || '—'
    };
  };

  const deviceInfo = getDeviceInfo();

  // যদি deviceId না থাকে
  if (!deviceId) {
    return (
      <div className={`text-gray-400 italic ${className}`}>
        No Device ID
      </div>
    );
  }

  // ✅ Variant: Compact (Default)
  if (variant === 'compact') {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
          {deviceInfo.floor}
        </span>
        <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-semibold">
          {deviceInfo.line}
        </span>
        {showDeviceId && (
          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-mono">
            {deviceId}
          </span>
        )}
      </div>
    );
  }

  // ✅ Variant: Table Row
  if (variant === 'table') {
    return (
      <div className={`grid grid-cols-3 gap-1 text-sm ${className}`}>
        <div className="text-center px-2 py-1 bg-blue-50 text-blue-700 rounded font-medium">
          {deviceInfo.floor}
        </div>
        <div className="text-center px-2 py-1 bg-green-50 text-green-700 rounded font-medium">
          {deviceInfo.line}
        </div>
        {showDeviceId && (
          <div className="text-center px-2 py-1 bg-gray-50 text-gray-600 rounded font-mono text-xs truncate">
            {deviceId}
          </div>
        )}
      </div>
    );
  }

  // ✅ Variant: Card
  if (variant === 'card') {
    return (
      <div className={`p-3 bg-white rounded-lg border shadow-sm ${className}`}>
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          <h3 className="font-bold text-gray-700">Device Information</h3>
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-gray-500 text-sm">Floor:</span>
            <span className="font-semibold text-blue-600">{deviceInfo.floor}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-500 text-sm">Line:</span>
            <span className="font-semibold text-green-600">{deviceInfo.line}</span>
          </div>
          
          {showDeviceId && (
            <div className="pt-2 border-t">
              <span className="text-gray-500 text-sm block mb-1">Device ID:</span>
              <code className="text-xs bg-gray-100 p-2 rounded block truncate text-gray-700">
                {deviceId}
              </code>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ✅ Variant: Simple Text
  if (variant === 'text') {
    return (
      <div className={`text-sm ${className}`}>
        <span className="font-medium text-blue-600">{deviceInfo.floor}</span>
        {' • '}
        <span className="font-medium text-green-600">{deviceInfo.line}</span>
        {showDeviceId && (
          <>
            {' • '}
            <span className="text-gray-500 text-xs font-mono">({deviceId})</span>
          </>
        )}
      </div>
    );
  }

  // Default return
  return (
    <div className={className}>
      <div className="font-semibold text-blue-700">{deviceInfo.floor}</div>
      <div className="text-green-600">{deviceInfo.line}</div>
      {showDeviceId && (
        <div className="text-xs text-gray-500 mt-1 truncate">{deviceId}</div>
      )}
    </div>
  );
};

// ✅ Hook হিসেবে ব্যবহারের জন্য
export const useDeviceBasicInfo = (deviceId) => {
  const getFloorName = (id) => {
    if (!id) return 'Unknown';
    const parts = id.split('-');
    if (parts.length >= 3) {
      const floorNumber = parts[2];
      switch(floorNumber) {
        case '1': return 'Poddo';
        case '2': return 'Shapla';
        case '3': return 'Kodom';
        case '4': return 'Belly';
        default: return `Floor ${floorNumber}`;
      }
    }
    return 'Unknown';
  };

  const getLineNumber = (id) => {
    if (!id) return '—';
    const parts = id.split('-');
    if (parts.length >= 4) {
      return parts[3];
    }
    return '—';
  };

  return {
    deviceId: deviceId,
    floor: getFloorName(deviceId),
    floorNumber: deviceId?.split('-')[2] || null,
    line: getLineNumber(deviceId),
    lineNumber: deviceId?.split('-')[3] || null,
    fullDeviceInfo: {
      deviceId,
      floor: getFloorName(deviceId),
      line: getLineNumber(deviceId),
      parts: deviceId?.split('-') || []
    }
  };
};

export default DeviceBasicInfo;