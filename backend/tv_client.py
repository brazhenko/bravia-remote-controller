"""Sony Bravia TV Client - Thread-safe singleton wrapper"""
from sony_bravia_api import Bravia
from typing import Optional
import logging

logger = logging.getLogger(__name__)


class TVClient:
    """Thread-safe singleton wrapper for Sony Bravia API"""
    
    _instance: Optional['TVClient'] = None
    _bravia: Optional[Bravia] = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def configure(self, device_name: str, ip_address: str, security_token: str):
        """Configure TV connection parameters"""
        try:
            url = f"http://{ip_address}/sony/"
            self._bravia = Bravia(device_name, ip_address, url, security_token)
            logger.info(f"TV client configured for {ip_address}")
        except Exception as e:
            logger.error(f"Failed to configure TV client: {e}")
            raise
    
    @property
    def client(self) -> Optional[Bravia]:
        """Get Bravia client instance"""
        return self._bravia
    
    def is_connected(self) -> bool:
        """Check if TV is reachable"""
        if not self._bravia:
            return False
        try:
            status = self._bravia.getPowerStatus()
            return status in ['active', 'standby', 'inactive']
        except Exception as e:
            logger.debug(f"Connection check failed: {e}")
            return False
    
    def get_power_status(self) -> str:
        """Get TV power status: active, standby, inactive"""
        if not self._bravia:
            return "disconnected"
        try:
            result = self._bravia.getPowerStatus()
            # API может вернуть строку или список с объектом [{"status": "active"}]
            if isinstance(result, list) and len(result) > 0:
                if isinstance(result[0], dict) and 'status' in result[0]:
                    return result[0]['status']
            elif isinstance(result, str):
                return result
            return "unknown"
        except Exception as e:
            logger.error(f"Failed to get power status: {e}")
            return "error"
    
    # Remote control methods
    def power(self): 
        self._bravia.power() if self._bravia else None
    
    def power_on(self):
        self._bravia.setPower(True) if self._bravia else None
    
    def power_off(self):
        self._bravia.setPower(False) if self._bravia else None
    
    def vol_up(self):
        self._bravia.volUp() if self._bravia else None
    
    def vol_down(self):
        self._bravia.volDown() if self._bravia else None
    
    def mute_toggle(self):
        self._bravia.mute() if self._bravia else None
    
    def set_volume(self, volume: int):
        if self._bravia and 0 <= volume <= 100:
            self._bravia.setVol(str(volume))
    
    def home(self):
        self._bravia.home() if self._bravia else None
    
    def back(self):
        self._bravia.back() if self._bravia else None
    
    def exit(self):
        self._bravia.exit() if self._bravia else None
    
    def up(self):
        self._bravia.up() if self._bravia else None
    
    def down(self):
        self._bravia.down() if self._bravia else None
    
    def left(self):
        self._bravia.left() if self._bravia else None
    
    def right(self):
        self._bravia.right() if self._bravia else None
    
    def confirm(self):
        self._bravia.confirm() if self._bravia else None
    
    def play(self):
        self._bravia.play() if self._bravia else None
    
    def pause(self):
        self._bravia.pause() if self._bravia else None
    
    def next(self):
        self._bravia.next() if self._bravia else None
    
    def prev(self):
        self._bravia.prev() if self._bravia else None
    
    def rewind(self):
        self._bravia.rewind() if self._bravia else None
    
    def forward(self):
        self._bravia.forward() if self._bravia else None
    
    def open_youtube(self):
        self._bravia.setActiveApplication('youtube') if self._bravia else None
