#!/usr/bin/env python3
"""
Compara Supabase (leads_admision) contra la Google Sheet de Seguimiento Trekan
y opcionalmente envía los faltantes al Apps Script Web App.

Uso:
  python3 scripts/sync_leads_to_gsheet.py --only-new --dry-run
  python3 scripts/sync_leads_to_gsheet.py --only-new --push
  python3 scripts/sync_leads_to_gsheet.py --all --push
"""
import argparse
import csv
import io
import json
import os
import re
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

SHEET_ID = "15dY70AgE3N0cyw5HBo4LQ6j4YtoczobtPJ7xMdvhN8E"
GID = "1432253049"

COURSE_MATCHERS = [
    (re.compile(r"medio\s*menor", re.I), "Medio Menor"),
    (re.compile(r"medio\s*mayor", re.I), "Medio Mayor"),
    (re.compile(r"pre[-\s]*k[ií]nder", re.I), "Pre-Kínder"),
    (re.compile(r"k[ií]nder", re.I), "Kínder"),
    (re.compile(r"\b1(ro|°|o)?\s*b[aá]sico", re.I), "1° Básico"),
    (re.compile(r"\b2(do|°|o)?\s*b[aá]sico", re.I), "2° Básico"),
    (re.compile(r"\b3(ro|°|o)?\s*b[aá]sico", re.I), "3° Básico"),
    (re.compile(r"\b4(to|°|o)?\s*b[aá]sico", re.I), "4° Básico"),
    (re.compile(r"\b5(to|°|o)?\s*b[aá]sico", re.I), "5° Básico"),
    (re.compile(r"\b6(to|°|o)?\s*b[aá]sico", re.I), "6° Básico"),
    (re.compile(r"\b7(mo|°|o)?\s*b[aá]sico", re.I), "7° Básico"),
    (re.compile(r"\b8(vo|°|o)?\s*b[aá]sico", re.I), "8° Básico"),
    (re.compile(r"\b1(ro|°|o)?\s*medio", re.I), "1° Medio"),
    (re.compile(r"\b2(do|°|o)?\s*medio", re.I), "2° Medio"),
    (re.compile(r"\b3(ro|°|o)?\s*medio", re.I), "3° Medio"),
    (re.compile(r"\b4(to|°|o)?\s*medio", re.I), "4° Medio"),
]


def load_env(path=".env.local"):
    env = dict(os.environ)
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                env.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return env


def digits_tail(val):
    d = re.sub(r"\D", "", val or "")
    return d[-8:] if len(d) >= 8 else d


def dedup_key(name, phone, email):
    tail = digits_tail(phone)
    em = (email or "").strip().lower()
    return f"{(name or '').strip().lower()}|{tail or em}"


def extract_field(curso_postula, key):
    for part in (curso_postula or "").split("|"):
        part = part.strip()
        if part.lower().startswith(f"{key.lower()}:"):
            return part[len(key) + 1 :].strip()
    return ""


def normalize_course(raw):
    base = (raw or "").split("|")[0].strip()
    if not base:
        return "Por consultar"
    hits = [label for rx, label in COURSE_MATCHERS if rx.search(base)]
    if len(hits) == 1 and "," not in base:
        return hits[0]
    return re.sub(r"\s*\(\d{4}\)", "", base).strip()


def map_etapa(estado):
    return {
        "entrevista": "Visita agendada",
        "evaluacion": "Decisión pendiente",
        "matriculado": "Matriculado",
        "no_corresponde": "Descartado",
        "no_continua": "Descartado",
    }.get((estado or "").lower(), "Nuevo")


def map_canal(origen):
    o = (origen or "").lower()
    if "whatsapp" in o:
        return "WhatsApp"
    if "correo" in o or "email" in o:
        return "Correo electrónico"
    if "llamada" in o:
        return "Llamada"
    if "presencial" in o:
        return "Presencial"
    return "Otro"


def fmt_date(iso):
    if not iso:
        return datetime.now(ZoneInfo("America/Santiago")).strftime("%Y-%m-%d")
    dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return dt.astimezone(ZoneInfo("America/Santiago")).strftime("%Y-%m-%d")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only-new", action="store_true", help="Solo leads con estado=nuevo")
    parser.add_argument("--all", action="store_true", help="Todos los leads faltantes")
    parser.add_argument("--push", action="store_true", help="Enviar al Apps Script Webhook")
    parser.add_argument("--dry-run", action="store_true", help="Solo mostrar qué falta (sin escribir)")
    args = parser.parse_args()

    env = load_env()
    sb_url = env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
    sb_key = env["SUPABASE_SERVICE_ROLE_KEY"]

    req = urllib.request.Request(
        f"{sb_url}/rest/v1/leads_admision?select=*&order=created_at.asc",
        headers={"apikey": sb_key, "Authorization": f"Bearer {sb_key}"},
    )
    sb_rows = json.loads(urllib.request.urlopen(req).read().decode())

    csv_url = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid={GID}"
    gs_rows = list(csv.reader(io.StringIO(urllib.request.urlopen(csv_url).read().decode("utf-8", errors="replace"))))

    existing_keys = set()
    existing_names = set()
    for r in gs_rows[12:]:
        if len(r) > 1 and r[1].strip():
            existing_names.add(r[1].strip().lower())
            existing_keys.add(dedup_key(r[1], r[5] if len(r) > 5 else "", r[6] if len(r) > 6 else ""))

    to_sync = []
    for row in sb_rows:
        if args.only_new and row.get("estado") != "nuevo":
            continue
        name = (row.get("nombre_apoderado") or "").strip()
        if not name:
            continue
        k = dedup_key(name, row.get("telefono_apoderado"), row.get("email_apoderado"))
        if k in existing_keys or name.lower() in existing_names:
            continue

        raw_curso = row.get("curso_postula") or ""
        to_sync.append({
            "supabaseId": row.get("id", ""),
            "fechaFormulario": fmt_date(row.get("created_at")),
            "apoderado": name,
            "nombreNino": (row.get("nombre_nino") or "").strip(),
            "edad": (row.get("edad_nino") or "").strip(),
            "cursoPostulado": normalize_course(raw_curso),
            "telefono": (row.get("telefono_apoderado") or "").strip(),
            "correo": (row.get("email_apoderado") or "").strip(),
            "horarioPreferido": (row.get("horario_preferido") or "").strip() or extract_field(raw_curso, "Horario"),
            "dudasComentarios": (row.get("dudas_comentarios") or "").strip() or extract_field(raw_curso, "Dudas") or (row.get("notas") or "").strip(),
            "etapa": map_etapa(row.get("estado")),
            "canal": map_canal(row.get("origen")),
            "notasAnteriores": f"Origen: {row.get('origen')}" if row.get("origen") else "",
        })

    print(f"Supabase total: {len(sb_rows)} | En Sheet actual: {len(existing_names)} | Faltantes seleccionados: {len(to_sync)}")
    for item in to_sync[:15]:
        print(f"  + {item['fechaFormulario']} | {item['cursoPostulado']} | {item['etapa']} | {item['canal']}")

    if not args.push or args.dry_run:
        return

    webhook_url = env.get("GOOGLE_SHEET_WEBHOOK_URL")
    if not webhook_url:
        raise SystemExit("Falta GOOGLE_SHEET_WEBHOOK_URL en .env.local o entorno.")

    payload = json.dumps({
        "secret": env.get("GOOGLE_SHEET_WEBHOOK_SECRET", env.get("WEBHOOK_SECRET", "")),
        "leads": to_sync,
    }).encode()
    post_req = urllib.request.Request(
        webhook_url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    resp = urllib.request.urlopen(post_req).read().decode()
    print("Apps Script response:", resp)


if __name__ == "__main__":
    main()
