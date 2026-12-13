# 💧 Camacho Store

Sistema de gestión para un negocio de recargas de agua, construido como proyecto full-stack real: nació para resolver una necesidad concreta del negocio familiar de mi familia en Venezuela.

## Sobre el proyecto

Camacho Store no es un ejercicio de portafolio genérico — es una aplicación pensada para uso real: gestionar reservas de pedidos de agua, inventario, clientes, pagos, y generar reportes exportables en PDF con estadísticas del negocio.

Lo construí después de completar el bootcamp de Desarrollo Full Stack en 4Geeks Academy, priorizando entender cada pieza a fondo (depurar errores reales, leer tracebacks, refactorizar el backend a una arquitectura más limpia cuando el proyecto creció) por encima de simplemente "que funcione".

## Funcionalidades

- 📋 **Reservas** — creación y seguimiento de pedidos por cliente y litros, con estado (pendiente / confirmada / cancelada)
- 📦 **Inventario** — gestión de productos, cantidades en stock y precios
- 👥 **Clientes** — base de datos de clientes con datos de contacto
- 💵 **Pagos** — registro de pagos por cliente, monto y método
- 📊 **Dashboard y Reportes** — estadísticas en vivo (clientes, reservas pendientes/confirmadas, ingresos, stock), medidor visual de stock, listado de órdenes recientes, y exportación de reporte a PDF con un clic
- 🎨 Identidad visual propia (color de marca `#006194`) aplicada de forma consistente en toda la interfaz

## Stack tecnológico

**Frontend**
- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- lucide-react (iconografía)

**Backend**
- Python + Flask
- SQLAlchemy (ORM)
- ReportLab (generación de PDF)
- Flask-CORS
- Pydantic (validación) + PyJWT (sesión)
- PostgreSQL en producción (SQLite en local)

**Infraestructura**
- Backend desplegado en Render (Gunicorn)
- Frontend desplegado en Vercel
- Git / GitHub (monorepo)

## Arquitectura

El backend está organizado con Flask Blueprints en lugar de un único `app.py`, separando responsabilidades:

```
backend/
├── app.py              # crea la app, registra los blueprints
├── extensions.py       # instancia compartida de SQLAlchemy
├── config.py            # configuración desde variables de entorno
├── schemas.py           # validación con Pydantic
├── models/              # Producto, Reservas, Clientes, Pagos, Recarga
├── routes/              # endpoints por dominio (Blueprints)
├── services/            # auth, precios, reportes, rate limiting, Gemini
├── migrations/          # Alembic
└── tests/               # pytest
```

El frontend sigue la misma filosofía, organizado por dominio en vez de por tipo de archivo:

```
frontend/src/
├── app/
│   ├── page.tsx              # Tienda pública: reservar y reportar pago
│   └── admin/                # Resumen, reservas, pagos, recargas, reportes, login
├── components/
│   ├── ui/                   # Sistema de diseño: Button, Card, Field, Modal, Toast, Tabla...
│   ├── admin/                # AdminShell, TanqueCard, LitrosChart, formularios
│   └── publico/              # ReservaForm
├── hooks/useApi.ts           # Carga + polling solo con la pestaña visible
└── lib/                      # api.ts (cliente único), formato.ts
```

## Demo en vivo

- 🔗 Frontend:(https://appweb-camacho-store.vercel.app/)
- 🔗 API Backend: https://appweb-camacho-store.onrender.com

## Cómo correrlo en local

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate      # Windows
pip install -r requirements-dev.txt
copy .env.example .env     # y rellena las variables
python generar_hash.py     # pega el resultado en ADMIN_PASSWORD_HASH
python app.py
pytest                     # tests de la API
```

**Migraciones (Alembic):** al arrancar, la app aplica sola las migraciones pendientes.
Cuando cambies un modelo, genera la migración y súbela con el código:

```bash
set FLASK_APP=app.py
flask db migrate -m "describe el cambio"   # revisa el archivo creado en migrations/versions
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env.local   # BACKEND_URL=http://127.0.0.1:5000
npm run dev
```

El navegador solo habla con Next.js: `next.config.ts` reenvía `/api/*` al backend Flask.
Así la cookie de sesión del administrador es de primera parte y no hace falta exponer la URL de la API.

## Despliegue

**Render (backend)** — variables de entorno:

| Variable | Valor |
|---|---|
| `APP_ENV` | `production` |
| `SECRET_KEY` | `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ADMIN_PASSWORD_HASH` | salida de `python generar_hash.py` |
| `DATABASE_URL` | URL de PostgreSQL (Neon, Supabase o Render Postgres) |
| `GEMINI_API_KEY`, `TWILIO_*` | igual que antes |

**Vercel (frontend)** — `BACKEND_URL` = URL pública del backend en Render (se lee al hacer el build).

## Seguridad

- Login de administrador verificado en el backend (hash de contraseña + JWT en cookie `httpOnly`, `SameSite=Lax`), con límite de intentos.
- Todas las rutas de gestión exigen sesión (`@require_admin`); solo son públicas crear reserva, reportar pago, precios, tasa BCV y el asistente.
- Datos validados con Pydantic; el total de cada reserva lo calcula el servidor.

## Próximos pasos

- [x] Migraciones de base de datos (Flask-Migrate / Alembic)
- [x] Panel de administración por secciones, sistema de diseño y PDF con tablas
- [ ] Agentes de IA con herramientas para el panel de usuario y de administrador

## Autor

**Israel Castillo** — Junior Full Stack Developer
Peñafiel, España 🇪🇸
[GitHub](https://github.com/Israelapp)
