from flask import Blueprint, current_app, jsonify

from services.crud import json_body
from services.gemini import cliente_gemini, es_sobrecarga
from services.limitador import ip_cliente, permitir

assistant_bp = Blueprint("assistant", __name__)

MAX_CARACTERES = 1000

INSTRUCCIONES = (
    'Eres el asistente virtual oficial de "Camacho Store", un negocio dedicado a la recarga '
    "y venta de agua purificada. Ayuda a los clientes con información sobre precios, recargas, "
    "métodos de pago y reservas de forma amable, clara y comercial. Responde solo sobre el negocio."
)


@assistant_bp.post("/api/assistant/chat")
def assistant_chat():
    if not permitir(f"chat:{ip_cliente()}", maximo=20, ventana_seg=60):
        return jsonify({"error": "Has enviado muchos mensajes. Espera un minuto."}), 429

    mensaje = str(json_body().get("message", "")).strip()
    if not mensaje:
        return jsonify({"error": "Mensaje requerido"}), 400
    if len(mensaje) > MAX_CARACTERES:
        return jsonify({"error": f"Máximo {MAX_CARACTERES} caracteres"}), 400

    cliente = cliente_gemini()
    try:
        # Instrucciones del sistema separadas del texto del usuario (más difícil de manipular).
        respuesta = cliente.models.generate_content(
            model=current_app.config["GEMINI_MODEL"],
            contents=mensaje,
            config={"system_instruction": INSTRUCCIONES},
        )
        return jsonify({"reply": respuesta.text})
    except Exception as e:
        current_app.logger.warning("Error en el asistente: %s", e)
        if es_sobrecarga(e):
            return jsonify({"reply": "Nuestro asistente tiene mucha demanda ahora mismo. "
                                     "Inténtalo de nuevo en unos segundos."})
        return jsonify({"error": "El asistente no está disponible en este momento"}), 502
