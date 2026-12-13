"""Reglas de precio del negocio. El total SIEMPRE se calcula aquí, nunca en el navegador."""
from flask import current_app


def precio_por_litro() -> float:
    cfg = current_app.config
    return cfg["PRECIO_BOTELLON_USD"] / cfg["LITROS_POR_BOTELLON"]


def calcular_total(litros: float) -> float:
    return round(litros * precio_por_litro(), 2)
