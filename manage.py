#!/usr/bin/env python
"""Redirect to backend/manage.py — run from backend/ or use run.ps1."""
import runpy
import sys
from pathlib import Path

backend_manage = Path(__file__).resolve().parent / "backend" / "manage.py"
if not backend_manage.exists():
    print("backend/manage.py not found. Use: cd backend && python manage.py ...")
    sys.exit(1)

sys.argv[0] = str(backend_manage)
runpy.run_path(str(backend_manage), run_name="__main__")
