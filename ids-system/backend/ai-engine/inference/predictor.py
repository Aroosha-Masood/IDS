import numpy as np
from typing import Tuple, Dict
import random

class ThreatPredictor:
    """
    Threat prediction service
    """
    
    def __init__(self):
        self.attack_classes = [
            'Benign',
            'DDoS',
            'Brute Force',
            'Botnet',
            'Web Attack',
            'Port Scan',
            'Infiltration',
            'SQL Injection',
            'XSS'
        ]
        
        # Feature importance weights (simplified)
        self.feature_weights = {
            'packet_size': 0.15,
            'flow_duration': 0.10,
            'packet_rate': 0.20,
            'byte_rate': 0.15,
            'protocol_encoded': 0.05,
            'flag_count': 0.25,
            'packet_size_std': 0.10
        }
    
    def predict(self, features: Dict[str, float]) -> Tuple[str, float]:
        """
        Predict attack type from features
        """
        # For demo purposes, use a rule-based approach with random confidence
        # In production, this would use the actual TensorFlow model
        
        packet_rate = features.get('packet_rate', 0)
        flag_count = features.get('flag_count', 0)
        byte_rate = features.get('byte_rate', 0)
        
        # Rule-based detection logic
        if packet_rate > 500 or byte_rate > 50000:
            attack_type = 'DDoS'
            confidence = min(0.95, 0.7 + (packet_rate / 2000))
        elif flag_count > 10:
            attack_type = 'Port Scan'
            confidence = min(0.90, 0.6 + (flag_count / 30))
        elif features.get('flow_duration', 0) < 10 and features.get('fwd_packets', 0) > 50:
            attack_type = 'Brute Force'
            confidence = 0.85
        elif 'SQL' in str(features):
            attack_type = 'SQL Injection'
            confidence = 0.92
        else:
            # Random selection for demo
            random_idx = random.randint(0, len(self.attack_classes) - 1)
            attack_type = self.attack_classes[random_idx]
            confidence = random.uniform(0.6, 0.95)
        
        # Simulate confidence variation
        confidence = min(0.99, max(0.5, confidence))
        
        return attack_type, confidence
    
    def predict_batch(self, features_list):
        """
        Predict multiple samples
        """
        results = []
        for features in features_list:
            attack_type, confidence = self.predict(features)
            results.append({
                'attack_type': attack_type,
                'confidence': confidence
            })
        return results
    
    def get_feature_importance(self) -> Dict[str, float]:
        """
        Return feature importance for explainability
        """
        return self.feature_weights