"""Configuration management and network discovery utilities"""
import json
import logging
import socket
from pathlib import Path
from typing import Dict, List, Any
from concurrent.futures import ThreadPoolExecutor, as_completed

logger = logging.getLogger(__name__)

DEFAULT_CONFIG = {
    "version": "2.0",
    "tv": {
        "device_name": "main",
        "ip_address": "",
        "security_token": ""
    },
    "preferences": {
        "default_volume": 12,
        "theme": "dark"
    },
    "timer": {
        "scheduled": False,
        "shutdown_at": None
    }
}


class ConfigManager:
    """Manages application configuration with JSON persistence"""
    
    def __init__(self, config_path: str = "config.json"):
        self.config_path = Path(config_path)
        self.config_path.parent.mkdir(parents=True, exist_ok=True)
        self._config = self.load()
    
    def load(self) -> Dict[str, Any]:
        """Load configuration from file, create default if not exists"""
        if not self.config_path.exists():
            logger.info("Config not found, creating default")
            self.save(DEFAULT_CONFIG)
            return DEFAULT_CONFIG.copy()
        
        try:
            with open(self.config_path, 'r') as f:
                config = json.load(f)
                logger.info(f"Config loaded from {self.config_path}")
                return config
        except Exception as e:
            logger.error(f"Failed to load config: {e}, using defaults")
            return DEFAULT_CONFIG.copy()
    
    def save(self, config: Dict[str, Any]) -> None:
        """Save configuration to file"""
        try:
            with open(self.config_path, 'w') as f:
                json.dump(config, f, indent=2)
            self._config = config
            logger.info(f"Config saved to {self.config_path}")
        except Exception as e:
            logger.error(f"Failed to save config: {e}")
            raise
    
    def get(self) -> Dict[str, Any]:
        """Get current configuration"""
        return self._config.copy()
    
    def update(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        """Update configuration with partial data"""
        self._config.update(updates)
        self.save(self._config)
        return self._config.copy()
    
    def reset(self) -> Dict[str, Any]:
        """Reset to default configuration"""
        self.save(DEFAULT_CONFIG)
        return DEFAULT_CONFIG.copy()


def check_tv_port(ip: str, port: int = 80, timeout: float = 0.5) -> bool:
    """Check if TV is reachable on given IP"""
    try:
        with socket.create_connection((ip, port), timeout=timeout):
            return True
    except (socket.timeout, socket.error, OSError):
        return False


def discover_tvs(base: str = "192.168.88.", start: int = 1, end: int = 254, max_workers: int = 64) -> List[str]:
    """
    Discover Sony Bravia TVs on local network
    
    Args:
        base: IP base (e.g. "192.168.1.")
        start: Start of IP range
        end: End of IP range
        max_workers: Number of concurrent threads
    
    Returns:
        List of discovered IPs
    """
    found = []
    
    def check_ip(ip: str):
        if check_tv_port(ip):
            return ip
        return None
    
    ips = [f"{base}{i}" for i in range(start, end + 1)]
    
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {executor.submit(check_ip, ip): ip for ip in ips}
        
        for future in as_completed(futures):
            result = future.result()
            if result:
                found.append(result)
                logger.info(f"Found TV at {result}")
    
    return sorted(found)


def setup_logging():
    """Configure application logging"""
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
