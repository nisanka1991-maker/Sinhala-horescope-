/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { toJpeg, toPng } from 'html-to-image';
import html2canvas from 'html2canvas';

export interface ProgressCallback {
  (current: number, total: number, message: string): void;
}

/**
 * Capture a DOM element as a high-quality JPEG or PNG data URL.
 * Attempts html-to-image first; gracefully falls back to html2canvas if needed.
 */
async function captureElementToImageData(element: HTMLElement): Promise<string> {
  // Ensure the element is visible during capture
  const originalOpacity = element.style.opacity;
  const originalVisibility = element.style.visibility;
  const originalWidth = element.style.width;
  const originalMinWidth = element.style.minWidth;
  const originalMaxWidth = element.style.maxWidth;
  const originalHeight = element.style.height;
  const originalMinHeight = element.style.minHeight;
  const originalMaxHeight = element.style.maxHeight;
  const originalBoxSizing = element.style.boxSizing;
  const originalOverflow = element.style.overflow;

  if (element.style.opacity === '0') {
    element.style.opacity = '1';
  }
  if (element.style.visibility === 'hidden') {
    element.style.visibility = 'visible';
  }

  // Exact standard A4 dimensions in CSS pixels (at 96 DPI: 210mm x 297mm -> 794px x 1123px)
  const a4PxWidth = 794;
  const a4PxHeight = 1123;

  element.style.width = `${a4PxWidth}px`;
  element.style.minWidth = `${a4PxWidth}px`;
  element.style.maxWidth = `${a4PxWidth}px`;
  element.style.height = `${a4PxHeight}px`;
  element.style.minHeight = `${a4PxHeight}px`;
  element.style.maxHeight = `${a4PxHeight}px`;
  element.style.boxSizing = 'border-box';
  element.style.overflow = 'hidden';

  // Wait for fonts to be ready
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue if font API check fails
    }
  }

  const captureOptions = {
    quality: 0.95,
    pixelRatio: 2.0, // High definition render: 1588x2246 px
    width: a4PxWidth,
    height: a4PxHeight,
    canvasWidth: a4PxWidth * 2,
    canvasHeight: a4PxHeight * 2,
    backgroundColor: '#fffefb',
    cacheBust: false,
    skipFonts: true, // Prevents SecurityError from reading cross-origin cssRules in external stylesheets
    fontEmbedCSS: '',
  };

  try {
    // Primary approach: html-to-image with skipFonts: true
    try {
      return await toJpeg(element, captureOptions);
    } catch (primaryErr) {
      console.warn('html-to-image toJpeg failed, attempting toPng:', primaryErr);
      try {
        return await toPng(element, { ...captureOptions, quality: 0.92 });
      } catch (secondaryErr) {
        console.warn('html-to-image failed, falling back to html2canvas:', secondaryErr);
        const canvas = await html2canvas(element, {
          scale: 2.0,
          width: a4PxWidth,
          height: a4PxHeight,
          backgroundColor: '#fffefb',
          useCORS: true,
          logging: false,
          allowTaint: true,
        });
        return canvas.toDataURL('image/jpeg', 0.92);
      }
    }
  } finally {
    // Restore original element styles
    element.style.opacity = originalOpacity;
    element.style.visibility = originalVisibility;
    element.style.width = originalWidth;
    element.style.minWidth = originalMinWidth;
    element.style.maxWidth = originalMaxWidth;
    element.style.height = originalHeight;
    element.style.minHeight = originalMinHeight;
    element.style.maxHeight = originalMaxHeight;
    element.style.boxSizing = originalBoxSizing;
    element.style.overflow = originalOverflow;
  }
}

/**
 * Generate and download a complete multi-page PDF from a list of element IDs or HTML elements.
 */
export async function generateMultiPagePdf(
  elements: (HTMLElement | string)[],
  filename: string = 'Sinhala_Horoscope_Report_20_Pages.pdf',
  onProgress?: ProgressCallback,
  checkCancelled?: () => boolean
): Promise<boolean> {
  const resolvedElements: HTMLElement[] = [];

  for (const item of elements) {
    if (typeof item === 'string') {
      const el = document.getElementById(item);
      if (el) resolvedElements.push(el);
    } else if (item instanceof HTMLElement) {
      resolvedElements.push(item);
    }
  }

  if (resolvedElements.length === 0) {
    throw new Error('මුද්‍රණය සඳහා පිටු සොයාගත නොහැකි විය.');
  }

  const total = resolvedElements.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const a4Width = 210;
  const a4Height = 297;
  const a4Ratio = a4Width / a4Height;

  // Short settle delay for DOM layout
  await new Promise((resolve) => setTimeout(resolve, 80));

  for (let i = 0; i < total; i++) {
    if (checkCancelled && checkCancelled()) {
      return false;
    }

    const currentNum = i + 1;
    if (onProgress) {
      onProgress(
        currentNum,
        total,
        `පිටුව ${currentNum} / ${total} PDF ගොනුවට සකසමින් පවතී...`
      );
    }

    // Give browser a frame to update UI/progress bar
    await new Promise((resolve) => setTimeout(resolve, 30));

    const el = resolvedElements[i];
    const imgData = await captureElementToImageData(el);

    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const imgFormat = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    const imgProps = pdf.getImageProperties(imgData);
    const imgRatio = imgProps.width / imgProps.height;

    let printW = a4Width;
    let printH = a4Height;
    let posX = 0;
    let posY = 0;

    // Proportional fit: never stretch or distort
    if (Math.abs(imgRatio - a4Ratio) > 0.002) {
      if (imgRatio > a4Ratio) {
        // Image is wider than A4 ratio -> fit to width, scale height
        printW = a4Width;
        printH = a4Width / imgRatio;
        posY = (a4Height - printH) / 2;
      } else {
        // Image is taller than A4 ratio -> fit to height, scale width
        printH = a4Height;
        printW = a4Height * imgRatio;
        posX = (a4Width - printW) / 2;
      }
    }

    pdf.addImage(imgData, imgFormat, posX, posY, printW, printH, undefined, 'FAST');
  }

  if (onProgress) {
    onProgress(total, total, 'PDF ගොනුව බාගත කිරීම සඳහා සකසයි...');
  }

  await new Promise((resolve) => setTimeout(resolve, 50));
  pdf.save(filename);
  return true;
}

/**
 * Generate and download a single page as a standalone PDF.
 */
export async function generateSinglePagePdf(
  element: HTMLElement | string,
  filename: string = 'Sinhala_Horoscope_Page.pdf'
): Promise<void> {
  const el = typeof element === 'string' ? document.getElementById(element) : element;
  if (!el) {
    throw new Error('පිටුව සොයාගත නොහැකි විය.');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const a4Width = 210;
  const a4Height = 297;
  const a4Ratio = a4Width / a4Height;

  const imgData = await captureElementToImageData(el);
  const imgFormat = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
  const imgProps = pdf.getImageProperties(imgData);
  const imgRatio = imgProps.width / imgProps.height;

  let printW = a4Width;
  let printH = a4Height;
  let posX = 0;
  let posY = 0;

  if (Math.abs(imgRatio - a4Ratio) > 0.002) {
    if (imgRatio > a4Ratio) {
      printW = a4Width;
      printH = a4Width / imgRatio;
      posY = (a4Height - printH) / 2;
    } else {
      printH = a4Height;
      printW = a4Height * imgRatio;
      posX = (a4Width - printW) / 2;
    }
  }

  pdf.addImage(imgData, imgFormat, posX, posY, printW, printH, undefined, 'FAST');
  pdf.save(filename);
}

/**
 * Create a standalone, self-contained offline HTML report file with styling.
 * The downloaded file can be opened directly in any browser and printed or saved as PDF.
 */
export function downloadOfflineHtmlReport(
  personName: string,
  pagesHtml: string,
  filename: string = 'Sinhala_Horoscope_Report_20_Pages.html'
): void {
  const fullHtml = `<!DOCTYPE html>
<html lang="si">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${personName} - පිටු 20 ක පරිපූර්ණ ජන්ම පත්‍ර පලාපල වාර්තාව</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Sinhala:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      font-family: 'Noto Sans Sinhala', system-ui, sans-serif;
      background-color: #26201b;
      margin: 0;
      padding: 20px;
    }
    @media print {
      @page {
        size: A4 portrait;
        margin: 0;
      }
      body {
        background: white !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      .print-page {
        break-after: page !important;
        page-break-after: always !important;
        width: 210mm !important;
        height: 297mm !important;
        min-height: 297mm !important;
        max-height: 297mm !important;
        margin: 0 auto !important;
        border: none !important;
        box-shadow: none !important;
        overflow: hidden !important;
      }
    }
    .print-page {
      width: 210mm;
      height: 297mm;
      min-height: 297mm;
      max-height: 297mm;
      background: #fffefb;
      margin: 20px auto;
      padding: 34px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      position: relative;
      border: 2px solid #854d0e;
      border-radius: 12px;
      box-sizing: border-box;
      overflow: hidden;
    }
  </style>
</head>
<body>
  <div class="no-print max-w-[210mm] mx-auto mb-6 bg-amber-950 text-white p-4 rounded-xl flex items-center justify-between border border-amber-800 shadow-lg">
    <div>
      <h1 class="text-base font-bold text-amber-200">📜 ${personName} - පිටු 20 ක පරිපූර්ණ ජන්ම පත්‍ර වාර්තාව</h1>
      <p class="text-xs text-amber-300/80">මෙම ගොනුව නොබැඳිව (Offline) පරිශීලනය කළ හැක. පහත බොත්තම මඟින් මුද්‍රණය කරගන්න.</p>
    </div>
    <button onclick="window.print()" style="cursor: pointer; background: #d97706; color: white; font-weight: bold; padding: 10px 18px; border-radius: 8px; border: none;">
      🖨️ PDF ලෙස සුරකින්න / මුද්‍රණය කරන්න
    </button>
  </div>
  <div class="report-content">
    ${pagesHtml}
  </div>
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
