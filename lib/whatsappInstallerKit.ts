import ADMISION_CONFIG from '@/config/admision';

export interface ZipEntry {
  name: string;
  content: Buffer | string;
  executable?: boolean;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Construye un archivo ZIP estándar (método STORE, sin compresión ni dependencias externas)
 * con soporte UTF-8 y atributos Unix para conservar permisos de ejecución en macOS.
 */
export function buildZipBuffer(entries: ZipEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  // Marca de tiempo fija DOS (2026-01-01 00:00:00) para salidas deterministas
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const utf8Flag = 0x0800;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const dataBuf = Buffer.isBuffer(entry.content)
      ? entry.content
      : Buffer.from(entry.content, 'utf8');
    const checksum = crc32(dataBuf);
    const size = dataBuf.length;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // local file header signature
    localHeader.writeUInt16LE(20, 4); // version needed to extract
    localHeader.writeUInt16LE(utf8Flag, 6); // general purpose bit flag (UTF-8)
    localHeader.writeUInt16LE(0, 8); // compression method: STORE
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(size, 18); // compressed size
    localHeader.writeUInt32LE(size, 22); // uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra field length

    localParts.push(localHeader, nameBuf, dataBuf);

    const unixMode = entry.executable ? 0o100755 : 0o100644;
    const externalAttrs = (unixMode << 16) >>> 0;

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // central file header signature
    centralHeader.writeUInt16LE((3 << 8) | 20, 4); // version made by: Unix (3) + 2.0
    centralHeader.writeUInt16LE(20, 6); // version needed to extract
    centralHeader.writeUInt16LE(utf8Flag, 8); // general purpose bit flag (UTF-8)
    centralHeader.writeUInt16LE(0, 10); // compression method: STORE
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra field length
    centralHeader.writeUInt16LE(0, 32); // file comment length
    centralHeader.writeUInt16LE(0, 34); // disk number start
    centralHeader.writeUInt16LE(0, 36); // internal file attributes
    centralHeader.writeUInt32LE(externalAttrs, 38); // external file attributes (Unix mode)
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0); // end of central dir signature
  endRecord.writeUInt16LE(0, 4); // number of this disk
  endRecord.writeUInt16LE(0, 6); // disk where central directory starts
  endRecord.writeUInt16LE(entries.length, 8); // total entries on this disk
  endRecord.writeUInt16LE(entries.length, 10); // total entries in central dir
  endRecord.writeUInt32LE(centralDirBuf.length, 12); // size of central dir
  endRecord.writeUInt32LE(offset, 16); // offset of central dir
  endRecord.writeUInt16LE(0, 20); // zip comment length

  return Buffer.concat([...localParts, centralDirBuf, endRecord]);
}

export function buildMacLauncherScript(): string {
  return `#!/bin/bash
cd "$(dirname "$0")"

echo "========================================================"
echo "  Motor Local de WhatsApp - Colegio Waldorf Trekan"
echo "========================================================"
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "Falta instalar Node.js (solo se hace una vez en este Mac)."
  echo ""
  echo "1. Descarga la version LTS desde: https://nodejs.org"
  echo "2. Abre el instalador y sigue los pasos (Siguiente -> Instalar)."
  echo "3. Vuelve a hacer doble clic en Iniciar-WhatsApp-Trekan.command."
  echo ""
  read -r -p "Presiona Enter para abrir https://nodejs.org en tu navegador... " _
  open "https://nodejs.org"
  exit 1
fi

echo "Node.js detectado: $(node -v)"

if [ ! -d "node_modules" ]; then
  echo ""
  echo "Instalando librerias por primera vez (tarda 1 a 2 minutos)..."
  npm install --no-audit --no-fund
  if [ $? -ne 0 ]; then
    echo ""
    echo "Hubo un problema al instalar las librerias. Revisa tu conexion a internet."
    read -r -p "Presiona Enter para cerrar..." _
    exit 1
  fi
fi

echo ""
echo "Iniciando motor en http://localhost:3001 ..."
echo "Se abrira la pantalla del codigo QR en tu navegador en 3 segundos."
echo "IMPORTANTE: NO cierres esta ventana mientras estes enviando mensajes."
echo "Para apagar el motor al terminar, cierra esta ventana o presiona Ctrl + C."
echo ""

(sleep 3 && open "http://localhost:3001/qr") &
node server.js

echo ""
read -r -p "El motor se detuvo. Presiona Enter para cerrar esta ventana..." _
`;
}

export function buildWindowsLauncherScript(): string {
  const lines = [
    '@echo off',
    'chcp 65001 >nul',
    'cd /d "%~dp0"',
    'echo ========================================================',
    'echo   Motor Local de WhatsApp - Colegio Waldorf Trekan',
    'echo ========================================================',
    'echo.',
    'where node >nul 2>nul',
    'if %errorlevel% neq 0 (',
    '  echo Falta instalar Node.js ^(solo se hace una vez en este equipo^).',
    '  echo.',
    '  echo 1. Descarga la version LTS desde: https://nodejs.org',
    '  echo 2. Ejecuta el instalador y sigue los pasos ^(Next -^> Install^).',
    '  echo 3. Vuelve a hacer doble clic en Iniciar-WhatsApp-Trekan.bat.',
    '  echo.',
    '  start https://nodejs.org',
    '  pause',
    '  exit /b 1',
    ')',
    'for /f "delims=" %%v in (\'node -v\') do echo Node.js detectado: %%v',
    'if not exist "node_modules" (',
    '  echo.',
    '  echo Instalando librerias por primera vez ^(tarda 1 a 2 minutos^)...',
    '  call npm install --no-audit --no-fund',
    '  if errorlevel 1 (',
    '    echo.',
    '    echo Hubo un problema al instalar las librerias. Revisa tu conexion a internet.',
    '    pause',
    '    exit /b 1',
    '  )',
    ')',
    'echo.',
    'echo Iniciando motor en http://localhost:3001 ...',
    'echo Se abrira la pantalla del codigo QR en tu navegador en 3 segundos.',
    'echo IMPORTANTE: NO cierres esta ventana mientras estes enviando mensajes.',
    'echo Para apagar el motor al terminar, cierra esta ventana.',
    'echo.',
    'start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3001/qr"',
    'node server.js',
    'echo.',
    'pause',
    '',
  ];
  return lines.join('\r\n');
}

export function buildReadmeTxt(): string {
  const yr = ADMISION_CONFIG.activeYear;
  return `MOTOR LOCAL DE WHATSAPP — COLEGIO WALDORF TREKAN (Admision ${yr})
================================================================

Esta carpeta te permite enviar mensajes de WhatsApp de forma cuidada
y controlada directamente desde el Panel CRM del colegio:
https://colegiowaldorftrekan.cl/admin/admisiones

----------------------------------------------------------------
REQUISITO UNICO (SOLO LA PRIMERA VEZ)
----------------------------------------------------------------
Instala Node.js (version LTS) desde: https://nodejs.org
Si no sabes si ya lo tienes instalado, abre el iniciador del paso 2:
el mismo archivo te avisara si falta.

----------------------------------------------------------------
PASOS PARA INSTALAR Y USAR
----------------------------------------------------------------
1. Descomprime este archivo ZIP en una carpeta fija de tu equipo
   (por ejemplo: Documentos/motor-whatsapp-trekan).
   No lo ejecutes desde dentro del ZIP sin descomprimir.

2. Abre el iniciador segun tu computador:
   - Mac: doble clic en Iniciar-WhatsApp-Trekan.command
     Si macOS dice que el desarrollador no esta verificado:
     haz CLIC DERECHO sobre el archivo -> Abrir -> Abrir.
   - Windows: doble clic en Iniciar-WhatsApp-Trekan.bat
     Si Windows muestra aviso de proteccion:
     haz clic en "Mas informacion" -> "Ejecutar de todas formas".

   La primera vez descargara sus librerias (1 a 2 minutos).
   NO cierres la ventana negra mientras estes enviando mensajes.

3. Se abrira tu navegador en http://localhost:3001/qr
   En el celular de Admision abre:
   WhatsApp -> Dispositivos vinculados -> Vincular un dispositivo
   y escanea el codigo QR.
   Cuando veas "WhatsApp conectado y listo", ya puedes enviar.

4. Abre https://colegiowaldorftrekan.cl/admin/admisiones
   en Google Chrome o Microsoft Edge (recomendados; Safari puede
   bloquear conexiones locales desde sitios HTTPS).
   Filtra o selecciona las familias, pulsa "Comunicar" y elige
   la pestana WhatsApp o Correo.

----------------------------------------------------------------
REGLAS DE CUIDADO Y PRIVACIDAD (ANTI-BAN & ZERO-LEAK)
----------------------------------------------------------------
- El envio automatico agrega pausas aleatorias de 25 a 45 segundos
  entre familias y un descanso de 90 a 120 segundos cada 15 envios.
- El motor NO tiene respuestas automaticas (cero bots), y siempre
  ignora grupos y estados.
- Tu sesion queda guardada SOLO en este computador (carpeta local
  auth_info_baileys). Nunca compartas esa carpeta con nadie.
- Si prefieres no instalar nada, desde /admin/admisiones siempre
  puedes usar los botones 1-a-1 ("Abrir WA"), descargar Excel (.xlsx)
  con enlaces listos o enviar correos masivos (BCC).

Para mas detalle abre Manual-Motor-WhatsApp-CRM-Trekan.html.
`;
}

export function buildPrintableGuideHtml(): string {
  const yr = ADMISION_CONFIG.activeYear;
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Manual Motor WhatsApp y Correo CRM — Colegio Waldorf Trekan (${yr})</title>
<style>
  :root {
    --paper: #FDFBF7;
    --cream: #EFEAE0;
    --sand: #E5DEC9;
    --moss: #1A3526;
    --moss-soft: #2C503C;
    --terracotta: #B85C3A;
    --gold: #D4A359;
    --ink: #1F2420;
    --muted: #5C665E;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--cream);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    line-height: 1.6;
    padding: 32px 16px;
  }
  .sheet {
    max-width: 820px;
    margin: 0 auto;
    background: var(--paper);
    border: 1px solid var(--sand);
    border-radius: 18px;
    padding: 44px 48px;
    box-shadow: 0 12px 32px rgba(26, 53, 38, 0.08);
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 1px solid var(--sand);
    padding-bottom: 20px;
    margin-bottom: 28px;
  }
  h1 {
    font-family: Georgia, "Times New Roman", serif;
    color: var(--moss);
    font-size: 28px;
    line-height: 1.25;
    margin: 0 0 8px;
    font-weight: 700;
  }
  h2 {
    font-family: Georgia, "Times New Roman", serif;
    color: var(--moss);
    font-size: 20px;
    margin: 28px 0 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--sand);
  }
  h3 {
    font-size: 15px;
    color: var(--moss);
    margin: 0 0 4px;
  }
  p { margin: 0 0 12px; font-size: 14px; }
  .subtitle { color: var(--muted); font-size: 14px; margin: 0; }
  .print-btn {
    background: var(--moss);
    color: #fff;
    border: 0;
    border-radius: 10px;
    padding: 10px 16px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    margin: 14px 0;
  }
  .card {
    background: #fff;
    border: 1px solid var(--sand);
    border-radius: 12px;
    padding: 16px 18px;
  }
  .card p { font-size: 13px; color: var(--muted); margin: 0; }
  .badge {
    display: inline-block;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    margin-bottom: 6px;
    background: #E6F4EA;
    color: var(--moss);
  }
  .badge-soft {
    background: #FEF7E6;
    color: #8A5A10;
  }
  .step {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding: 14px 0;
    border-bottom: 1px dashed var(--sand);
  }
  .step:last-child { border-bottom: 0; }
  .step-num {
    flex: 0 0 30px;
    height: 30px;
    border-radius: 999px;
    background: var(--moss);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 14px;
  }
  .step-body { font-size: 14px; }
  .note {
    background: #F5EFE4;
    border-left: 4px solid var(--terracotta);
    border-radius: 8px;
    padding: 14px 16px;
    font-size: 13.5px;
    margin: 16px 0;
  }
  .note-ok {
    background: #EEF5F0;
    border-left-color: var(--moss);
  }
  code {
    background: #EFEAE0;
    color: var(--moss);
    padding: 2px 6px;
    border-radius: 5px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
  }
  ul { margin: 8px 0 0; padding-left: 20px; font-size: 13.5px; }
  li { margin-bottom: 6px; }
  .footer {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid var(--sand);
    font-size: 12px;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  @media (max-width: 640px) {
    .sheet { padding: 24px 20px; }
    .grid { grid-template-columns: 1fr; }
    .topbar { flex-direction: column; }
  }
  @media print {
    body { background: #fff; padding: 0; }
    .sheet { border: 0; box-shadow: none; padding: 12px 16px; max-width: none; }
    .print-btn { display: none; }
  }
</style>
</head>
<body>
  <main class="sheet">
    <header class="topbar">
      <div>
        <h1>Manual de Envío WhatsApp y Correo desde CRM</h1>
        <p class="subtitle">Colegio Waldorf Trekan · Proceso Admisión ${yr} · Puerto Varas</p>
      </div>
      <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
    </header>

    <p>
      Desde <strong>Panel Trekan → Admisiones CRM</strong> (<code>colegiowaldorftrekan.cl/admin/admisiones</code>),
      el equipo de admisión puede comunicarse con las familias filtradas o seleccionadas usando el botón
      <strong>Comunicar</strong>, sin salir del sistema.
    </p>

    <h2>1. Modalidades disponibles</h2>
    <div class="grid">
      <div class="card">
        <span class="badge">Sin instalar nada</span>
        <h3>WhatsApp 1-a-1 (Abrir WA)</h3>
        <p>Abre cada conversación con el mensaje ya redactado según el curso y nombre de la familia. Marca cada fila enviada para no repetir.</p>
      </div>
      <div class="card">
        <span class="badge">Sin instalar nada</span>
        <h3>Excel nativo (.xlsx)</h3>
        <p>Descarga la selección actual con enlaces directos <code>wa.me</code> listos para hacer clic desde el computador o compartir al equipo.</p>
      </div>
      <div class="card">
        <span class="badge">Sin instalar nada</span>
        <h3>Correo masivo (BCC)</h3>
        <p>Envía comunicados con el diseño editorial de Trekan en copia oculta (BCC) usando las plantillas del colegio, cuidando la privacidad entre familias.</p>
      </div>
      <div class="card">
        <span class="badge badge-soft">Requiere kit local</span>
        <h3>WhatsApp automático anti-ban</h3>
        <p>Con el motor local vinculado al WhatsApp de Admisión, despacha uno a uno con pausas humanas de 25 a 45 s y botón Detener.</p>
      </div>
    </div>

    <h2>2. Instalación del motor local (Mac y Windows)</h2>
    <div class="step">
      <div class="step-num">1</div>
      <div class="step-body">
        <strong>Instalar Node.js (solo la primera vez):</strong>
        Descarga e instala la versión <strong>LTS</strong> desde <code>https://nodejs.org</code>.
        Es gratuito y toma menos de 2 minutos.
      </div>
    </div>
    <div class="step">
      <div class="step-num">2</div>
      <div class="step-body">
        <strong>Descomprimir el kit y abrir el iniciador:</strong>
        Extrae el archivo <code>motor-whatsapp-trekan.zip</code> en una carpeta fija (ej. Documentos).
        <ul>
          <li><strong>Mac:</strong> doble clic en <code>Iniciar-WhatsApp-Trekan.command</code>. Si macOS pide permiso, haz clic derecho → <em>Abrir</em> → <em>Abrir</em>.</li>
          <li><strong>Windows:</strong> doble clic en <code>Iniciar-WhatsApp-Trekan.bat</code>. Si aparece aviso de Windows, elige <em>Más información</em> → <em>Ejecutar de todas formas</em>.</li>
        </ul>
        La primera vez instalará sus librerías (1 a 2 minutos). Mantén abierta la ventana negra mientras uses el envío automático.
      </div>
    </div>
    <div class="step">
      <div class="step-num">3</div>
      <div class="step-body">
        <strong>Vincular el WhatsApp del colegio:</strong>
        Se abrirá automáticamente <code>http://localhost:3001/qr</code>.
        En el celular de Admisión abre <em>WhatsApp → Dispositivos vinculados → Vincular un dispositivo</em> y escanea el código QR.
        Espera a ver el aviso <strong>"WhatsApp conectado y listo"</strong>.
      </div>
    </div>
    <div class="step">
      <div class="step-num">4</div>
      <div class="step-body">
        <strong>Enviar desde Admisiones CRM:</strong>
        Entra a <code>colegiowaldorftrekan.cl/admin/admisiones</code>, filtra por etapa o curso (o marca casillas),
        pulsa <strong>Comunicar</strong>, revisa la lista y el mensaje, y pulsa iniciar envío.
        También puedes revisar el estado en cualquier momento en <strong>Motor WhatsApp</strong> (<code>/admin/whatsapp</code>).
      </div>
    </div>

    <div class="note">
      <strong>Navegador recomendado:</strong> Usa <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>.
      Safari puede bloquear la comunicación entre una web HTTPS y el motor local (<code>localhost:3001</code>).
    </div>

    <h2>3. Reglas de cuidado anti-ban y privacidad</h2>
    <div class="note note-ok">
      <ul>
        <li><strong>Cadencia segura:</strong> pausa aleatoria de <strong>25 a 45 segundos</strong> entre mensajes y descanso automático de <strong>90 a 120 segundos</strong> cada 15 envíos.</li>
        <li><strong>Cero bots:</strong> el motor no responde mensajes entrantes de forma automática e ignora siempre grupos y estados.</li>
        <li><strong>Privacidad local (Zero-Leak):</strong> la vinculación del código QR se genera 100% en tu equipo (sin servicios externos) y la sesión queda guardada solo en tu carpeta local (<code>auth_info_baileys</code>). Nunca compartas esa carpeta.</li>
        <li><strong>Cierre limpio:</strong> al terminar tu jornada de envíos, cierra la ventana del iniciador. Cuando reinicies el equipo, vuelve a abrirlo (no necesitarás volver a escanear el QR si la sesión sigue activa).</li>
      </ul>
    </div>

    <footer class="footer">
      <span>Colegio Waldorf Trekan · Las Azaleas 96, Parque Ivian 1, Puerto Varas</span>
      <span>Admisión ${yr} · Uso interno administrativo</span>
    </footer>
  </main>
</body>
</html>
`;
}
