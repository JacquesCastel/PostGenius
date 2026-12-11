// Aperçu d'un post tel qu'un réseau l'affiche avant « voir plus ». Les seuils sont des repères approximatifs : les réseaux les ajustent selon l'écran.
export const PREVIEW_LIMITS = {
  linkedin: { chars: 210, lines: 3 },
  linkedinDesktop: { chars: 280, lines: 3 }, // le fil de l'ordinateur est plus large : la coupure vient un peu plus loin
  instagram: { chars: 125, lines: 2 },
};

// Renvoie { visible, hidden, cut } : la partie affichée avant la coupure et ce qui reste derrière « voir plus ».
export function cutPreview(text, kind, device = "mobile") {
  const lim = PREVIEW_LIMITS[kind === "linkedin" && device === "desktop" ? "linkedinDesktop" : kind] ?? PREVIEW_LIMITS.linkedin;
  const t = String(text ?? "").replace(/\r\n/g, "\n").trimStart();
  const lines = t.split("\n");
  let visible = lines.slice(0, lim.lines).join("\n");
  let cut = lines.length > lim.lines;
  if (visible.length > lim.chars) {
    // coupe au dernier espace avant la limite pour ne pas casser un mot
    const at = visible.lastIndexOf(" ", lim.chars);
    visible = visible.slice(0, at > lim.chars * 0.6 ? at : lim.chars);
    cut = true;
  }
  return { visible: visible.trimEnd(), hidden: t.slice(visible.length).trimStart(), cut };
}
