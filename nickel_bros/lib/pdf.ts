/**
 * Turn an on-screen element into a downloaded PDF.
 *
 * The sheet is captured from the live DOM rather than re-authored in a PDF
 * layout language, so the file the user gets is exactly the preview they
 * approved. Both libraries are heavy, so they are imported dynamically and
 * only reach the browser when someone actually clicks Download.
 */

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_MM = 10;

/**
 * Resolve once every <img> inside `element` has finished loading (or failed).
 * Without this the capture can run while photos are still streaming in and
 * bake empty boxes into the PDF.
 */
export function waitForImages(element: HTMLElement): Promise<void> {
  const images = Array.from(element.querySelectorAll("img"));
  return Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          // Never block the download on a single stalled request.
          setTimeout(done, 8000);
        })
    )
  ).then(() => undefined);
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  await waitForImages(element);

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  // Note: do NOT pass windowWidth/windowHeight here. Those resize the cloned
  // document's viewport, which re-runs responsive breakpoints and produces a
  // layout that differs from the preview on screen.
  const canvas = await html2canvas(element, {
    // 2x keeps text crisp without producing an unmanageable file.
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
  });

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const contentWidth = A4_WIDTH_MM - MARGIN_MM * 2;
  const contentHeight = A4_HEIGHT_MM - MARGIN_MM * 2;
  // Height the capture occupies once scaled to the content width.
  const imageHeight = (canvas.height * contentWidth) / canvas.width;

  const image = canvas.toDataURL("image/jpeg", 0.92);

  if (imageHeight <= contentHeight) {
    pdf.addImage(image, "JPEG", MARGIN_MM, MARGIN_MM, contentWidth, imageHeight);
  } else {
    // Taller than one page: draw the same image on each page, shifted up, and
    // clip it to the printable area so nothing bleeds into the margins.
    const pageCount = Math.ceil(imageHeight / contentHeight);
    for (let page = 0; page < pageCount; page++) {
      if (page > 0) pdf.addPage();
      pdf.saveGraphicsState();
      // `null` style means "build the path but do not paint it" — without it
      // jsPDF strokes a visible border and closes the path, so the clip never
      // takes effect.
      pdf
        .rect(MARGIN_MM, MARGIN_MM, contentWidth, contentHeight, null)
        .clip();
      pdf.discardPath();
      pdf.addImage(
        image,
        "JPEG",
        MARGIN_MM,
        MARGIN_MM - page * contentHeight,
        contentWidth,
        imageHeight
      );
      pdf.restoreGraphicsState();
    }
  }

  pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
}

/** `Westshore Stacker Reclaimer` -> `westshore-stacker-reclaimer` */
export function toFileSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "portfolio-sheet"
  );
}
