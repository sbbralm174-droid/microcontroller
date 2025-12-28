// app/daily-production/page.js
'use client';

import { useState, useRef, useEffect } from 'react';
import { parseQRData } from '@/utils/qrGenerator';

export default function DailyProductionPage() {
  // Form state
  const [formData, setFormData] = useState({
    buyer: '',
    style: '',
    supervisor: '',
    floor: '',
    line: ''
  });

  // Table state
  const [tableData, setTableData] = useState([]);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const [scannerError, setScannerError] = useState('');

  // Available options (you can fetch these from APIs)
  const [availableOptions, setAvailableOptions] = useState({
    buyers: [],
    styles: [],
    supervisors: [],
    floors: [],
    lines: [],
    processes: []
  });

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // Fetch buyers, styles, etc. from your APIs
      const [buyersRes, stylesRes] = await Promise.all([
        fetch('/api/buyers'),
        fetch('/api/styles')
      ]);
      
      const buyers = await buyersRes.json();
      const styles = await stylesRes.json();
      
      setAvailableOptions(prev => ({
        ...prev,
        buyers,
        styles,
        supervisors: ['Supervisor 1', 'Supervisor 2', 'Supervisor 3'],
        floors: ['Floor 1', 'Floor 2', 'Floor 3'],
        lines: ['Line 1', 'Line 2', 'Line 3', 'Line 4'],
        processes: ['Sewing', 'Cutting', 'Finishing', 'Packing']
      }));
    } catch (error) {
      console.error('Error fetching initial data:', error);
    }
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const startScanner = async () => {
    setScanning(true);
    setScannerError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      videoRef.current.srcObject = stream;
    } catch (error) {
      setScannerError('Camera access denied or not available');
      setScanning(false);
    }
  };

  const stopScanner = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setScanning(false);
  };

  const handleQRScan = async (qrData) => {
    try {
      const parsedData = parseQRData(qrData);
      
      if (parsedData.type === 'operator') {
        await handleOperatorScan(parsedData);
      } else if (parsedData.type === 'machine') {
        await handleMachineScan(parsedData);
      }
    } catch (error) {
      setScannerError('Invalid QR code: ' + error.message);
    }
  };

  const handleOperatorScan = async (operatorData) => {
    try {
      // Fetch operator details
      const response = await fetch(`/api/operators/${operatorData.id || operatorData.operatorId}`);
      const operator = await response.json();

      // Check if operator already exists in table
      const existingIndex = tableData.findIndex(row => 
        row.operator?.operatorId === operator.operatorId
      );

      if (existingIndex >= 0) {
        setScannerError('Operator already exists in the table');
        return;
      }

      // Add new row with operator data
      const newRow = {
        operator: {
          _id: operator._id,
          operatorId: operator.operatorId,
          name: operator.name,
          designation: operator.designation
        },
        uniqueMachine: '',
        process: '',
        workAs: 'operator',
        target: 0,
        allowedProcesses: operator.allowedProcesses || {}
      };

      setTableData(prev => [...prev, newRow]);
      setScannerError('');
    } catch (error) {
      setScannerError('Error fetching operator details');
    }
  };

  const handleMachineScan = async (machineData) => {
    try {
      // Fetch machine details
      const response = await fetch(`/api/machines/${machineData.id || machineData.uniqueId}`);
      const machine = await response.json();

      // Find the last row without a machine
      const lastRowIndex = tableData.length - 1;
      
      if (lastRowIndex < 0) {
        setScannerError('Please scan operator first');
        return;
      }

      const lastRow = tableData[lastRowIndex];
      
      if (lastRow.uniqueMachine === machine.uniqueId) {
        setScannerError('Same machine already assigned to this operator');
        return;
      }

      if (lastRow.uniqueMachine && lastRow.uniqueMachine !== '') {
        setScannerError('This operator already has a machine assigned');
        return;
      }

      // Update the last row with machine data
      const updatedData = [...tableData];
      updatedData[lastRowIndex] = {
        ...updatedData[lastRowIndex],
        uniqueMachine: machine.uniqueId,
        machineType: machine.machineType.name
      };

      setTableData(updatedData);
      setScannerError('');
    } catch (error) {
      setScannerError('Error fetching machine details');
    }
  };

  const handleTableChange = (index, field, value) => {
    const updatedData = [...tableData];
    updatedData[index] = {
      ...updatedData[index],
      [field]: value
    };
    setTableData(updatedData);
  };

  const removeRow = (index) => {
    setTableData(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    try {
      const productionData = tableData.map(row => ({
        ...formData,
        operator: row.operator,
        uniqueMachine: row.uniqueMachine,
        process: row.process,
        workAs: row.workAs,
        target: row.target,
        machineType: row.machineType,
        date: new Date()
      }));

      const response = await fetch('/api/daily-production', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productionData),
      });

      if (response.ok) {
        alert('Production data saved successfully!');
        setTableData([]);
        setFormData({
          buyer: '',
          style: '',
          supervisor: '',
          floor: '',
          line: ''
        });
      } else {
        throw new Error('Failed to save data');
      }
    } catch (error) {
      alert('Error saving production data: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Daily Production Entry</h1>
        
        {/* Header Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Buyer</label>
              <select 
                value={formData.buyer}
                onChange={(e) => handleFormChange('buyer', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select Buyer</option>
                {availableOptions.buyers.map(buyer => (
                  <option key={buyer._id} value={buyer._id}>{buyer.name}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Style</label>
              <select 
                value={formData.style}
                onChange={(e) => handleFormChange('style', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select Style</option>
                {availableOptions.styles.map(style => (
                  <option key={style._id} value={style._id}>{style.name}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supervisor</label>
              <select 
                value={formData.supervisor}
                onChange={(e) => handleFormChange('supervisor', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select Supervisor</option>
                {availableOptions.supervisors.map(sup => (
                  <option key={sup} value={sup}>{sup}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Floor</label>
              <select 
                value={formData.floor}
                onChange={(e) => handleFormChange('floor', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select Floor</option>
                {availableOptions.floors.map(floor => (
                  <option key={floor} value={floor}>{floor}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Line</label>
              <select 
                value={formData.line}
                onChange={(e) => handleFormChange('line', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select Line</option>
                {availableOptions.lines.map(line => (
                  <option key={line} value={line}>{line}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scanner Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">QR Scanner</h2>
            {!scanning ? (
              <button
                onClick={startScanner}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Start Scanner
              </button>
            ) : (
              <button
                onClick={stopScanner}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
              >
                Stop Scanner
              </button>
            )}
          </div>

          {scannerError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {scannerError}
            </div>
          )}

          {scanning && (
            <div className="relative">
              <video
                ref={videoRef}
                className="w-full h-64 object-cover rounded-lg"
                autoPlay
                playsInline
              />
              <div className="absolute inset-0 border-2 border-blue-500 rounded-lg pointer-events-none"></div>
              
              {/* Simple QR Scanner - For production, use a proper QR library like jsQR */}
              <QRScanner 
                videoRef={videoRef}
                onScan={handleQRScan}
                onError={(error) => setScannerError(error)}
              />
            </div>
          )}
        </div>

        {/* Production Table */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Production Details</h2>
          
          {tableData.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Scan operator QR codes to add rows to the table
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full table-auto">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Operator</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Machine</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Process</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Work As</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Target</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {tableData.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        <div>
                          <div className="font-medium">{row.operator.name}</div>
                          <div className="text-sm text-gray-500">{row.operator.operatorId}</div>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        {row.uniqueMachine || 'Scan machine QR code'}
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={row.process}
                          onChange={(e) => handleTableChange(index, 'process', e.target.value)}
                          className="w-full p-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Select Process</option>
                          {Object.keys(row.allowedProcesses || {}).map(process => (
                            <option key={process} value={process}>{process}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={row.workAs}
                          onChange={(e) => handleTableChange(index, 'workAs', e.target.value)}
                          className="w-full p-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="operator">Operator</option>
                          <option value="helper">Helper</option>
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          value={row.target}
                          onChange={(e) => handleTableChange(index, 'target', parseInt(e.target.value) || 0)}
                          className="w-full p-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <button
                          onClick={() => removeRow(index)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tableData.length > 0 && (
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSubmit}
                disabled={!formData.buyer || !formData.style || !formData.supervisor || !formData.floor || !formData.line}
                className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                Save Production Data
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Simple QR Scanner Component (you might want to use a proper library)
const QRScanner = ({ videoRef, onScan, onError }) => {
  useEffect(() => {
    const scanInterval = setInterval(() => {
      // This is a simplified version. In production, use jsQR or similar library
      // For now, we'll simulate scanning with manual input
    }, 1000);

    return () => clearInterval(scanInterval);
  }, [onScan, onError]);

  return null;
};