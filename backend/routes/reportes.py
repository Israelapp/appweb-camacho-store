from flask import Blueprint, jsonify

from services.auth import require_admin
from services.reportes import calcular_dashboard, calcular_resumen, calcular_tanque

reportes_bp = Blueprint("reportes", __name__)


@reportes_bp.get("/api/reportes/resumen")
@require_admin
def resumen():
    return jsonify(calcular_resumen())


@reportes_bp.get("/api/reportes/dashboard")
@require_admin
def dashboard():
    return jsonify(calcular_dashboard())


@reportes_bp.get("/api/reportes/tanque")
@require_admin
def tanque():
    return jsonify(calcular_tanque())
