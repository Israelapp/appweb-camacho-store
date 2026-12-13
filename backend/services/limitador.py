"""Rate limiting en memoria (suficiente con 1 worker de gunicorn en Render)."""
import time
from collections import defaultdict, deque
from threading import Lock

from flask import request

_intentos: dict[str, deque] = defaultdict(deque)
_lock = Lock()


def ip_cliente() -> str:
    # Render y el proxy de Vercel añaden X-Forwarded-For; el primer valor es el cliente.
    reenviado = request.headers.get("X-Forwarded-For", "")
    return reenviado.split(",")[0].strip() or (request.remote_addr or "desconocida")


def permitir(clave: str, maximo: int, ventana_seg: int) -> bool:
    """Devuelve False si `clave` superó `maximo` llamadas en los últimos `ventana_seg` segundos."""
    ahora = time.monotonic()
    with _lock:
        cola = _intentos[clave]
        while cola and ahora - cola[0] > ventana_seg:
            cola.popleft()
        if len(cola) >= maximo:
            return False
        cola.append(ahora)
        return True


def reiniciar() -> None:
    with _lock:
        _intentos.clear()
