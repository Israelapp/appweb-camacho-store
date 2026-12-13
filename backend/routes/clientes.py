from flask import Blueprint, jsonify

from extensions import db
from models import Clientes
from schemas import ClienteIn, ClienteUpdate, campos_enviados
from services.auth import require_admin
from services.crud import aplicar, json_body, obtener_o_404

clientes_bp = Blueprint("clientes", __name__)


@clientes_bp.get("/api/clientes")
@require_admin
def listar_clientes():
    return jsonify([c.to_dict() for c in Clientes.query.order_by(Clientes.nombre).all()])


@clientes_bp.post("/api/clientes")
@require_admin
def crear_cliente():
    cliente = Clientes(**ClienteIn.model_validate(json_body()).model_dump())
    db.session.add(cliente)
    db.session.commit()
    return jsonify(cliente.to_dict()), 201


@clientes_bp.put("/api/clientes/<int:cliente_id>")
@require_admin
def actualizar_cliente(cliente_id):
    cliente = obtener_o_404(Clientes, cliente_id, "Cliente")
    aplicar(cliente, campos_enviados(ClienteUpdate.model_validate(json_body())))
    db.session.commit()
    return jsonify(cliente.to_dict())


@clientes_bp.delete("/api/clientes/<int:cliente_id>")
@require_admin
def eliminar_cliente(cliente_id):
    cliente = obtener_o_404(Clientes, cliente_id, "Cliente")
    db.session.delete(cliente)
    db.session.commit()
    return jsonify({"ok": True})
