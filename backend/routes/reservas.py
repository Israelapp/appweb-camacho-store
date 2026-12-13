import threading

from flask import Blueprint, jsonify

from extensions import db
from models import Reservas
from schemas import ReservaPublicaIn, ReservaUpdate, campos_enviados
from services.auth import require_admin
from services.crud import aplicar, json_body, obtener_o_404
from services.precios import calcular_total, cotizar

from .whatssap import enviar_alerta_whatsapp

reservas_bp = Blueprint("reservas", __name__)


@reservas_bp.get("/api/reservas")
@require_admin
def listar_reservas():
    reservas = Reservas.query.order_by(Reservas.id.desc()).all()
    return jsonify([r.to_dict() for r in reservas])


@reservas_bp.post("/api/reservas")
def crear_reserva():
    """Público. El estado siempre empieza en 'pendiente' y el total lo calcula el servidor."""
    datos = ReservaPublicaIn.model_validate(json_body())
    if datos.items:
        litros, total, detalle = cotizar(datos.items)
    else:
        litros, total, detalle = datos.litros, calcular_total(datos.litros), None
    reserva = Reservas(
        cliente=datos.cliente,
        litros=litros,
        fecha=datos.fecha,
        estado="pendiente",
        total=total,
        detalle=detalle,
    )
    db.session.add(reserva)
    db.session.commit()

    # En segundo plano: la respuesta al cliente no espera a Twilio.
    threading.Thread(
        target=enviar_alerta_whatsapp,
        kwargs=dict(cliente=reserva.cliente, litros=reserva.litros,
                    total=reserva.total, fecha=reserva.fecha.isoformat(), detalle=reserva.detalle),
        daemon=True,
    ).start()

    return jsonify(reserva.to_dict()), 201


@reservas_bp.put("/api/reservas/<int:reserva_id>")
@require_admin
def actualizar_reserva(reserva_id):
    reserva = obtener_o_404(Reservas, reserva_id, "Reserva")
    cambios = campos_enviados(ReservaUpdate.model_validate(json_body()))
    aplicar(reserva, cambios)
    if "litros" in cambios:
        # El admin fijó litros a mano: deja de valer el detalle por envases.
        reserva.total = calcular_total(reserva.litros)
        reserva.detalle = None
    db.session.commit()
    return jsonify(reserva.to_dict())


@reservas_bp.delete("/api/reservas/<int:reserva_id>")
@require_admin
def eliminar_reserva(reserva_id):
    reserva = obtener_o_404(Reservas, reserva_id, "Reserva")
    db.session.delete(reserva)
    db.session.commit()
    return jsonify({"ok": True})
