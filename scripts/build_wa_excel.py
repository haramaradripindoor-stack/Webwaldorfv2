#!/usr/bin/env python3
"""Genera el Excel .xlsx nativo de campaña WhatsApp Trekan con hipervínculos wa.me reales."""
import json
import sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

MOSS = "1A3526"
ALERCE = "2C3E35"
PAPER = "FDFBF7"
LINEN = "F5EFE4"
GOLD = "D4A359"
INK = "1F2420"
LINK_BLUE = "1155CC"
BORDER_COLOR = "DDD5C3"

thin_side = Side(style="thin", color=BORDER_COLOR)
cell_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

header_fill = PatternFill("solid", fgColor=MOSS)
header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
subhead_fill = PatternFill("solid", fgColor=ALERCE)
row_even = PatternFill("solid", fgColor=PAPER)
row_odd = PatternFill("solid", fgColor=LINEN)
link_font = Font(name="Calibri", size=10, color=LINK_BLUE, underline="single", bold=True)
body_font = Font(name="Calibri", size=10, color=INK)
bold_font = Font(name="Calibri", size=10, bold=True, color=INK)


def style_header_row(ws, row_idx, num_cols):
    for col in range(1, num_cols + 1):
        c = ws.cell(row=row_idx, column=col)
        c.fill = header_fill
        c.font = header_font
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = cell_border
    ws.row_dimensions[row_idx].height = 28


def main():
    if len(sys.argv) < 3:
        print("Uso: build_wa_excel.py <queue.json> <salida.xlsx>", file=sys.stderr)
        sys.exit(1)

    queue_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])
    out_path.parent.mkdir(parents=True, exist_ok=True)

    data = json.loads(queue_path.read_text(encoding="utf-8"))
    yr = data["activeYear"]
    sendable = data["sendable"]
    without_phone = data["withoutPhone"]
    summary = data["summary"]
    totals = data["totals"]
    templates = data["templates"]

    wb = Workbook()

    # ── Hoja 1: 1_Envio_WhatsApp ──
    ws1 = wb.active
    ws1.title = "1_Envio_WhatsApp"
    headers1 = [
        "N°",
        "Segmento",
        "Curso",
        "Nombre Apoderado",
        "Hijo/a",
        "Teléfono",
        "Enviar WhatsApp",
        "Estado Envío",
        "Mensaje Personalizado",
        "Lista / Origen",
    ]
    ws1.append(headers1)
    style_header_row(ws1, 1, len(headers1))

    for i, item in enumerate(sendable, start=1):
        r = i + 1
        fill = row_even if i % 2 == 1 else row_odd
        vals = [
            i,
            item["segmentLabel"],
            item["curso"],
            item["nombre"],
            item["nino"],
            item["phoneDisplay"],
            "Abrir WhatsApp →",
            "",
            item["message"],
            f"{item['origenLista']} · {item['origen']}",
        ]
        ws1.append(vals)
        for col in range(1, len(headers1) + 1):
            c = ws1.cell(row=r, column=col)
            c.fill = fill
            c.border = cell_border
            if col == 1:
                c.font = body_font
                c.alignment = Alignment(horizontal="center", vertical="center")
            elif col == 7:
                # Hipervínculo nativo de Excel (evita límite 255 chars de =HYPERLINK)
                c.hyperlink = item["waUrl"]
                c.font = link_font
                c.alignment = Alignment(horizontal="center", vertical="center")
            elif col == 9:
                c.font = body_font
                c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
            else:
                c.font = bold_font if col == 4 else body_font
                c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        ws1.row_dimensions[r].height = 68

    widths1 = [6, 23, 18, 25, 20, 17, 20, 15, 62, 30]
    for idx, w in enumerate(widths1, start=1):
        ws1.column_dimensions[get_column_letter(idx)].width = w
    ws1.freeze_panes = "A2"
    ws1.auto_filter.ref = f"A1:{get_column_letter(len(headers1))}{len(sendable) + 1}"

    # ── Hoja 2: 2_Resumen_y_Textos ──
    ws2 = wb.create_sheet("2_Resumen_y_Textos")
    ws2.append([f"Campaña WhatsApp Colegio Waldorf Trekan — Ciclo {yr}", "", "", ""])
    ws2.merge_cells("A1:D1")
    title_cell = ws2["A1"]
    title_cell.fill = header_fill
    title_cell.font = Font(name="Georgia", size=14, bold=True, color="FFFFFF")
    title_cell.alignment = Alignment(horizontal="left", vertical="center")
    ws2.row_dimensions[1].height = 34

    ws2.append(["Generado", data["generatedAt"], "Total enviables WhatsApp", totals["enviables_wa"]])
    ws2.append(["Directorio (email)", totals["directorio"], "Solo teléfono agregados", totals["solo_telefono_agregados"]])
    ws2.append(["Sin teléfono (solo email)", totals["sin_telefono"], "Duplicados tel. omitidos", totals["duplicados_tel_omitidos"]])
    for r in range(2, 5):
        for col in range(1, 5):
            c = ws2.cell(row=r, column=col)
            c.fill = row_odd if r % 2 == 0 else row_even
            c.border = cell_border
            c.font = bold_font if col in (1, 3) else body_font

    ws2.append([])
    ws2.append(["Segmento", "En Directorio", "Enviables WhatsApp", "Solo Email (sin tel.)"])
    style_header_row(ws2, 6, 4)

    r_idx = 7
    for key in ["BIGRADO_2_3", "BIGRADO_4_5", "BIGRADO_6_7", "KINDER_JARDIN", "OTROS"]:
        s = summary[key]
        ws2.append([s["label"], s["directorio"], s["enviables_wa"], s["solo_email"]])
        fill = row_even if r_idx % 2 == 1 else row_odd
        for col in range(1, 5):
            c = ws2.cell(row=r_idx, column=col)
            c.fill = fill
            c.border = cell_border
            c.font = bold_font if col == 1 else body_font
            c.alignment = Alignment(horizontal="left" if col == 1 else "center", vertical="center")
        r_idx += 1

    ws2.append([])
    r_idx += 1
    ws2.cell(row=r_idx, column=1, value="Instrucciones rápidas (Opción A y Opción B)").fill = subhead_fill
    ws2.merge_cells(start_row=r_idx, start_column=1, end_row=r_idx, end_column=4)
    ws2.cell(row=r_idx, column=1).font = header_font
    ws2.row_dimensions[r_idx].height = 24
    r_idx += 1
    instructions = [
        "Opción B (este Excel, cero riesgo de bloqueo): en la hoja '1_Envio_WhatsApp', haz clic en 'Abrir WhatsApp →'. Se abre WhatsApp Web/App con el mensaje personalizado ya escrito; revisa y presiona Enter. Marca 'Enviado' en la columna Estado Envío.",
        "Opción A (automático vía Baileys local): abre http://localhost:3001/qr en Chrome y vincula el celular de Ivonne (Dispositivos vinculados). Luego corre: node scripts/whatsapp_campaign_trekan.mjs --test-phone <numero> y después --send (pausa anti-ban 25–45s + checkpoint anti-duplicados).",
        "No usar 'Lista de Difusión' nativa de WhatsApp para prospectos: solo entrega mensajes a quienes ya tienen guardado el número de Ivonne.",
    ]
    for txt in instructions:
        ws2.cell(row=r_idx, column=1, value=txt)
        ws2.merge_cells(start_row=r_idx, start_column=1, end_row=r_idx, end_column=4)
        c = ws2.cell(row=r_idx, column=1)
        c.font = body_font
        c.fill = row_even
        c.border = cell_border
        c.alignment = Alignment(wrap_text=True, vertical="center")
        ws2.row_dimensions[r_idx].height = 38
        r_idx += 1

    ws2.append([])
    r_idx += 1
    ws2.cell(row=r_idx, column=1, value="Textos Base por Segmento")
    ws2.merge_cells(start_row=r_idx, start_column=1, end_row=r_idx, end_column=4)
    ws2.cell(row=r_idx, column=1).fill = subhead_fill
    ws2.cell(row=r_idx, column=1).font = header_font
    ws2.row_dimensions[r_idx].height = 24
    r_idx += 1

    for key in ["BIGRADO_2_3", "BIGRADO_4_5", "BIGRADO_6_7", "KINDER_JARDIN", "OTROS"]:
        ws2.cell(row=r_idx, column=1, value=summary[key]["label"]).font = bold_font
        ws2.cell(row=r_idx, column=1).fill = row_odd
        ws2.cell(row=r_idx, column=1).border = cell_border
        ws2.cell(row=r_idx, column=1).alignment = Alignment(vertical="top", wrap_text=True)

        ws2.cell(row=r_idx, column=2, value=templates[key].replace("{nombre}", "[Nombre]"))
        ws2.merge_cells(start_row=r_idx, start_column=2, end_row=r_idx, end_column=4)
        c = ws2.cell(row=r_idx, column=2)
        c.font = body_font
        c.fill = row_even
        c.border = cell_border
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws2.row_dimensions[r_idx].height = 96
        r_idx += 1

    for col_idx, w in enumerate([30, 26, 26, 24], start=1):
        ws2.column_dimensions[get_column_letter(col_idx)].width = w

    # ── Hoja 3: 3_Solo_Email_Sin_Tel ──
    ws3 = wb.create_sheet("3_Solo_Email_Sin_Tel")
    headers3 = ["N°", "Segmento", "Curso", "Nombre Apoderado", "Correo", "Hijo/a", "Origen"]
    ws3.append(headers3)
    style_header_row(ws3, 1, len(headers3))
    for i, item in enumerate(without_phone, start=1):
        r = i + 1
        fill = row_even if i % 2 == 1 else row_odd
        ws3.append([i, item["segmentLabel"], item["curso"], item["nombre"], item["email"], item["nino"], item["origen"]])
        for col in range(1, len(headers3) + 1):
            c = ws3.cell(row=r, column=col)
            c.fill = fill
            c.border = cell_border
            c.font = bold_font if col == 4 else body_font
            c.alignment = Alignment(horizontal="center" if col == 1 else "left", vertical="center", wrap_text=True)
        ws3.row_dimensions[r].height = 22

    for col_idx, w in enumerate([6, 24, 20, 26, 32, 20, 34], start=1):
        ws3.column_dimensions[get_column_letter(col_idx)].width = w
    ws3.freeze_panes = "A2"

    wb.save(out_path)
    print(f"Excel guardado: {out_path} ({len(sendable)} filas WhatsApp, {len(without_phone)} solo email)")


if __name__ == "__main__":
    main()
