"""Utilidades comunes para las rutas CRUD."""
from flask import abort, request

from extensions import db


def obtener_o_404(modelo, id_: int, nombre: str):
    obj = db.session.get(modelo, id_)
    if obj is None:
        abort(404, description=f"{nombre} no encontrado")
    return obj


def json_body() -> dict:
    datos = request.get_json(silent=True)
    if not isinstance(datos, dict):
        abort(400, description="Se esperaba un cuerpo JSON")
    return datos


def aplicar(obj, cambios: dict) -> None:
    for campo, valor in cambios.items():
        setattr(obj, campo, valor)
