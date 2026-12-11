// Canaux d'un post : LinkedIn (profil ou page), Instagram seul, ou LinkedIn + une version Instagram prévue.
export function postChannels(d) {
  if (d?.target === "instagram") return ["instagram"];
  const ch = ["linkedin"];
  if ((d?.networkPosts ?? []).some((n) => n.network === "instagram")) ch.push("instagram");
  return ch;
}
