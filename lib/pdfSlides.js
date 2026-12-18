// Pages d'un PDF → images de carrousel, dans le navigateur. Rien du PDF n'est envoyé à un service tiers : PDF.js (Mozilla) est servi par
// notre propre serveur (public/vendor/pdfjs) et chaque page est dessinée sur un canvas, puis enregistrée comme n'importe quelle slide.
// Fichier à n'utiliser que côté navigateur.
export const PDF_VENDOR_DIR = "/vendor/pdfjs";
export const PDF_MAX_BYTES = 25 * 1024 * 1024; // taille du fichier PDF accepté
export const PDF_SLIDE_WIDTH = 1080; // largeur en pixels des pages dessinées (comme les slides d'un carrousel)

export const estPdf = (f) => Boolean(f) && (f.type === "application/pdf" || /\.pdf$/i.test(f.name || ""));

// Message lisible pour une erreur de lecture de PDF
export function messagePdf(err) {
  const nom = String(err?.name ?? "");
  if (nom === "PasswordException") return "Ce PDF est protégé par un mot de passe : exportez-en une copie sans mot de passe.";
  if (nom === "InvalidPDFException" || nom === "FormatError") return "Ce fichier n'est pas un PDF lisible.";
  return "Lecture du PDF impossible.";
}

let chargement = null;
async function pdfjs() {
  // L'import dynamique est laissé tel quel (ni Webpack ni Turbopack ne l'empaquettent) : le fichier est celui de public/vendor.
  chargement ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${PDF_VENDOR_DIR}/pdf.min.js`).then((m) => {
    m.GlobalWorkerOptions.workerSrc = `${PDF_VENDOR_DIR}/pdf.worker.min.js`;
    return m;
  }).catch((e) => { chargement = null; throw e; });
  return chargement;
}

// Ouvre un PDF et renvoie { total, page(i) → Blob PNG, fermer() }. Les pages se dessinent une à une (mémoire maîtrisée).
export async function ouvrirPdf(file, { largeur = PDF_SLIDE_WIDTH } = {}) {
  if (file.size > PDF_MAX_BYTES) throw new Error(`PDF trop lourd (${Math.round(PDF_MAX_BYTES / 1048576)} Mo au plus).`);
  let doc;
  try {
    const lib = await pdfjs();
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (e) {
    throw new Error(messagePdf(e));
  }
  return {
    total: doc.numPages,
    async page(i) {
      try {
        const p = await doc.getPage(i);
        const base = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({ scale: largeur / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await p.render({ canvasContext: ctx, viewport }).promise;
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("page vide");
        return blob;
      } catch (e) {
        throw new Error(`Page ${i} illisible.`);
      }
    },
    fermer() { try { doc.destroy(); } catch {} },
  };
}
