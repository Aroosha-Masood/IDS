import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Title, Tooltip } from 'chart.js';
import { motion } from 'framer-motion';
import {
    Activity, AlertTriangle, CheckCircle,
    Shield
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Line, Pie } from 'react-chartjs-2';
import { useSelector } from 'react-redux';
import StatsCard from '../components/StatsCard';
import ThreatTable from '../components/ThreatTable';
import api from '../services/api';
import socketService from '../services/socket';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalThreats: 0,
    criticalThreats: 0,
    highThreats: 0,
    mediumThreats: 0,
    lowThreats: 0,
    falsePositiveRate: 0,
    accuracy: 98.45
  });
  const [recentThreats, setRecentThreats] = useState([]);
  const [trafficData, setTrafficData] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    fetchDashboardData();
    
    // Connect to WebSocket for real-time updates
    socketService.connect();
    socketService.on('new_threat', handleNewThreat);
    
    return () => {
      socketService.disconnect();
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, threatsRes] = await Promise.all([
        api.get('/threats/stats'),
        api.get('/threats?limit=5')
      ]);
      
      setStats(prev => ({ ...prev, ...statsRes.data }));
      setRecentThreats(threatsRes.data.threats);
      
      // Generate mock traffic data for chart
      generateMockTrafficData();
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  const handleNewThreat = (threat) => {
    setRecentThreats(prev => [threat, ...prev].slice(0, 5));
    // Update stats dynamically
    setStats(prev => ({
      ...prev,
      totalThreats: prev.totalThreats + 1,
      [threat.severity.toLowerCase() + 'Threats']: prev[threat.severity.toLowerCase() + 'Threats'] + 1
    }));
  };

  const generateMockTrafficData = () => {
    const labels = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    const data = labels.map(() => Math.floor(Math.random() * 100) + 20);
    setTrafficData({ labels, data });
  };

  const lineChartData = {
    labels: trafficData.labels || [],
    datasets: [
      {
        label: 'Network Traffic (Mbps)',
        data: trafficData.data || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      }
    ]
  };

  const pieChartData = {
    labels: ['DDoS', 'Brute Force', 'Port Scan', 'SQL Injection', 'Others'],
    datasets: [
      {
        data: [35, 25, 20, 12, 8],
        backgroundColor: [
          '#ef4444',
          '#f59e0b',
          '#eab308',
          '#8b5cf6',
          '#6b7280'
        ]
      }
    ]
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Welcome back, {user?.username}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time network security monitoring dashboard
          </p>
        </div>
        <div className="flex space-x-2">
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            System Active
          </span>
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
            AI Engine Online
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Threats"
          value={stats.totalThreats}
          icon={Shield}
          color="blue"
          trend="+12%"
        />
        <StatsCard
          title="Critical Threats"
          value={stats.criticalThreats}
          icon={AlertTriangle}
          color="red"
          trend="+5%"
        />
        <StatsCard
          title="False Positive Rate"
          value={`${stats.falsePositiveRate}%`}
          icon={CheckCircle}
          color="green"
          trend="-2%"
        />
        <StatsCard
          title="System Accuracy"
          value={`${stats.accuracy}%`}
          icon={Activity}
          color="purple"
          trend="+0.5%"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
        >
          <h3 className="text-lg font-semibold mb-4">Network Traffic Analysis</h3>
          <Line data={lineChartData} options={{ responsive: true }} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
        >
          <h3 className="text-lg font-semibold mb-4">Attack Distribution</h3>
          <div className="h-64">
            <Pie data={pieChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </motion.div>
      </div>

      {/* Recent Threats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden"
      >
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold">Recent Threats</h3>
        </div>
        <ThreatTable threats={recentThreats} />
      </motion.div>

      {/* Live Alert Feed */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Live Alert Feed</h3>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">Real-time monitoring</span>
          </div>
        </div>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {recentThreats.map((threat, idx) => (
            <div key={idx} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    threat.severity === 'CRITICAL' ? 'bg-red-500' :
                    threat.severity === 'HIGH' ? 'bg-orange-500' :
                    threat.severity === 'MEDIUM' ? 'bg-yellow-500' : 'bg-blue-500'
                  }`}></div>
                  <span className="font-medium">{threat.attack_type}</span>
                  <span className="text-sm text-gray-600">from {threat.source_ip}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    threat.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                    threat.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                    threat.severity === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {threat.severity}
                  </span>
                  <span className="text-sm text-gray-500">
                    {new Date(threat.detected_at).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;