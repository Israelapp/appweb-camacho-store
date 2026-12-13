"""Validación de datos de entrada con Pydantic.

Cada ruta convierte el JSON recibido en uno de estos modelos. Si los datos no
cumplen las reglas, Pydantic lanza ValidationError y app.py responde 400 con el
detalle de cada campo inválido.

- Los modelos *In se usan al crear (campos obligatorios).
- Los modelos *Update se usan en PUT: todo es opcional y solo se aplican los
  campos enviados (model_dump(exclude_unset=True)).
- Campos desconocidos (por ejemplo un 'total' manipulado) se ignoran.
"""
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

# Venezuela usa UTC-4 todo el año (sin horario de verano).
ZONA_NEGOCIO = timezone(timedelta(hours=-4))


def hoy_negocio() -> date:
    """Fecha de hoy en la hora local del negocio, no en la del servidor (UTC)."""
    return datetime.now(ZONA_NEGOCIO).date()


Texto80 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
TextoOpcional80 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)]
EstadoReserva = Literal["pendiente", "entregado", "cancelado"]  # = models.ESTADOS_RESERVA

MAX_LITROS_RESERVA = 5000
MAX_DIAS_ANTICIPACION = 30


class _Base(BaseModel):
    model_config = ConfigDict(extra="ignore")


# ---------- Reservas ----------
class ItemReserva(_Base):
    envase: int = Field(gt=0, description="Tamaño del envase en litros (5, 10, 15, 19...)")
    cantidad: int = Field(gt=0, le=50)


class ReservaPublicaIn(_Base):
    """Reserva creada por un cliente desde la página pública.

    Lo normal es enviar `items` (envases y cantidades). `litros` sueltos se
    aceptan por compatibilidad y se cobran al precio por litro.
    """
    cliente: Texto80
    items: list[ItemReserva] | None = Field(default=None, min_length=1, max_length=10)
    litros: int | None = Field(default=None, gt=0, le=MAX_LITROS_RESERVA)
    fecha: date

    @model_validator(mode="after")
    def items_o_litros(self):
        if (self.items is None) == (self.litros is None):
            raise ValueError("Indica los envases a recargar ('items') o los litros, pero no ambos")
        if self.items and sum(i.envase * i.cantidad for i in self.items) > MAX_LITROS_RESERVA:
            raise ValueError(f"El máximo por reserva es de {MAX_LITROS_RESERVA} litros")
        return self

    @field_validator("fecha")
    @classmethod
    def validar_fecha(cls, fecha: date) -> date:
        # Regla por defecto: desde hoy hasta MAX_DIAS_ANTICIPACION días después.
        # Ajústala a la operación real (p. ej. sin reparto los domingos: fecha.weekday() == 6).
        hoy = hoy_negocio()
        if fecha < hoy:
            raise ValueError("La fecha de entrega no puede ser anterior a hoy")
        if fecha > hoy + timedelta(days=MAX_DIAS_ANTICIPACION):
            raise ValueError(f"Solo aceptamos reservas con hasta {MAX_DIAS_ANTICIPACION} días de anticipación")
        return fecha


class ReservaUpdate(_Base):
    cliente: Texto80 | None = None
    litros: int | None = Field(default=None, gt=0, le=MAX_LITROS_RESERVA)
    estado: EstadoReserva | None = None
    fecha: date | None = None


# ---------- Pagos ----------
class PagoIn(_Base):
    cliente: Texto80
    monto: float = Field(gt=0, le=100_000)
    metodo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
    fecha: date = Field(default_factory=hoy_negocio)


class PagoUpdate(_Base):
    cliente: Texto80 | None = None
    monto: float | None = Field(default=None, gt=0, le=100_000)
    metodo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)] | None = None
    fecha: date | None = None


# ---------- Clientes ----------
class ClienteIn(_Base):
    nombre: Texto80
    telefono: TextoOpcional80 = ""
    direccion: TextoOpcional80 = ""


class ClienteUpdate(_Base):
    nombre: Texto80 | None = None
    telefono: TextoOpcional80 | None = None
    direccion: TextoOpcional80 | None = None


# ---------- Productos ----------
class ProductoIn(_Base):
    nombre: Texto80
    cantidad: int = Field(default=0, ge=0)
    precio: float = Field(default=0.0, ge=0)


class ProductoUpdate(_Base):
    nombre: Texto80 | None = None
    cantidad: int | None = Field(default=None, ge=0)
    precio: float | None = Field(default=None, ge=0)


# ---------- Recargas de tanque ----------
class RecargaIn(_Base):
    litros: float = Field(gt=0, le=100_000)
    fecha: date
    notas: Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)] = ""


def campos_enviados(modelo: BaseModel) -> dict:
    """Solo los campos que el cliente envió en el PUT (para actualizaciones parciales).

    exclude_none evita que un {"cliente": null} rompa columnas NOT NULL.
    """
    return modelo.model_dump(exclude_unset=True, exclude_none=True)
