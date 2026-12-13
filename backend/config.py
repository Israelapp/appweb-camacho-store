"""Configuración central de la app, leída desde variables de entorno."""
import os


def _env_bool(nombre: str, defecto: bool = False) -> bool:
    return os.environ.get(nombre, str(defecto)).strip().lower() in ("1", "true", "yes", "si")


def _envases() -> list[dict]:
    """Envases que vende el negocio y su precio de recarga en USD.

    Se configuran con PRECIOS_ENVASES="5:0.25,10:0.45,15:0.65,19:0.80" (litros:precio).
    Sin la variable, cada envase cuesta lo proporcional al botellón de 19 L.
    """
    texto = os.environ.get("PRECIOS_ENVASES", "").strip()
    if texto:
        envases = []
        for parte in texto.split(","):
            litros, precio = parte.split(":")
            envases.append({"litros": int(litros), "precio_usd": float(precio)})
    else:
        botellon = float(os.environ.get("PRECIO_BOTELLON_USD", "0.80"))
        envases = [{"litros": l, "precio_usd": round(botellon * l / 19, 2)} for l in (5, 10, 15, 19)]
    return sorted(envases, key=lambda e: e["litros"])


def _database_url() -> str:
    """Usa DATABASE_URL (PostgreSQL en producción) o SQLite en local.

    Render/Neon/Supabase entregan URLs 'postgres://' o 'postgresql://';
    SQLAlchemy necesita el driver explícito 'postgresql+psycopg://'.
    """
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        return "sqlite:///inventario.db"
    for prefijo in ("postgres://", "postgresql://"):
        if url.startswith(prefijo):
            return url.replace(prefijo, "postgresql+psycopg://", 1)
    return url


class Config:
    ES_PRODUCCION = os.environ.get("APP_ENV", "development") == "production"

    # --- Base de datos ---
    SQLALCHEMY_DATABASE_URI = _database_url()
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}  # reconecta si Postgres cerró la conexión
    AUTO_MIGRATE = _env_bool("AUTO_MIGRATE", True)  # aplica migraciones al arrancar

    # --- Seguridad / sesión ---
    SECRET_KEY = os.environ.get("SECRET_KEY") or ("" if ES_PRODUCCION else "dev-solo-local-no-usar-en-produccion")
    ADMIN_PASSWORD_HASH = os.environ.get("ADMIN_PASSWORD_HASH", "")
    SESSION_COOKIE = "cs_session"
    SESSION_HORAS = int(os.environ.get("SESSION_HORAS", "12"))
    COOKIE_SECURE = _env_bool("COOKIE_SECURE", ES_PRODUCCION)

    # --- CORS (solo hace falta si el navegador llama directo a la API, sin el proxy de Next) ---
    CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]

    # --- Negocio ---
    PRECIO_BOTELLON_USD = float(os.environ.get("PRECIO_BOTELLON_USD", "0.80"))
    LITROS_POR_BOTELLON = int(os.environ.get("LITROS_POR_BOTELLON", "19"))
    ENVASES = _envases()  # [{"litros": 5, "precio_usd": 0.21}, ...]
    TANQUES = [  # capacidad física instalada (antes estaba fija en el frontend)
        {"nombre": "Tanque 1", "capacidad": 3000},
        {"nombre": "Tanque 2", "capacidad": 3000},
        {"nombre": "Tanque 3", "capacidad": 3000},
        {"nombre": "Auxiliar 1", "capacidad": 1500},
        {"nombre": "Auxiliar 2", "capacidad": 1500},
    ]

    # --- IA ---
    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
    GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash")

    @classmethod
    def validar(cls) -> None:
        """Falla rápido al arrancar si producción está mal configurada."""
        if cls.ES_PRODUCCION:
            faltan = [n for n in ("SECRET_KEY", "ADMIN_PASSWORD_HASH", "DATABASE_URL") if not os.environ.get(n)]
            if faltan:
                raise RuntimeError(f"Faltan variables de entorno en producción: {', '.join(faltan)}")
            if len(cls.SECRET_KEY) < 32:
                raise RuntimeError("SECRET_KEY debe tener al menos 32 caracteres")
