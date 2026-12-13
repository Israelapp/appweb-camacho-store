from extensions import db


class Pagos(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    cliente = db.Column(db.String(80), nullable=False)
    monto = db.Column(db.Float, default=0.0)
    fecha = db.Column(db.Date)
    metodo = db.Column(db.String(40), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "cliente": self.cliente,
            "monto": self.monto,
            # ISO 'YYYY-MM-DD': antes jsonify lo convertía a 'Sat, 13 Dec 2026 ...'
            # y el filtro por fecha del panel admin nunca coincidía.
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "metodo": self.metodo,
        }
