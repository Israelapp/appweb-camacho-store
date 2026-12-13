from flask import Blueprint, current_app, jsonify

from services.precios import precio_por_litro

precios_bp = Blueprint("precios", __name__)


@precios_bp.get("/api/precios")
def obtener_precios():
    """Público: el frontend muestra el estimado con los mismos números que usa el servidor."""
    cfg = current_app.config
    return jsonify({
        "envases": cfg["ENVASES"],
        "precio_botellon_usd": cfg["PRECIO_BOTELLON_USD"],
        "litros_por_botellon": cfg["LITROS_POR_BOTELLON"],
        "precio_por_litro_usd": precio_por_litro(),
    })
