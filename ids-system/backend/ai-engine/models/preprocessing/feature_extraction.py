import numpy as np
import hashlib
from typing import Dict, Any

class FeatureExtractor:
    """
    Extract features from network traffic for IDS
    """
    
    def __init__(self):
        self.feature_names = [
            'packet_size', 'flow_duration', 'fwd_packets', 'bwd_packets',
            'fwd_bytes', 'bwd_bytes', 'packet_rate', 'byte_rate',
            'fwd_packet_rate', 'bwd_packet_rate', 'protocol_encoded',
            'flag_count', 'packet_size_mean', 'packet_size_std'
        ]
        
        # Protocol mapping
        self.protocol_map = {'TCP': 0, 'UDP': 1, 'ICMP': 2, 'HTTP': 3, 'HTTPS': 4}
        
    def extract_features(self, traffic_data: Dict[str, Any]) -> Dict[str, float]:
        """
        Extract relevant features from traffic data
        """
        features = {}
        
        # Basic features
        features['packet_size'] = float(traffic_data.get('packet_size', 0))
        features['flow_duration'] = float(traffic_data.get('flow_duration', 0))
        features['fwd_packets'] = float(traffic_data.get('fwd_packets', 0))
        features['bwd_packets'] = float(traffic_data.get('bwd_packets', 0))
        features['fwd_bytes'] = float(traffic_data.get('fwd_bytes', 0))
        features['bwd_bytes'] = float(traffic_data.get('bwd_bytes', 0))
        
        # Derived features
        total_packets = features['fwd_packets'] + features['bwd_packets']
        total_bytes = features['fwd_bytes'] + features['bwd_bytes']
        
        features['packet_rate'] = total_packets / features['flow_duration'] if features['flow_duration'] > 0 else 0
        features['byte_rate'] = total_bytes / features['flow_duration'] if features['flow_duration'] > 0 else 0
        features['fwd_packet_rate'] = features['fwd_packets'] / features['flow_duration'] if features['flow_duration'] > 0 else 0
        features['bwd_packet_rate'] = features['bwd_packets'] / features['flow_duration'] if features['flow_duration'] > 0 else 0
        
        # Protocol encoding
        protocol = traffic_data.get('protocol', 'TCP')
        features['protocol_encoded'] = float(self.protocol_map.get(protocol, 0))
        
        # Flag features
        flags = traffic_data.get('flags', {})
        features['flag_count'] = float(sum(flags.values()))
        
        # Statistical features (simplified)
        features['packet_size_mean'] = features['packet_size']
        features['packet_size_std'] = features['packet_size'] * 0.1  # Placeholder
        
        # IP-based features (hash for anonymity)
        source_ip = traffic_data.get('source_ip', '0.0.0.0')
        features['source_ip_hash'] = float(int(hashlib.md5(source_ip.encode()).hexdigest()[:8], 16) % 1000) / 1000.0
        
        return features
    
    def normalize_features(self, features: Dict[str, float]) -> np.ndarray:
        """
        Normalize features to [0, 1] range
        """
        # Simple min-max normalization with predefined ranges
        ranges = {
            'packet_size': (0, 1500),
            'flow_duration': (0, 10000),
            'fwd_packets': (0, 1000),
            'bwd_packets': (0, 1000),
            'fwd_bytes': (0, 100000),
            'bwd_bytes': (0, 100000),
            'packet_rate': (0, 1000),
            'byte_rate': (0, 100000),
            'fwd_packet_rate': (0, 500),
            'bwd_packet_rate': (0, 500),
            'protocol_encoded': (0, 4),
            'flag_count': (0, 20),
            'packet_size_mean': (0, 1500),
            'packet_size_std': (0, 500)
        }
        
        normalized = []
        for name, value in features.items():
            if name in ranges and name != 'source_ip_hash':
                min_val, max_val = ranges[name]
                if max_val > min_val:
                    norm_val = (value - min_val) / (max_val - min_val)
                    normalized.append(np.clip(norm_val, 0, 1))
                else:
                    normalized.append(0)
            elif name == 'source_ip_hash':
                normalized.append(value)
            else:
                normalized.append(0)
                
        return np.array(normalized)
    
    def create_sequence(self, features_window):
        """
        Create sequence for LSTM input
        """
        return np.array(features_window)