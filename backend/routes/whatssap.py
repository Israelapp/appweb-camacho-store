import logging
import os

from twilio.rest import Client

logger = logging.getLogger(__name__)


def enviar_alerta_whatsapp(cliente, litros, total, fecha, detalle=None):
    """Avisa al negocio por WhatsApp de una reserva nueva. Nunca lanza excepciones."""
    account_sid = os.environ.get("TWILIO_ACCOUNT_SID")
    auth_token = os.environ.get("TWILIO_AUTH_TOKEN")
    # Sandbox de Twilio para pruebas; en producción, el número del negocio aprobado por Meta.
    from_whatsapp = os.environ.get("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")
    to_whatsapp = os.environ.get("TWILIO_WHATSAPP_TO")

    if not account_sid or not auth_token or not to_whatsapp:
        logger.info("Twilio no configurado: no se envía la alerta de WhatsApp")
        return

    try:
        mensaje = (
            f"💧 *¡Nueva Reserva en Camacho Store!*\n\n"
            f"👤 *Cliente:* {cliente}\n"
            f"📊 *Litros:* {litros}L"
            + (" (" + " + ".join(f"{d['cantidad']}×{d['envase']}L" for d in detalle) + ")" if detalle else "")
            + "\n"
            f"💰 *Total:* ${total:.2f} USD\n"
            f"📅 *Entrega:* {fecha}"
        )
        enviado = Client(account_sid, auth_token).messages.create(
            body=mensaje, from_=from_whatsapp, to=to_whatsapp
        )
        logger.info("Alerta de WhatsApp enviada (SID %s)", enviado.sid)
    except Exception:
        logger.exception("Error al enviar la alerta de WhatsApp")
