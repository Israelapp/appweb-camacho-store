from flask import Blueprint, jsonify

from extensions import db
from models import Pagos
from schemas import PagoIn, PagoUpdate, campos_enviados
from services.auth import require_admin
from services.crud import aplicar, json_body, obtener_o_404

pagos_bp = Blueprint("pagos", __name__)


@pagos_bp.get("/api/pagos")
@require_admin
def listar_pagos():
    pagos = Pagos.query.order_by(Pagos.id.desc()).all()
    return jsonify([p.to_dict() for p in pagos])


@pagos_bp.post("/api/pagos")
def registrar_pago():
    """Público: el cliente reporta su pago desde la página principal."""
    datos = PagoIn.model_validate(json_body())
    pago = Pagos(**datos.model_dump())
    db.session.add(pago)
    db.session.commit()
    return jsonify(pago.to_dict()), 201


@pagos_bp.put("/api/pagos/<int:pago_id>")
@require_admin
def actualizar_pago(pago_id):
    pago = obtener_o_404(Pagos, pago_id, "Pago")
    aplicar(pago, campos_enviados(PagoUpdate.model_validate(json_body())))
    db.session.commit()
    return jsonify(pago.to_dict())


@pagos_bp.delete("/api/pagos/<int:pago_id>")
@require_admin
def eliminar_pago(pago_id):
    pago = obtener_o_404(Pagos, pago_id, "Pago")
    db.session.delete(pago)
    db.session.commit()
    return jsonify({"ok": True})
