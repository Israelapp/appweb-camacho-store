import time

from flask import Blueprint, current_app, jsonify, request
from google.genai import types
from google.genai.errors import APIError
import pydantic

from services.auth import require_admin
from services.gemini import cliente_gemini

ai_bp = Blueprint('ai', __name__)


class SEOMetadata(pydantic.BaseModel):
    meta_title: str = pydantic.Field(description="Título SEO para Google, máximo 60 caracteres")
    meta_description: str = pydantic.Field(description="Descripción SEO para Google, máximo 155 caracteres")
    keywords: list[str] = pydantic.Field(description="5 palabras clave SEO relevantes")


class SocialMediaCopy(pydantic.BaseModel):
    caption: str = pydantic.Field(description="Texto promocional con emojis")
    hashtags: list[str] = pydantic.Field(description="Hashtags sin el símbolo #")


class ProductCardResponse(pydantic.BaseModel):
    title: str = pydantic.Field(description="Título comercial atrayente")
    description: str = pydantic.Field(description="Descripción detallada")
    seo: SEOMetadata
    social_copy: SocialMediaCopy


@ai_bp.route('/generate-product', methods=['POST'])
@require_admin
def generate_product():
    data = request.get_json() or {}
    name = data.get('name')
    category = data.get('category', 'General')
    key_features = data.get('key_features')

    if not name or not key_features:
        return jsonify({'error': 'Faltan campos obligatorios'}), 400

    prompt = (
        f"Genera la ficha de producto en español para: "
        f"Nombre: {name}, Categoría: {category}, Características: {key_features}"
    )

    client = cliente_gemini()
    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ProductCardResponse,
                ),
            )
            return response.text, 200, {'Content-Type': 'application/json'}
        except APIError as e:
            if e.code == 503 and attempt < max_retries - 1:
                time.sleep(2)
                continue
            current_app.logger.warning("Error de Gemini: %s", e)
            return jsonify({'error': 'Error al generar la ficha. Inténtalo de nuevo.'}), 500
        except Exception as e:
            current_app.logger.exception("Error inesperado: %s", e)
            return jsonify({'error': 'Error interno del servidor.'}), 500