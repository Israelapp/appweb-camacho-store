"""Reporte PDF profesional generado en el servidor con ReportLab."""
import io
from datetime import date, datetime, timedelta

from flask import Blueprint, Response, abort, request
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from schemas import ZONA_NEGOCIO, hoy_negocio
from services.auth import require_admin
from services.reportes import datos_periodo

reportes_pdf_bp = Blueprint("reportes_pdf", __name__)

MARCA = colors.HexColor("#006194")
GRIS = colors.HexColor("#64748b")
FONDO = colors.HexColor("#f1f5f9")
MAX_DIAS = 366


def _fecha(param: str, defecto: date) -> date:
    valor = request.args.get(param)
    if not valor:
        return defecto
    try:
        return date.fromisoformat(valor)
    except ValueError:
        abort(400, description=f"'{param}' debe tener formato YYYY-MM-DD")


def _tabla(encabezados, filas, anchos, alinear_derecha=()):
    if not filas:
        filas = [["Sin registros en este periodo"] + [""] * (len(encabezados) - 1)]
    t = Table([encabezados] + filas, colWidths=anchos, repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), MARCA),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, FONDO]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.HexColor("#e2e8f0")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]
    for col in alinear_derecha:
        estilo.append(("ALIGN", (col, 0), (col, -1), "RIGHT"))
    t.setStyle(TableStyle(estilo))
    return t


def _cliente_con_detalle(reserva):
    """Nombre del cliente y, debajo, los envases: 'Ana\n2 × 19 L + 1 × 5 L'."""
    if not reserva.detalle:
        return reserva.cliente[:40]
    envases = " + ".join(f"{d['cantidad']} × {d['envase']} L" for d in reserva.detalle)
    return f"{reserva.cliente[:40]}\n{envases[:45]}"


@reportes_pdf_bp.get("/api/reportes/pdf")
@reportes_pdf_bp.get("/api/reportes/resumen/pdf")  # ruta anterior, se mantiene por compatibilidad
@require_admin
def reporte_pdf():
    hoy = hoy_negocio()
    hasta = _fecha("hasta", hoy)
    desde = _fecha("desde", hasta - timedelta(days=29))
    if desde > hasta:
        abort(400, description="'desde' no puede ser posterior a 'hasta'")
    if (hasta - desde).days > MAX_DIAS:
        abort(400, description=f"El periodo máximo es de {MAX_DIAS} días")

    d = datos_periodo(desde, hasta)
    tot = d["totales"]

    estilos = getSampleStyleSheet()
    titulo = ParagraphStyle("t", parent=estilos["Title"], textColor=MARCA, alignment=0, fontSize=20)
    sub = ParagraphStyle("s", parent=estilos["Normal"], textColor=GRIS, fontSize=9)
    h2 = ParagraphStyle("h2", parent=estilos["Heading2"], textColor=colors.HexColor("#0f172a"),
                        fontSize=12, spaceBefore=14, spaceAfter=6)

    contenido = [
        Paragraph("Camacho Store", titulo),
        Paragraph(f"Reporte del {desde:%d/%m/%Y} al {hasta:%d/%m/%Y} · "
                  f"generado el {datetime.now(ZONA_NEGOCIO):%d/%m/%Y %H:%M}", sub),
        Spacer(1, 8 * mm),
    ]

    kpis = [
        ("Litros reservados", f"{tot['litros_reservados']:,} L"),
        ("Facturado", f"${tot['facturado']:,.2f}"),
        ("Cobrado", f"${tot['cobrado']:,.2f}"),
        ("Litros recargados", f"{tot['litros_recargados']:,.0f} L"),
    ]
    tarjetas = Table(
        [[Paragraph(f"<font size=8 color='#64748b'>{k.upper()}</font><br/>"
                    f"<font size=14><b>{v}</b></font>", estilos["Normal"]) for k, v in kpis]],
        colWidths=[44 * mm] * 4,
    )
    tarjetas.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), FONDO),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.white),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    contenido.append(tarjetas)

    contenido.append(Paragraph(f"Reservas ({len(d['reservas'])})", h2))
    contenido.append(_tabla(
        ["#", "Fecha", "Cliente", "Litros", "Total", "Estado"],
        [[r.id, r.fecha.strftime("%d/%m/%Y") if r.fecha else "—", _cliente_con_detalle(r),
          f"{r.litros:,}", f"${(r.total or 0):,.2f}", r.estado.capitalize()] for r in d["reservas"]],
        [12 * mm, 24 * mm, 66 * mm, 22 * mm, 24 * mm, 28 * mm], alinear_derecha=(3, 4),
    ))

    contenido.append(Paragraph(f"Pagos ({len(d['pagos'])})", h2))
    contenido.append(_tabla(
        ["#", "Fecha", "Cliente", "Método", "Monto"],
        [[p.id, p.fecha.strftime("%d/%m/%Y") if p.fecha else "—", p.cliente[:40], p.metodo[:25],
          f"${p.monto:,.2f}"] for p in d["pagos"]],
        [12 * mm, 24 * mm, 70 * mm, 42 * mm, 28 * mm], alinear_derecha=(4,),
    ))

    contenido.append(Paragraph(f"Recargas de tanque ({len(d['recargas'])})", h2))
    contenido.append(_tabla(
        ["#", "Fecha", "Litros", "Notas"],
        [[r.id, r.fecha.strftime("%d/%m/%Y"), f"{r.litros:,.0f}", (r.notas or "")[:70]]
         for r in d["recargas"]],
        [12 * mm, 24 * mm, 26 * mm, 114 * mm], alinear_derecha=(2,),
    ))

    def pie(canvas, doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(GRIS)
        canvas.drawString(17 * mm, 10 * mm, "Camacho Store · Reporte de gestión")
        canvas.drawRightString(A4[0] - 17 * mm, 10 * mm, f"Página {doc.page}")
        canvas.restoreState()

    buffer = io.BytesIO()
    SimpleDocTemplate(buffer, pagesize=A4, leftMargin=17 * mm, rightMargin=17 * mm,
                      topMargin=16 * mm, bottomMargin=18 * mm,
                      title="Reporte Camacho Store").build(contenido, onFirstPage=pie, onLaterPages=pie)
    nombre = f"camacho-store_{desde.isoformat()}_{hasta.isoformat()}.pdf"
    return Response(buffer.getvalue(), mimetype="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{nombre}"'})
