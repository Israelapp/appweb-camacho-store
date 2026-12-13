"""Reglas de precio del negocio. El total SIEMPRE se calcula aquí, nunca en el navegador."""
from flask import abort, current_app


def precio_por_litro() -> float:
    cfg = current_app.config
    return cfg["PRECIO_BOTELLON_USD"] / cfg["LITROS_POR_BOTELLON"]


def calcular_total(litros: float) -> float:
    """Precio por litros sueltos (reservas antiguas o editadas a mano por el admin)."""
    return round(litros * precio_por_litro(), 2)


def cotizar(items: list) -> tuple[int, float, list[dict]]:
    """Calcula litros, total y detalle de una lista de {envase, cantidad}.

    Agrupa envases repetidos y rechaza tamaños que el negocio no vende.
    """
    precios = {e["litros"]: e["precio_usd"] for e in current_app.config["ENVASES"]}
    cantidades: dict[int, int] = {}
    for item in items:
        if item.envase not in precios:
            validos = ", ".join(f"{l} L" for l in sorted(precios))
            abort(400, description=f"No vendemos envases de {item.envase} L. Disponibles: {validos}")
        cantidades[item.envase] = cantidades.get(item.envase, 0) + item.cantidad

    detalle = [
        {"envase": envase, "cantidad": cant, "subtotal": round(cant * precios[envase], 2)}
        for envase, cant in sorted(cantidades.items(), reverse=True)
    ]
    litros = sum(d["envase"] * d["cantidad"] for d in detalle)
    total = round(sum(d["subtotal"] for d in detalle), 2)
    return litros, total, detalle
