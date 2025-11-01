export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export async function GET(req, { params }) {
  const { id } = await params;
  let browser = null;

  try {
    const urlObj = new URL(req.url);
    
    // Always use HTTP for localhost when generating PDFs
    const base = 'http://localhost:3000';
    const targetUrl = `${base}/formato/print/${id}`;
    console.log('Generating PDF for URL:', targetUrl);

    browser = await puppeteer.launch({
      headless: "new",
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--ignore-certificate-errors',
        '--allow-insecure-localhost'
      ],
      ignoreHTTPSErrors: true
    });

    const page = await browser.newPage();

    // Sube un pelín el viewport si lo necesitas
    await page.setViewport({ width: 1280, height: 1800, deviceScaleFactor: 1 });

    // Copy any cookies from the request to the puppeteer page
    const cookies = req.headers.get('cookie');
    if (cookies) {
      try {
        const parsedCookies = cookies.split(';').map(cookie => {
          const [name, ...rest] = cookie.trim().split('=');
          return {
            name: name,
            value: rest.join('='),
            domain: 'localhost',
            path: '/',
            secure: false // Allow cookies on HTTP
          };
        });
        await page.setCookie(...parsedCookies);
        console.log('Cookies set successfully');
      } catch (cookieError) {
        console.error('Error setting cookies:', cookieError);
      }
    }

    console.log('Navigating to page with URL:', targetUrl);
    await page.goto(targetUrl, { 
      waitUntil: 'networkidle0', 
      timeout: 90_000 
    });

    // Espera a que las fuentes y las imágenes terminen
    await page.evaluateHandle('document.fonts.ready');

    const pdfBuffer = await page.pdf({
      format: 'Letter',
      landscape: true,
      printBackground: true,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      // preferCSSPageSize: true, // si defines @page en CSS
    });

    await browser.close();

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="formato-${id}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('PDF error:', error);
    
    // Ensure browser is closed in case of error
    try {
      if (browser) await browser.close();
    } catch (closeError) {
      console.error('Error closing browser:', closeError);
    }

    return NextResponse.json(
      {
        error: 'Error al generar el PDF',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
