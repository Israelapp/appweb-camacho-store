from datetime import timedelta

import pytest

from schemas import hoy_negocio
from tests.conftest import PASSWORD

MANANA = (hoy_negocio() + timedelta(days=1)).isoformat()


# ---------- Autenticación ----------
@pytest.mark.parametrize("metodo,ruta", [
    ("get", "/api/reservas"), ("put", "/api/reservas/1"), ("delete", "/api/reservas/1"),
    ("get", "/api/pagos"), ("delete", "/api/pagos/1"),
    ("get", "/api/clientes"), ("post", "/api/clientes"), ("delete", "/api/clientes/1"),
    ("get", "/api/inventario"), ("post", "/api/inventario"),
    ("get", "/api/recargas"), ("post", "/api/recargas"),
    ("get", "/api/reportes/resumen"), ("get", "/api/reportes/resumen/pdf"),
    ("post", "/api/ai/generate-product"),
])
def test_rutas_admin_exigen_sesion(client, metodo, ruta):
    r = getattr(client, metodo)(ruta, json={})
    assert r.status_code == 401


def test_login_incorrecto(client):
    assert client.post("/api/auth/login", json={"password": "mala"}).status_code == 401


def test_login_limita_intentos(client):
    codigos = [client.post("/api/auth/login", json={"password": "x"}).status_code for _ in range(6)]
    assert codigos[-1] == 429


def test_cookie_httponly_y_logout(client):
    r = client.post("/api/auth/login", json={"password": PASSWORD})
    cookie = r.headers["Set-Cookie"]
    assert "HttpOnly" in cookie and "SameSite=Lax" in cookie
    assert client.get("/api/auth/me").status_code == 200
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401


def test_cookie_falsificada_no_sirve(client):
    client.set_cookie("cs_session", "autenticado")
    assert client.get("/api/reservas").status_code == 401


# ---------- Reservas ----------
def test_total_lo_calcula_el_servidor(client):
    r = client.post("/api/reservas", json={
        "cliente": "Ana", "litros": 19, "fecha": MANANA, "total": 0, "estado": "entregado",
    })
    assert r.status_code == 201
    datos = r.get_json()
    assert datos["total"] == 0.80          # ignoró el total enviado
    assert datos["estado"] == "pendiente"  # ignoró el estado enviado


@pytest.mark.parametrize("payload", [
    {"cliente": "Ana", "litros": -5, "fecha": MANANA},
    {"cliente": "", "litros": 19, "fecha": MANANA},
    {"cliente": "Ana", "litros": 19, "fecha": "13/12/2026"},
    {"cliente": "Ana", "litros": 19},
])
def test_reserva_invalida(client, payload):
    r = client.post("/api/reservas", json=payload)
    assert r.status_code == 400
    assert "detalles" in r.get_json()


def test_admin_actualiza_estado_y_recalcula_total(admin):
    rid = admin.post("/api/reservas", json={"cliente": "Ana", "litros": 19, "fecha": MANANA}).get_json()["id"]
    r = admin.put(f"/api/reservas/{rid}", json={"estado": "entregado", "litros": 38})
    assert r.get_json()["estado"] == "entregado"
    assert r.get_json()["total"] == 1.60
    assert admin.put(f"/api/reservas/{rid}", json={"estado": "confirmada"}).status_code == 400


# ---------- Pagos / recargas / reportes ----------
def test_pago_guarda_fecha_iso(client):
    r = client.post("/api/pagos", json={"cliente": "Ana", "monto": 5, "metodo": "Pago móvil", "fecha": "2026-12-10"})
    assert r.status_code == 201
    assert r.get_json()["fecha"] == "2026-12-10"


def test_recargas_en_ruta_api(admin):
    r = admin.post("/api/recargas", json={"litros": 1000, "fecha": "2026-12-12", "notas": "Cisterna"})
    assert r.status_code == 201
    assert admin.get("/api/recargas").get_json()[0]["litros"] == 1000


def test_resumen(admin):
    admin.post("/api/reservas", json={"cliente": "Ana", "litros": 19, "fecha": MANANA})
    admin.post("/api/pagos", json={"cliente": "Ana", "monto": 2.5, "metodo": "Efectivo"})
    r = admin.get("/api/reportes/resumen").get_json()
    assert r["reservas_pendientes"] == 1 and r["total_ingresos"] == 2.5


def test_cliente_sin_telefono(admin):
    assert admin.post("/api/clientes", json={"nombre": "Luis"}).status_code == 201


def test_404_json(admin):
    r = admin.delete("/api/clientes/999")
    assert r.status_code == 404 and r.get_json()["error"] == "Cliente no encontrado"


def test_asistente_sin_clave_no_tumba_la_api(client, app):
    app.config["GEMINI_API_KEY"] = ""
    assert client.post("/api/assistant/chat", json={"message": "hola"}).status_code == 503
    assert client.get("/api/health").status_code == 200


def test_precios_publicos(client):
    assert client.get("/api/precios").get_json()["litros_por_botellon"] == 19


@pytest.mark.parametrize("dias,esperado", [(-1, 400), (0, 201), (30, 201), (31, 400)])
def test_regla_fecha_reserva(client, dias, esperado):
    fecha = (hoy_negocio() + timedelta(days=dias)).isoformat()
    r = client.post("/api/reservas", json={"cliente": "Ana", "litros": 19, "fecha": fecha})
    assert r.status_code == esperado


def test_pdf_con_rango(admin):
    admin.post("/api/reservas", json={"cliente": "Ana", "litros": 19, "fecha": MANANA})
    r = admin.get(f"/api/reportes/pdf?desde={hoy_negocio().isoformat()}&hasta={MANANA}")
    assert r.status_code == 200 and r.data[:4] == b"%PDF"
    assert admin.get("/api/reportes/pdf?desde=2026-12-10&hasta=2026-12-01").status_code == 400


def test_dashboard(admin):
    admin.post("/api/reservas", json={"cliente": "Ana", "litros": 19, "fecha": hoy_negocio().isoformat()})
    d = admin.get("/api/reportes/dashboard").get_json()
    assert d["reservas_hoy"] == 1 and d["litros_hoy"] == 19
    assert len(d["litros_ultimos_7_dias"]) == 7
    assert d["tanque"]["capacidad"] == 12000


def test_recargas_ordenadas_por_fecha(admin):
    admin.post("/api/recargas", json={"litros": 100, "fecha": "2026-12-10"})
    admin.post("/api/recargas", json={"litros": 200, "fecha": "2026-12-03"})  # registrada después, pero más antigua
    assert [r["fecha"] for r in admin.get("/api/recargas").get_json()] == ["2026-12-10", "2026-12-03"]
