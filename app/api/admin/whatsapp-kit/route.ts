import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import {
  buildMacLauncherScript,
  buildPrintableGuideHtml,
  buildReadmeTxt,
  buildWindowsLauncherScript,
  buildZipBuffer,
} from '@/lib/whatsappInstallerKit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const format = request.nextUrl.searchParams.get('format') || 'zip';
  const preview = request.nextUrl.searchParams.get('preview') === '1';

  if (format === 'guide') {
    const html = buildPrintableGuideHtml();
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': preview
          ? 'inline; filename="Manual-Motor-WhatsApp-CRM-Trekan.html"'
          : 'attachment; filename="Manual-Motor-WhatsApp-CRM-Trekan.html"',
        'Cache-Control': 'no-store',
      },
    });
  }

  try {
    const serviceDir = path.join(process.cwd(), 'whatsapp-service');
    const serverJs = fs.readFileSync(path.join(serviceDir, 'server.js'));
    const packageJson = fs.readFileSync(path.join(serviceDir, 'package.json'));

    const zipBuffer = buildZipBuffer([
      {
        name: 'motor-whatsapp-trekan/server.js',
        content: serverJs,
      },
      {
        name: 'motor-whatsapp-trekan/package.json',
        content: packageJson,
      },
      {
        name: 'motor-whatsapp-trekan/Iniciar-WhatsApp-Trekan.command',
        content: buildMacLauncherScript(),
        executable: true,
      },
      {
        name: 'motor-whatsapp-trekan/Iniciar-WhatsApp-Trekan.bat',
        content: buildWindowsLauncherScript(),
      },
      {
        name: 'motor-whatsapp-trekan/LEEME-INSTALACION.txt',
        content: buildReadmeTxt(),
      },
      {
        name: 'motor-whatsapp-trekan/Manual-Motor-WhatsApp-CRM-Trekan.html',
        content: buildPrintableGuideHtml(),
      },
    ]);

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="motor-whatsapp-trekan.zip"',
        'Content-Length': String(zipBuffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[whatsapp-kit] Error generando ZIP:', err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: 'No se pudo generar el kit instalador en este momento.' },
      { status: 500 }
    );
  }
}
