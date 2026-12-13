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


# ---------- Envases ----------
def test_precios_lista_envases(client):
    envases = client.get("/api/precios").get_json()["envases"]
    assert [e["litros"] for e in envases] == [5, 10, 15, 19]


def test_reserva_con_envases_mezclados(client):
    r = client.post("/api/reservas", json={
        "cliente": "Ana", "fecha": MANANA,
        "items": [{"envase": 19, "cantidad": 2}, {"envase": 5, "cantidad": 1}, {"envase": 19, "cantidad": 1}],
    })
    assert r.status_code == 201
    d = r.get_json()
    assert d["litros"] == 3 * 19 + 5
    assert d["detalle"] == [
        {"envase": 19, "cantidad": 3, "subtotal": 2.40},  # agrupa los 19 L repetidos
        {"envase": 5, "cantidad": 1, "subtotal": 0.21},
    ]
    assert d["total"] == 2.61


@pytest.mark.parametrize("payload", [
    {"items": [{"envase": 7, "cantidad": 1}]},                       # tamaño que no existe
    {"items": []},                                                   # vacío
    {"items": [{"envase": 19, "cantidad": 1}], "litros": 19},        # ambos a la vez
    {},                                                              # ninguno
    {"items": [{"envase": 19, "cantidad": 0}]},                      # cantidad 0
])
def test_reserva_envases_invalida(client, payload):
    r = client.post("/api/reservas", json={"cliente": "Ana", "fecha": MANANA, **payload})
    assert r.status_code == 400


def test_precios_envases_configurables(monkeypatch):
    monkeypatch.setenv("PRECIOS_ENVASES", "19:1.00,5:0.30")
    from config import _envases
    assert _envases() == [{"litros": 5, "precio_usd": 0.30}, {"litros": 19, "precio_usd": 1.00}]


def test_admin_edita_litros_borra_detalle(admin):
    rid = admin.post("/api/reservas", json={"cliente": "Ana", "fecha": MANANA,
                                            "items": [{"envase": 10, "cantidad": 1}]}).get_json()["id"]
    d = admin.put(f"/api/reservas/{rid}", json={"litros": 19}).get_json()
    assert d["detalle"] is None and d["total"] == 0.80


# ---------- Nivel de los tanques ----------
def _reserva_entregada(admin, litros, fecha):
    rid = admin.post("/api/reservas", json={"cliente": "Ana", "litros": litros, "fecha": MANANA}).get_json()["id"]
    admin.put(f"/api/reservas/{rid}", json={"estado": "entregado", "fecha": fecha})


def test_tanque_sin_recargas_asume_lleno(admin):
    t = admin.get("/api/reportes/tanque").get_json()
    assert t["disponible"] == 12000 and t["porcentaje"] == 100


def test_tanque_recarga_menos_entregas(admin):
    admin.post("/api/recargas", json={"litros": 6000, "fecha": "2026-12-01"})
    _reserva_entregada(admin, 500, "2026-12-02")
    _reserva_entregada(admin, 300, "2026-12-03")
    admin.post("/api/reservas", json={"cliente": "Luis", "litros": 1000, "fecha": MANANA})  # pendiente
    t = admin.get("/api/reportes/tanque").get_json()
    assert t["disponible"] == 5200            # lo pendiente no baja el nivel físico
    assert t["reservado_pendiente"] == 1000
    assert t["libre_para_vender"] == 4200


def test_tanque_no_supera_capacidad_ni_baja_de_cero(admin):
    admin.post("/api/recargas", json={"litros": 9000, "fecha": "2026-12-01"})
    admin.post("/api/recargas", json={"litros": 9000, "fecha": "2026-12-02"})   # se desborda: 12.000 máx.
    assert admin.get("/api/reportes/tanque").get_json()["disponible"] == 12000
    _reserva_entregada(admin, 5000, "2026-12-03")
    _reserva_entregada(admin, 5000, "2026-12-03")
    _reserva_entregada(admin, 5000, "2026-12-04")                               # se vacía: nunca < 0
    assert admin.get("/api/reportes/tanque").get_json()["disponible"] == 0
    admin.post("/api/recargas", json={"litros": 3000, "fecha": "2026-12-05"})   # vuelve a llenar desde 0
    assert admin.get("/api/reportes/tanque").get_json()["disponible"] == 3000


def test_tanque_ignora_entregas_anteriores_a_la_primera_recarga(admin):
    _reserva_entregada(admin, 800, "2026-11-20")
    admin.post("/api/recargas", json={"litros": 4000, "fecha": "2026-12-01"})
    assert admin.get("/api/reportes/tanque").get_json()["disponible"] == 4000
