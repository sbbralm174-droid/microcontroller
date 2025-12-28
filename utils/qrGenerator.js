// utils/qrGenerator.js

// For Operator QR Code
export const generateOperatorQRData = (operator) => {
  return JSON.stringify({
    type: 'operator',
    id: operator._id,
    operatorId: operator.operatorId,
    name: operator.name,
    designation: operator.designation
  });
};

// For Machine QR Code
export const generateMachineQRData = (machine) => {
  return JSON.stringify({
    type: 'machine',
    id: machine._id,
    uniqueId: machine.uniqueId,
    machineType: machine.machineType.name
  });
};

// QR Code Scanner Parser
export const parseQRData = (qrData) => {
  try {
    return JSON.parse(qrData);
  } catch (error) {
    // If it's not JSON, check if it's a simple ID format
    if (qrData.includes('OPERATOR-')) {
      return {
        type: 'operator',
        operatorId: qrData
      };
    } else if (qrData.includes('LOCK STITCH-') || qrData.includes('MACHINE-')) {
      return {
        type: 'machine',
        uniqueId: qrData
      };
    }
    throw new Error('Invalid QR code format');
  }
};