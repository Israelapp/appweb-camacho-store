from dotenv import load_dotenv

load_dotenv()  # debe ir antes de importar config (lee os.environ al importar)

import logging
import os

from flask import Flask, jsonify
from flask_cors import CORS
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException

from config import Config
from extensions import db, migrate


def create_app(config_class=Config) -> Flask:
    config_class.validar()

    app = Flask(__name__)
    app.config.from_object(config_class)
    logging.basicConfig(level=logging.INFO)

    CORS(app, origins=app.config["CORS_ORIGINS"], supports_credentials=True)
    db.init_app(app)
    migrate.init_app(
        app, db,
        directory=os.path.join(os.path.dirname(__file__), "migrations"),  # independiente del cwd
        render_as_batch=True,  # ALTER TABLE compatible con SQLite
    )

    # Registrar los modelos en SQLAlchemy (necesario para Alembic)
    import models  # noqa: F401

    from routes.assistant import assistant_bp
    from routes.auth import auth_bp
    from routes.bcv import bcv_bp
    from routes.clientes import clientes_bp
    from routes.ia_routes import ai_bp
    from routes.pagos import pagos_bp
    from routes.precios import precios_bp
    from routes.productos import productos_bp
    from routes.recargas import recargas_bp
    from routes.reportes import reportes_bp
    from routes.reportes_pdf import reportes_pdf_bp
    from routes.reservas import reservas_bp

    for bp in (auth_bp, productos_bp, reservas_bp, clientes_bp, pagos_bp, reportes_bp,
               reportes_pdf_bp, bcv_bp, assistant_bp, recargas_bp, precios_bp):
        app.register_blueprint(bp)
    app.register_blueprint(ai_bp, url_prefix="/api/ai")

    _registrar_errores(app)

    @app.get("/")
    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    if app.config["AUTO_MIGRATE"]:
        with app.app_context():
            _actualizar_bd()

    return app


def _actualizar_bd() -> None:
    """Aplica las migraciones pendientes al arrancar.

    El plan gratuito de Render no permite ejecutar comandos antes del deploy, y con
    1 worker de gunicorn no hay carreras. Si la base de datos ya tenía tablas
    creadas con el antiguo db.create_all() (sin tabla alembic_version), se marca
    como "al día" en vez de intentar crearlas de nuevo.
    """
    from flask_migrate import stamp, upgrade
    from sqlalchemy import inspect

    tablas = set(inspect(db.engine).get_table_names())
    if "alembic_version" not in tablas and "reservas" in tablas:
        stamp(revision="0001")
    upgrade()


def _registrar_errores(app: Flask) -> None:
    """Todas las respuestas de error salen como JSON y sin filtrar detalles internos."""

    @app.errorhandler(ValidationError)
    def error_validacion(e: ValidationError):
        detalles = [
            {"campo": ".".join(str(p) for p in err["loc"]), "mensaje": err["msg"]}
            for err in e.errors()
        ]
        return jsonify({"error": "Datos inválidos", "detalles": detalles}), 400

    @app.errorhandler(HTTPException)
    def error_http(e: HTTPException):
        return jsonify({"error": e.description}), e.code

    @app.errorhandler(Exception)
    def error_interno(e: Exception):
        db.session.rollback()
        app.logger.exception("Error no controlado: %s", e)
        return jsonify({"error": "Error interno del servidor"}), 500


app = create_app()  # gunicorn app:app

if __name__ == "__main__":
    app.run(debug=not Config.ES_PRODUCCION)
