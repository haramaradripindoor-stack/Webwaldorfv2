/**
 * Colegio Waldorf Trekan — Receptor automático de leads para Google Sheets
 * Pegar en: Extensiones > Apps Script dentro de la planilla "Seguimiento"
 * Publicar como: Aplicación web (Ejecutar como: Yo | Quién tiene acceso: Cualquier usuario)
 */

const SHEET_NAME = '📋 Seguimiento';
const HEADER_ROW = 12;
const FIRST_DATA_ROW = 13;
const TEMPLATE_ROW = 13;
const MAX_PREFILLED_FORMULA_ROW = 88;
// Cambia esta clave y pon la misma en GOOGLE_SHEET_WEBHOOK_SECRET
const WEBHOOK_SECRET = 'CAMBIAR_POR_TU_SECRETO_TREKAN_2027';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    if (WEBHOOK_SECRET && payload.secret !== WEBHOOK_SECRET) {
      return jsonOut({ ok: false, error: 'Unauthorized' });
    }

    const items = Array.isArray(payload.leads)
      ? payload.leads
      : payload.lead
      ? [payload.lead]
      : [];

    if (items.length === 0) {
      return jsonOut({ ok: false, error: 'Sin leads en payload' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonOut({ ok: false, error: `No existe la pestaña ${SHEET_NAME}` });
    }

    // Leer filas existentes desde fila 13 para evitar duplicados y encontrar última fila real en col B
    const lastPossibleRow = Math.max(sheet.getLastRow(), FIRST_DATA_ROW);
    const existingRows = sheet.getRange(FIRST_DATA_ROW, 1, lastPossibleRow - HEADER_ROW, 7).getValues();

    let lastDataOffset = -1;
    const seenKeys = new Set();

    for (let i = 0; i < existingRows.length; i++) {
      const apoderado = String(existingRows[i][1] || '').trim();
      if (apoderado) {
        lastDataOffset = i;
        const phone = normalizeDigits(existingRows[i][5]);
        const email = String(existingRows[i][6] || '').trim().toLowerCase();
        seenKeys.add(buildKey(apoderado, phone, email));
      }
    }

    let nextRow = FIRST_DATA_ROW + lastDataOffset + 1;
    let inserted = 0;
    let skipped = 0;

    for (const item of items) {
      const apoderado = String(item.apoderado || '').trim();
      if (!apoderado) {
        skipped++;
        continue;
      }

      const key = buildKey(apoderado, normalizeDigits(item.telefono), String(item.correo || '').trim().toLowerCase());
      if (seenKeys.has(key)) {
        skipped++;
        continue;
      }

      // Escribir columnas A..J, L y P respetando las columnas de fórmulas Q..U
      sheet.getRange(nextRow, 1, 1, 10).setValues([[
        item.fechaFormulario || '',
        apoderado,
        item.nombreNino || '',
        item.edad || '',
        item.cursoPostulado || '',
        item.telefono || '',
        item.correo || '',
        item.horarioPreferido || '',
        item.dudasComentarios || '',
        item.etapa || 'Nuevo',
      ]]);

      if (item.canal) {
        sheet.getRange(nextRow, 12).setValue(item.canal);
      }
      if (item.notasAnteriores) {
        sheet.getRange(nextRow, 16).setValue(item.notasAnteriores);
      }

      // Si pasamos la fila 88, copiamos fórmulas Q..U y validaciones desde la fila plantilla
      if (nextRow > MAX_PREFILLED_FORMULA_ROW) {
        sheet.getRange(TEMPLATE_ROW, 17, 1, 5).copyTo(sheet.getRange(nextRow, 17, 1, 5), { contentsOnly: false });
        sheet.getRange(TEMPLATE_ROW, 10).copyTo(sheet.getRange(nextRow, 10), { validationsOnly: true });
        sheet.getRange(TEMPLATE_ROW, 12).copyTo(sheet.getRange(nextRow, 12), { validationsOnly: true });
      }

      seenKeys.add(key);
      nextRow++;
      inserted++;
    }

    return jsonOut({ ok: true, status: inserted > 0 ? 'inserted' : 'duplicate_skipped', inserted, skipped });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function normalizeDigits(v) {
  return String(v || '').replace(/\D/g, '').slice(-8);
}

function buildKey(apoderado, phoneTail, email) {
  return `${apoderado.toLowerCase()}|${phoneTail || email || ''}`;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
