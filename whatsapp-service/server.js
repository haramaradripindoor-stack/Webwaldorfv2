const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const QRCode = require('qrcode');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use((req, res, next) => {
    if (req.headers['access-control-request-private-network']) {
        res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    next();
});
app.use(cors());
app.use(bodyParser.json());

let sock;
let currentStatus = 'disconnected';
let currentQr = null;

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    let waVersion;
    try {
        const latest = await fetchLatestBaileysVersion();
        waVersion = latest.version;
        console.log(`[TREKAN] Usando versión WA Web: ${waVersion.join('.')}`);
    } catch (err) {
        console.warn('[TREKAN] No se pudo obtener versión WA Web, usando default:', err?.message || err);
    }

    sock = makeWASocket({
        ...(waVersion ? { version: waVersion } : {}),
        auth: state,
        printQRInTerminal: false, // Regla estricta: Deprecado en versiones recientes
        logger: pino({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if(qr) {
            currentQr = qr;
            currentStatus = 'qr';
            console.log('\n[TREKAN] Escanea este código QR con el WhatsApp de Coordinación:\n');
            qrcode.generate(qr, { small: true });
        }

        if(connection === 'close') {
            currentStatus = 'disconnected';
            currentQr = null;
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Conexión cerrada. Reconectando...', shouldReconnect);
            if(shouldReconnect) {
                setTimeout(() => { connectToWhatsApp().catch((e) => console.error('Error reconectando:', e?.message || e)); }, 3000);
            } else {
                console.log('Se cerró la sesión de WhatsApp de forma permanente.');
            }
        } else if(connection === 'open') {
            currentStatus = 'connected';
            currentQr = null;
            console.log('\n[TREKAN] WhatsApp conectado exitosamente. El servicio está listo.\n');
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if(!msg.message) return;
        
        const sender = msg.key.remoteJid;
        
        // Regla estricta: Ignorar grupos y estados
        if (sender.endsWith('@g.us') || sender.includes('broadcast')) return;
        
        // Regla CERO BOTS:
        // Aquí NO hay auto-respuesta. Solo registramos la entrada si quisieramos,
        // pero Baileys permanece en silencio absoluto.
        console.log(`[AVISO] Mensaje entrante de ${sender}. (Baileys no responderá).`);
    });
}

connectToWhatsApp();


function normalizePhone(raw) {
    const str = String(raw || '').trim();
    const hasPlus = str.startsWith('+');
    let digits = str.replace(/[^0-9]/g, '');
    if (digits.length < 8) return null;
    if (hasPlus && !digits.startsWith('56') && digits.length >= 10) {
        return digits;
    }
    if (digits.length === 11 && digits.startsWith('569')) {
        return digits;
    }
    if (digits.length === 9 && digits.startsWith('9')) {
        return '56' + digits;
    }
    if (digits.length === 8) {
        return '569' + digits;
    }
    if (digits.length === 10 && digits.startsWith('56')) {
        return '569' + digits.slice(-8);
    }
    return digits;
}

app.get('/api/status', (req, res) => {
    res.json({ status: currentStatus, qr: currentQr });
});

app.get('/api/status-qr', async (req, res) => {
    try {
        const qrDataUrl = currentQr
            ? await QRCode.toDataURL(currentQr, { width: 320, margin: 2 })
            : null;
        res.json({ status: currentStatus, qrDataUrl });
    } catch (err) {
        res.status(500).json({ status: currentStatus, qrDataUrl: null, error: 'Error generando QR local' });
    }
});

app.get('/qr', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Vincular WhatsApp · Colegio Waldorf Trekan</title>
<style>
  body { margin:0; font-family: Georgia, serif; background:#EFEAE0; color:#1F2420; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:24px; }
  .card { background:#FDFBF7; border:1px solid #E5DEC9; border-radius:18px; max-width:440px; width:100%; padding:36px 28px; text-align:center; box-shadow:0 12px 32px rgba(26,53,38,0.08); }
  .tag { font-family: system-ui, sans-serif; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#B85C3A; font-weight:700; margin:0 0 8px; }
  h1 { color:#1A3526; font-size:24px; margin:0 0 10px; font-weight:normal; }
  p { color:#5C665E; font-size:14px; line-height:1.6; margin:0 0 18px; font-family:system-ui,sans-serif; }
  .qr-wrap { display:inline-block; padding:14px; background:#fff; border:2px dashed #D4A359; border-radius:16px; margin-bottom:16px; }
  img { display:block; width:280px; height:280px; }
  .badge { display:inline-block; padding:8px 16px; border-radius:999px; font-family:system-ui,sans-serif; font-size:13px; font-weight:700; }
  .ok { background:#E6F4EA; color:#1A3526; border:1px solid #B7DEC0; }
  .wait { background:#FEF7E6; color:#8A5A10; border:1px solid #F0D9A8; }
  .steps { text-align:left; background:#F5EFE4; border-radius:12px; padding:14px 16px; font-family:system-ui,sans-serif; font-size:13px; line-height:1.65; color:#1F2420; margin-top:12px; }
</style>
</head>
<body>
  <div class="card">
    <p class="tag">Motor Local · Trekan</p>
    <h1>WhatsApp de Admisión</h1>
    <div id="content"><span class="badge wait">Iniciando conexión...</span></div>
  </div>
<script>
async function refresh() {
  try {
    const r = await fetch('/api/status-qr');
    const d = await r.json();
    const el = document.getElementById('content');
    if (d.status === 'connected') {
      el.innerHTML = '<div class="badge ok">WhatsApp conectado y listo</div><p style="margin-top:14px;">La sesión de Ivonne está activa en este equipo. Ya puedes volver al panel o ejecutar el script de envío controlado.</p>';
    } else if (d.qrDataUrl) {
      el.innerHTML = '<p>Escanea este código desde el celular de Ivonne:</p><div class="qr-wrap"><img src="' + d.qrDataUrl + '" alt="QR WhatsApp" /></div><div class="steps"><strong>1.</strong> Abre WhatsApp en el celular.<br><strong>2.</strong> Toca <em>Dispositivos vinculados</em>.<br><strong>3.</strong> Toca <em>Vincular un dispositivo</em> y apunta la cámara aquí.</div>';
    } else {
      el.innerHTML = '<span class="badge wait">Iniciando conexión con WhatsApp...</span><p style="margin-top:12px;">Generando código QR local (se actualiza automáticamente cada 3s).</p>';
    }
  } catch (e) {
    document.getElementById('content').innerHTML = '<span class="badge wait">Esperando servicio local...</span>';
  }
}
refresh();
setInterval(refresh, 3000);
</script>
</body>
</html>`);
});

app.post('/api/send-message', async (req, res) => {
    try {
        if (currentStatus !== 'connected' || !sock) {
            return res.status(503).json({
                error: 'WhatsApp no conectado. Escanea el QR primero en http://localhost:3001/qr'
            });
        }

        const { phone, message } = req.body;
        if (!phone || !message) {
            return res.status(400).json({ error: 'Faltan parámetros (phone, message)' });
        }

        const digits = normalizePhone(phone);
        if (!digits) {
            return res.status(400).json({ error: 'Número de teléfono inválido' });
        }
        const jid = `${digits}@s.whatsapp.net`;

        await sock.sendMessage(jid, { text: message });

        console.log(`[TREKAN] Mensaje enviado exitosamente a ***${digits.slice(-4)}`);
        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Error enviando mensaje:', error?.message || error);
        res.status(500).json({ error: 'Error enviando mensaje' });
    }
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`🚀 Servicio Baileys corriendo en http://localhost:${PORT}`);
});
