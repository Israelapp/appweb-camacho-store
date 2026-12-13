from flask import Blueprint, jsonify

from extensions import db
from models import Producto
from schemas import ProductoIn, ProductoUpdate, campos_enviados
from services.auth import require_admin
from services.crud import aplicar, json_body, obtener_o_404

productos_bp = Blueprint("productos", __name__)


@productos_bp.get("/api/inventario")
@require_admin
def listar_productos():
    return jsonify([p.to_dict() for p in Producto.query.order_by(Producto.nombre).all()])


@productos_bp.post("/api/inventario")
@require_admin
def crear_producto():
    producto = Producto(**ProductoIn.model_validate(json_body()).model_dump())
    db.session.add(producto)
    db.session.commit()
    return jsonify(producto.to_dict()), 201


@productos_bp.put("/api/inventario/<int:producto_id>")
@require_admin
def actualizar_producto(producto_id):
    producto = obtener_o_404(Producto, producto_id, "Producto")
    aplicar(producto, campos_enviados(ProductoUpdate.model_validate(json_body())))
    db.session.commit()
    return jsonify(producto.to_dict())


@productos_bp.delete("/api/inventario/<int:producto_id>")
@require_admin
def eliminar_producto(producto_id):
    producto = obtener_o_404(Producto, producto_id, "Producto")
    db.session.delete(producto)
    db.session.commit()
    return jsonify({"ok": True})
