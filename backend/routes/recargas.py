from flask import Blueprint, jsonify

from extensions import db
from models import Recarga
from schemas import RecargaIn
from services.auth import require_admin
from services.crud import json_body

recargas_bp = Blueprint("recargas", __name__)

# Antes la ruta era '/recargas' y el frontend llamaba a '/api/recargas' -> 404 siempre.


@recargas_bp.get("/api/recargas")
@require_admin
def listar_recargas():
    recargas = Recarga.query.order_by(Recarga.fecha.desc(), Recarga.id.desc()).all()
    return jsonify([r.to_dict() for r in recargas])


@recargas_bp.post("/api/recargas")
@require_admin
def registrar_recarga():
    recarga = Recarga(**RecargaIn.model_validate(json_body()).model_dump())
    db.session.add(recarga)
    db.session.commit()
    return jsonify(recarga.to_dict()), 201
