from extensions import db

# Única fuente de verdad para los estados (el frontend usa los mismos).
ESTADOS_RESERVA = ("pendiente", "entregado", "cancelado")


class Reservas(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    cliente = db.Column(db.String(80), nullable=False)
    fecha = db.Column(db.Date)
    litros = db.Column(db.Integer, default=0)
    estado = db.Column(db.String(80), nullable=False, default="pendiente")
    total = db.Column(db.Float, nullable=True)
    # [{"envase": 19, "cantidad": 2, "subtotal": 1.6}, ...]; None en reservas por litros sueltos
    detalle = db.Column(db.JSON, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "cliente": self.cliente,
            "litros": self.litros,
            "estado": self.estado,
            "total": self.total,
            "detalle": self.detalle,
            "fecha": self.fecha.isoformat() if self.fecha else None,
        }
