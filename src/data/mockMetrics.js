export const ROUNDS_METRICS = [
  { round: "R1", accuracy: 64.2, loss: 0.72, bank1Acc: 66.1, bank2Acc: 65.5, bank3Acc: 63.4, bank4Acc: 62.0, bank5Acc: 61.2 },
  { round: "R2", accuracy: 69.5, loss: 0.64, bank1Acc: 71.0, bank2Acc: 70.4, bank3Acc: 68.8, bank4Acc: 67.2, bank5Acc: 66.0 },
  { round: "R3", accuracy: 73.8, loss: 0.58, bank1Acc: 75.3, bank2Acc: 74.9, bank3Acc: 73.1, bank4Acc: 71.8, bank5Acc: 70.5 },
  { round: "R4", accuracy: 77.2, loss: 0.51, bank1Acc: 78.6, bank2Acc: 78.1, bank3Acc: 76.5, bank4Acc: 75.0, bank5Acc: 73.9 },
  { round: "R5", accuracy: 80.1, loss: 0.46, bank1Acc: 81.4, bank2Acc: 81.0, bank3Acc: 79.7, bank4Acc: 78.2, bank5Acc: 76.8 },
  { round: "R6", accuracy: 82.4, loss: 0.42, bank1Acc: 83.5, bank2Acc: 83.1, bank3Acc: 82.0, bank4Acc: 80.5, bank5Acc: 79.2 },
  { round: "R7", accuracy: 84.3, loss: 0.38, bank1Acc: 85.2, bank2Acc: 84.9, bank3Acc: 83.8, bank4Acc: 82.4, bank5Acc: 81.1 },
  { round: "R8", accuracy: 85.9, loss: 0.35, bank1Acc: 86.8, bank2Acc: 86.4, bank3Acc: 85.3, bank4Acc: 84.1, bank5Acc: 82.7 },
  { round: "R9", accuracy: 87.1, loss: 0.32, bank1Acc: 88.0, bank2Acc: 87.6, bank3Acc: 86.6, bank4Acc: 85.4, bank5Acc: 84.0 },
  { round: "R10", accuracy: 88.2, loss: 0.29, bank1Acc: 89.1, bank2Acc: 88.7, bank3Acc: 87.7, bank4Acc: 86.5, bank5Acc: 85.1 },
  { round: "R11", accuracy: 89.0, loss: 0.27, bank1Acc: 89.9, bank2Acc: 89.5, bank3Acc: 88.5, bank4Acc: 87.3, bank5Acc: 85.9 },
  { round: "R12", accuracy: 89.7, loss: 0.25, bank1Acc: 90.6, bank2Acc: 90.2, bank3Acc: 89.1, bank4Acc: 88.0, bank5Acc: 86.5 },
  { round: "R13", accuracy: 90.3, loss: 0.23, bank1Acc: 91.1, bank2Acc: 90.8, bank3Acc: 89.7, bank4Acc: 88.6, bank5Acc: 87.1 },
  { round: "R14", accuracy: 90.8, loss: 0.22, bank1Acc: 91.6, bank2Acc: 91.2, bank3Acc: 90.1, bank4Acc: 89.1, bank5Acc: 87.6 },
  { round: "R15", accuracy: 91.2, loss: 0.20, bank1Acc: 92.0, bank2Acc: 91.6, bank3Acc: 90.4, bank4Acc: 89.4, bank5Acc: 88.0 },
  { round: "R16", accuracy: 91.5, loss: 0.19, bank1Acc: 92.2, bank2Acc: 91.8, bank3Acc: 90.6, bank4Acc: 89.6, bank5Acc: 88.2 },
  { round: "R17", accuracy: 91.7, loss: 0.186, bank1Acc: 92.3, bank2Acc: 91.9, bank3Acc: 90.7, bank4Acc: 89.6, bank5Acc: 88.3 },
  { round: "R18", accuracy: 91.8, loss: 0.184, bank1Acc: 92.4, bank2Acc: 92.0, bank3Acc: 90.8, bank4Acc: 89.6, bank5Acc: 88.4 }
];

export const COMMUNICATION_SAVINGS = [
  { mode: "Traditional Single-Server (Raw Financial Data)", dataTransferredMB: 4850, privacyScore: 20, latencySec: 460 },
  { mode: "Federated Learning (Encrypted Gradients)", dataTransferredMB: 19.2, privacyScore: 99.8, latencySec: 32 }
];

export const RESOURCE_TELEMETRY = [
  { time: "00:00", cpu: 32, ram: 54, network: 0.4 },
  { time: "05:00", cpu: 45, ram: 58, network: 1.2 },
  { time: "10:00", cpu: 78, ram: 69, network: 2.8 },
  { time: "15:00", cpu: 62, ram: 65, network: 1.6 },
  { time: "20:00", cpu: 41, ram: 60, network: 0.8 },
  { time: "25:00", cpu: 52, ram: 63, network: 1.3 }
];
