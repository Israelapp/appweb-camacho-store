"""Métricas del negocio calculadas en la base de datos (COUNT/SUM), no en Python."""
from datetime import date, timedelta

from flask import current_app
from sqlalchemy import func

from extensions import db
from models import Clientes, Pagos, Producto, Recarga, Reservas
from schemas import hoy_negocio


def calcular_resumen() -> dict:
    conteo_por_estado = dict(
        db.session.query(Reservas.estado, func.count(Reservas.id)).group_by(Reservas.estado).all()
    )
    return {
        "total_clientes": db.session.query(func.count(Clientes.id)).scalar() or 0,
        "reservas_pendientes": conteo_por_estado.get("pendiente", 0),
        "reservas_entregadas": conteo_por_estado.get("entregado", 0),
        "reservas_canceladas": conteo_por_estado.get("cancelado", 0),
        "total_ingresos": round(db.session.query(func.coalesce(func.sum(Pagos.monto), 0)).scalar(), 2),
        "total_stock": db.session.query(func.coalesce(func.sum(Producto.cantidad), 0)).scalar(),
    }


def _sumar(columna, *filtros) -> float:
    return db.session.query(func.coalesce(func.sum(columna), 0)).filter(*filtros).scalar() or 0


def calcular_tanque() -> dict:
    """Estado de los tanques. La capacidad viene de la configuración (TANQUES)."""
    tanques = current_app.config["TANQUES"]
    capacidad = sum(t["capacidad"] for t in tanques)
    pendiente = _sumar(Reservas.litros, Reservas.estado == "pendiente")
    disponible = calcular_litros_disponibles(capacidad)
    return {
        "capacidad": capacidad,
        "disponible": disponible,
        "reservado_pendiente": pendiente,
        # Agua que se puede comprometer en reservas nuevas sin quedarse corto
        "libre_para_vender": max(0, round(disponible - pendiente, 1)),
        "porcentaje": round(100 * disponible / capacidad, 1) if capacidad else 0,
        "tanques": tanques,
    }


def calcular_litros_disponibles(capacidad: float) -> float:
    """Litros de agua que quedan físicamente en los tanques.

    Simula el tanque día a día desde la primera recarga registrada:
      - cada recarga suma, pero nunca por encima de la capacidad (lo que no cabe se pierde);
      - cada reserva ENTREGADA resta, pero el nivel nunca baja de 0.
    El mismo día se aplican primero las recargas y luego las entregas.
    Las reservas pendientes no cambian el nivel físico (se informan aparte).

    Sin ninguna recarga registrada no hay punto de partida conocido, así que se
    asumen los tanques llenos (comportamiento anterior al registro de recargas).
    """
    recargas = dict(
        db.session.query(Recarga.fecha, func.sum(Recarga.litros)).group_by(Recarga.fecha).all()
    )
    if not recargas:
        return capacidad

    primera = min(recargas)
    entregas = dict(
        db.session.query(Reservas.fecha, func.sum(Reservas.litros))
        .filter(Reservas.estado == "entregado", Reservas.fecha >= primera)
        .group_by(Reservas.fecha).all()
    )

    nivel = 0.0
    for dia in sorted(set(recargas) | set(entregas)):
        nivel = min(capacidad, nivel + (recargas.get(dia) or 0))
        nivel = max(0.0, nivel - (entregas.get(dia) or 0))
    return round(nivel, 1)


def calcular_dashboard() -> dict:
    """KPIs del panel: hoy, últimos 7 días y mes en curso (hora de Venezuela)."""
    hoy = hoy_negocio()
    hace_7 = hoy - timedelta(days=6)
    inicio_mes = hoy.replace(day=1)

    por_dia = dict(
        db.session.query(Reservas.fecha, func.coalesce(func.sum(Reservas.litros), 0))
        .filter(Reservas.fecha.between(hace_7, hoy), Reservas.estado != "cancelado")
        .group_by(Reservas.fecha).all()
    )
    return {
        "reservas_hoy": db.session.query(func.count(Reservas.id))
            .filter(Reservas.fecha == hoy, Reservas.estado != "cancelado").scalar() or 0,
        "litros_hoy": _sumar(Reservas.litros, Reservas.fecha == hoy, Reservas.estado != "cancelado"),
        "ingresos_mes": round(_sumar(Pagos.monto, Pagos.fecha >= inicio_mes), 2),
        "facturado_mes": round(_sumar(Reservas.total, Reservas.fecha >= inicio_mes,
                                      Reservas.estado != "cancelado"), 2),
        "litros_ultimos_7_dias": [
            {"fecha": (hace_7 + timedelta(days=i)).isoformat(),
             "litros": por_dia.get(hace_7 + timedelta(days=i), 0)}
            for i in range(7)
        ],
        "resumen": calcular_resumen(),
        "tanque": calcular_tanque(),
    }


def datos_periodo(desde: date, hasta: date) -> dict:
    """Movimientos de un rango de fechas (para el PDF)."""
    reservas = (Reservas.query.filter(Reservas.fecha.between(desde, hasta))
                .order_by(Reservas.fecha, Reservas.id).all())
    pagos = Pagos.query.filter(Pagos.fecha.between(desde, hasta)).order_by(Pagos.fecha, Pagos.id).all()
    recargas = (Recarga.query.filter(Recarga.fecha.between(desde, hasta))
                .order_by(Recarga.fecha, Recarga.id).all())
    validas = [r for r in reservas if r.estado != "cancelado"]
    return {
        "reservas": reservas,
        "pagos": pagos,
        "recargas": recargas,
        "totales": {
            "litros_reservados": sum(r.litros or 0 for r in validas),
            "facturado": round(sum(r.total or 0 for r in validas), 2),
            "cobrado": round(sum(p.monto or 0 for p in pagos), 2),
            "litros_recargados": sum(r.litros or 0 for r in recargas),
        },
    }
