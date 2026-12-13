"""Genera el valor para la variable de entorno ADMIN_PASSWORD_HASH.

Uso:  python generar_hash.py
"""
from getpass import getpass

from werkzeug.security import generate_password_hash

clave = getpass("Nueva contraseña de administrador: ")
if len(clave) < 10:
    raise SystemExit("Usa al menos 10 caracteres.")
if clave != getpass("Repítela: "):
    raise SystemExit("No coinciden.")
print("\nADMIN_PASSWORD_HASH=" + generate_password_hash(clave))
