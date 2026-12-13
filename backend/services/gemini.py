"""Cliente de Gemini creado bajo demanda.

Antes se creaba al importar el módulo y, si faltaba GEMINI_API_KEY, se caía
TODA la API (reservas, pagos...). Ahora solo fallan las rutas de IA.
"""
from functools import lru_cache

from flask import abort, current_app
from google import genai


@lru_cache(maxsize=1)
def _crear_cliente(api_key: str) -> genai.Client:
    return genai.Client(api_key=api_key)


def cliente_gemini() -> genai.Client:
    api_key = current_app.config["GEMINI_API_KEY"]
    if not api_key:
        abort(503, description="El asistente de IA no está configurado")
    return _crear_cliente(api_key)


def es_sobrecarga(error: Exception) -> bool:
    texto = str(error)
    return "503" in texto or "UNAVAILABLE" in texto or "high demand" in texto
