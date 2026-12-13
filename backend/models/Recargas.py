from datetime import datetime, timezone

from extensions import db


class Recarga(db.Model):
    """Recarga de agua en los tanques del negocio (entrada de inventario)."""
    __tablename__ = "recargas"

    id = db.Column(db.Integer, primary_key=True)
    litros = db.Column(db.Float, nullable=False)
    fecha = db.Column(db.Date, nullable=False)
    notas = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "litros": self.litros,
            "fecha": self.fecha.isoformat() if self.fecha else None,
            "notas": self.notas,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
