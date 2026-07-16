import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Database, Pause, Play, Shield } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import socketService from '../services/socket';

const LiveDetection = () => {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [packets, setPackets] = useState([]);
  const [currentPrediction, setCurrentPrediction] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    threats: 0,
    benign: 0,
    avgConfidence: 0
  });
  
  const wsRef = useRef(null);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    // Setup WebSocket for live packet capture
    setupWebSocket();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const setupWebSocket = () => {
    // For demo, we'll simulate packet capture
    wsRef.current = {
      send: (data) => console.log('Sending:', data),
      close: () => console.log('Closing connection')
    };
  };

  const startMonitoring = () => {
    setIsMonitoring(true);
    startPacketCapture();
    toast.success('Live monitoring started');
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    toast.info('Monitoring stopped');
  };

  const startPacketCapture = () => {
    const capturePacket = async () => {
      if (!isMonitoring) return;

      // Simulate packet capture
      const mockPacket = generateMockPacket();
      
      // Send to AI engine for prediction
      try {
        const response = await api.post('/ml/predict', mockPacket);
        const prediction = response.data;
        
        setCurrentPrediction(prediction);
        setPackets(prev => [{
          ...mockPacket,
          prediction,
          timestamp: new Date()
        }, ...prev].slice(0, 50));
        
        setStats(prev => {
          const isThreat = prediction.attack_type !== 'Benign';
          return {
            total: prev.total + 1,
            threats: prev.threats + (isThreat ? 1 : 0),
            benign: prev.benign + (!isThreat ? 1 : 0),
            avgConfidence: (prev.avgConfidence * prev.total + prediction.confidence) / (prev.total + 1)
          };
        });
        
        // Emit alert if threat detected
        if (prediction.attack_type !== 'Benign') {
          socketService.emit('threat_detected', {
            ...mockPacket,
            prediction
          });
        }
        
        // Update visualization
        updateVisualization(prediction);
        
      } catch (error) {
        console.error('Prediction error:', error);
      }
      
      // Schedule next capture
      animationRef.current = setTimeout(capturePacket, 1000);
    };
    
    capturePacket();
  };

  const generateMockPacket = () => {
    const protocols = ['TCP', 'UDP', 'ICMP', 'HTTP', 'HTTPS'];
    const ips = Array.from({ length: 5 }, () => 
      `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
    );
    
    return {
      source_ip: ips[Math.floor(Math.random() * ips.length)],
      destination_ip: ips[Math.floor(Math.random() * ips.length)],
      protocol: protocols[Math.floor(Math.random() * protocols.length)],
      packet_size: Math.floor(Math.random() * 1500) + 64,
      flow_duration: Math.random() * 100,
      fwd_packets: Math.floor(Math.random() * 100),
      bwd_packets: Math.floor(Math.random() * 100),
      fwd_bytes: Math.floor(Math.random() * 10000),
      bwd_bytes: Math.floor(Math.random() * 10000),
      flags: {
        SYN: Math.random() > 0.5 ? 1 : 0,
        ACK: Math.random() > 0.5 ? 1 : 0,
        FIN: Math.random() > 0.9 ? 1 : 0,
        RST: Math.random() > 0.95 ? 1 : 0
      }
    };
  };

  const updateVisualization = (prediction) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, 0, width, height);
    
    // Draw waveform based on confidence
    const confidence = prediction.confidence;
    const isThreat = prediction.attack_type !== 'Benign';
    
    ctx.beginPath();
    ctx.strokeStyle = isThreat ? '#ef4444' : '#10b981';
    ctx.lineWidth = 2;
    
    for (let x = 0; x < width; x++) {
      const y = height / 2 + Math.sin(x * 0.05 + Date.now() * 0.005) * (confidence * height / 2);
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Live Detection
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time packet analysis and threat detection
          </p>
        </div>
        <button
          onClick={isMonitoring ? stopMonitoring : startMonitoring}
          className={`px-6 py-3 rounded-lg font-medium flex items-center space-x-2 ${
            isMonitoring
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          } transition-colors`}
        >
          {isMonitoring ? (
            <>
              <Pause className="w-5 h-5" />
              <span>Stop Monitoring</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              <span>Start Monitoring</span>
            </>
          )}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Total Packets</p>
              <p className="text-2xl font-bold mt-1">{stats.total}</p>
            </div>
            <Database className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Threats Detected</p>
              <p className="text-2xl font-bold mt-1 text-red-600">{stats.threats}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Benign Traffic</p>
              <p className="text-2xl font-bold mt-1 text-green-600">{stats.benign}</p>
            </div>
            <Shield className="w-8 h-8 text-green-500" />
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Avg Confidence</p>
              <p className="text-2xl font-bold mt-1">{(stats.avgConfidence * 100).toFixed(1)}%</p>
            </div>
            <Activity className="w-8 h-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Visualization Canvas */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4">Real-time Traffic Analysis</h3>
        <canvas
          ref={canvasRef}
          width={800}
          height={200}
          className="w-full h-48 bg-black rounded-lg"
        />
      </div>

      {/* Current Prediction */}
      {currentPrediction && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`p-6 rounded-xl shadow-sm ${
            currentPrediction.attack_type !== 'Benign'
              ? 'bg-red-50 dark:bg-red-900/20 border-2 border-red-500'
              : 'bg-green-50 dark:bg-green-900/20 border-2 border-green-500'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Latest Detection</p>
              <h2 className="text-2xl font-bold mt-1">{currentPrediction.attack_type}</h2>
              <p className="mt-2">
                Confidence: <span className="font-bold">{(currentPrediction.confidence * 100).toFixed(1)}%</span>
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">
                {currentPrediction.attack_type !== 'Benign' ? '⚠️' : '✅'}
              </div>
              <p className="text-sm font-medium">{currentPrediction.severity}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Packet History */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold">Packet History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source IP</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Protocol</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Attack Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {packets.slice(0, 10).map((packet, idx) => (
                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 text-sm">{packet.timestamp.toLocaleTimeString()}</td>
                  <td className="px-6 py-4 text-sm font-mono">{packet.source_ip}</td>
                  <td className="px-6 py-4 text-sm">{packet.protocol}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      packet.prediction.attack_type !== 'Benign'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {packet.prediction.attack_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">{(packet.prediction.confidence * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LiveDetection;