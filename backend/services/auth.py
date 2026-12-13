"""Sesión de administrador basada en JWT guardado en una cookie httpOnly."""
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import current_app, jsonify, request

ALGORITMO = "HS256"


def crear_token() -> str:
    ahora = datetime.now(timezone.utc)
    payload = {
        "sub": "admin",
        "rol": "admin",
        "iat": ahora,
        "exp": ahora + timedelta(hours=current_app.config["SESSION_HORAS"]),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm=ALGORITMO)


def leer_sesion() -> dict | None:
    token = request.cookies.get(current_app.config["SESSION_COOKIE"])
    if not token:
        return None
    try:
        return jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=[ALGORITMO])
    except jwt.PyJWTError:  # firma inválida, expirado, malformado...
        return None


def require_admin(vista):
    """Decorador: la ruta solo responde si hay una sesión de admin válida."""

    @wraps(vista)
    def envoltura(*args, **kwargs):
        sesion = leer_sesion()
        if not sesion or sesion.get("rol") != "admin":
            return jsonify({"error": "No autorizado"}), 401
        return vista(*args, **kwargs)

    return envoltura
