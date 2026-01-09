"""Flask app with REST API for Sony Bravia Remote Control"""

import logging
import os
from datetime import datetime, timedelta, timezone
from threading import Lock, Timer
from typing import Any, Dict, Optional

from asgiref.wsgi import WsgiToAsgi
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from backend.tv_client import TVClient
from backend.utils import ConfigManager, discover_tvs, setup_logging

# Setup
setup_logging()
logger = logging.getLogger(__name__)

# Flask app
app = Flask(__name__, static_folder="../dist", static_url_path="")
CORS(app)

# Global state
config_manager = ConfigManager(os.getenv("CONFIG_PATH", "config.json"))
tv_client = TVClient()
shutdown_timer: Optional[Timer] = None
timer_lock = Lock()
timer_data: Dict[str, Any] = {"scheduled": False, "shutdown_at": None}

# Initialize TV client from config
config = config_manager.get()
tv_config = config.get("tv", {})
if tv_config.get("ip_address") and tv_config.get("security_token"):
    try:
        tv_client.configure(
            tv_config["device_name"],
            tv_config["ip_address"],
            tv_config["security_token"],
        )
    except Exception as e:
        logger.error(f"Failed to initialize TV client: {e}")


# ============== ROUTES ==============


@app.route("/")
def index():
    """Serve React SPA"""
    return send_from_directory("../dist", "index.html")


@app.route("/api/status")
def get_status():
    """Get TV status and timer info"""
    config = config_manager.get()
    ip = config.get("tv", {}).get("ip_address", "")

    # Check connection by trying to get power status
    connected = False
    power_state = "disconnected"

    if ip and tv_client.client:
        try:
            power_state = tv_client.get_power_status()
            connected = power_state in ["active", "standby", "inactive"]
        except Exception as e:
            logger.debug(f"Failed to get TV status: {e}")
            connected = False
            power_state = "disconnected"

    timer_info = get_timer_info()

    return jsonify(
        {
            "ip_address": ip,
            "connected": connected,
            "power_state": power_state,
            "timer": timer_info,
        }
    )


@app.route("/api/config", methods=["GET"])
def get_config():
    """Get current configuration"""
    return jsonify(config_manager.get())


@app.route("/api/config", methods=["POST"])
def save_config():
    """Save configuration"""
    try:
        data = request.json

        # Update config
        config = config_manager.get()
        if "tv" in data:
            config["tv"].update(data["tv"])
        if "preferences" in data:
            config["preferences"].update(data["preferences"])

        config_manager.save(config)

        # Reconfigure TV client
        tv_config = config["tv"]
        if tv_config.get("ip_address") and tv_config.get("security_token"):
            tv_client.configure(
                tv_config["device_name"],
                tv_config["ip_address"],
                tv_config["security_token"],
            )

        return jsonify(config)
    except Exception as e:
        logger.error(f"Failed to save config: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/config/reset", methods=["POST"])
def reset_config():
    """Reset configuration to defaults"""
    config = config_manager.reset()
    return jsonify(config)


@app.route("/api/action/<action>", methods=["POST"])
def execute_action(action: str):
    """Execute TV remote control action"""
    try:
        actions = {
            "power_on": tv_client.power_on,
            "power_off": tv_client.power_off,
            "vol_up": tv_client.vol_up,
            "vol_down": tv_client.vol_down,
            "mute_toggle": tv_client.mute_toggle,
            "home": tv_client.home,
            "back": tv_client.back,
            "exit": tv_client.exit,
            "up": tv_client.up,
            "down": tv_client.down,
            "left": tv_client.left,
            "right": tv_client.right,
            "confirm": tv_client.confirm,
            "play": tv_client.play,
            "pause": tv_client.pause,
            "next": tv_client.next,
            "prev": tv_client.prev,
            "rewind": tv_client.rewind,
            "forward": tv_client.forward,
            "open_youtube": tv_client.open_youtube,
        }

        # Special action: set default volume
        if action == "set_default_volume":
            config = config_manager.get()
            default_vol = config.get("preferences", {}).get("default_volume", 12)
            tv_client.set_volume(default_vol)
            return jsonify({"ok": True})

        if action not in actions:
            return jsonify({"error": "Unknown action"}), 400

        actions[action]()
        return jsonify({"ok": True})

    except Exception as e:
        logger.error(f"Action {action} failed: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/timer", methods=["POST"])
def set_timer():
    """Set shutdown timer"""
    try:
        data = request.json
        minutes = data.get("minutes", 0)

        if minutes <= 0:
            return jsonify({"error": "Invalid minutes"}), 400

        schedule_shutdown(minutes)
        return jsonify(get_timer_info())

    except Exception as e:
        logger.error(f"Failed to set timer: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/api/timer", methods=["DELETE"])
def cancel_timer():
    """Cancel shutdown timer"""
    cancel_shutdown()
    return jsonify(get_timer_info())


@app.route("/api/discover", methods=["POST"])
def discover():
    """Discover TVs on network"""
    try:
        data = request.json or {}
        base = data.get("base", "192.168.88.")
        start = data.get("start", 1)
        end = data.get("end", 254)

        logger.info(f"Starting TV discovery: {base}{start}-{end}")
        found = discover_tvs(base, start, end)

        return jsonify({"found": found})

    except Exception as e:
        logger.error(f"Discovery failed: {e}")
        return jsonify({"error": str(e)}), 500


# ============== TIMER LOGIC ==============


def schedule_shutdown(minutes: int):
    """Schedule TV shutdown after specified minutes"""
    global shutdown_timer, timer_data

    with timer_lock:
        # Cancel existing timer
        if shutdown_timer:
            shutdown_timer.cancel()

        # Schedule new timer
        shutdown_at = datetime.now(timezone.utc) + timedelta(minutes=minutes)
        timer_data = {"scheduled": True, "shutdown_at": shutdown_at.isoformat()}

        def shutdown_callback():
            logger.info("Timer expired, shutting down TV")
            tv_client.power_off()
            with timer_lock:
                timer_data["scheduled"] = False
                timer_data["shutdown_at"] = None

        shutdown_timer = Timer(minutes * 60, shutdown_callback)
        shutdown_timer.start()

        logger.info(
            f"Shutdown scheduled in {minutes} minutes at {timer_data['shutdown_at']}"
        )


def cancel_shutdown():
    """Cancel scheduled shutdown"""
    global shutdown_timer, timer_data

    with timer_lock:
        if shutdown_timer:
            shutdown_timer.cancel()
            shutdown_timer = None

        timer_data = {"scheduled": False, "shutdown_at": None}
        logger.info("Shutdown timer cancelled")


def get_timer_info() -> Dict[str, Any]:
    """Get current timer information"""
    with timer_lock:
        if not timer_data["scheduled"]:
            return {"scheduled": False, "remaining_seconds": 0, "shutdown_at": None}

        shutdown_at = datetime.fromisoformat(timer_data["shutdown_at"])
        remaining = (shutdown_at - datetime.now(timezone.utc)).total_seconds()

        if remaining <= 0:
            timer_data["scheduled"] = False
            timer_data["shutdown_at"] = None
            return {"scheduled": False, "remaining_seconds": 0, "shutdown_at": None}

        return {
            "scheduled": True,
            "remaining_seconds": int(remaining),
            "shutdown_at": timer_data["shutdown_at"],
        }


# ============== STARTUP ==============

# Create ASGI app for uvicorn
asgi_app = WsgiToAsgi(app)

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    logger.info(f"Starting server on port {port}")

    import uvicorn

    uvicorn.run(asgi_app, host="0.0.0.0", port=port)
