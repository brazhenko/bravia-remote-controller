"""
Backend package for Bravia Remote Controller.

This file exists to make `backend/` a proper Python package so modules can use
absolute imports like `from backend.utils import ...`.

Nothing in here needs to run at import time.
"""

__all__ = [
    "app",
    "tv_client",
    "utils",
]
