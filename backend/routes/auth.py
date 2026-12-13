from flask import Blueprint, current_app, jsonify, request
from werkzeug.security import check_password_hash

from services.auth import crear_token, leer_sesion
from services.limitador import ip_cliente, permitir

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _poner_cookie(respuesta, valor: str, max_age: int):
    respuesta.set_cookie(
        current_app.config["SESSION_COOKIE"],
        valor,
        max_age=max_age,
        httponly=True,  # JavaScript del navegador no puede leerla (protege ante XSS)
        secure=current_app.config["COOKIE_SECURE"],
        samesite="Lax",  # no se envía en POST desde otros sitios (protege ante CSRF)
        path="/",
    )
    return respuesta


@auth_bp.post("/login")
def login():
    if not permitir(f"login:{ip_cliente()}", maximo=5, ventana_seg=15 * 60):
        return jsonify({"error": "Demasiados intentos. Espera unos minutos."}), 429

    hash_guardado = current_app.config["ADMIN_PASSWORD_HASH"]
    if not hash_guardado:
        current_app.logger.error("ADMIN_PASSWORD_HASH no está configurado")
        return jsonify({"error": "El acceso de administrador no está configurado"}), 503

    datos = request.get_json(silent=True) or {}
    password = str(datos.get("password", ""))
    if not password or not check_password_hash(hash_guardado, password):
        return jsonify({"error": "Contraseña incorrecta"}), 401

    horas = current_app.config["SESSION_HORAS"]
    return _poner_cookie(jsonify({"ok": True}), crear_token(), horas * 3600)


@auth_bp.post("/logout")
def logout():
    return _poner_cookie(jsonify({"ok": True}), "", 0)


@auth_bp.get("/me")
def me():
    sesion = leer_sesion()
    if not sesion:
        return jsonify({"autenticado": False}), 401
    return jsonify({"autenticado": True, "rol": sesion.get("rol")})
