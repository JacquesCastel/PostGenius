// Date de demande de validation : posée à chaque fois qu'un post passe « à valider ». Fonction pure, utilisée à tous les endroits qui écrivent ce statut.
export const REVIEW_STATUS = "à valider";
export const requestedFields = (status, now = new Date()) => (status === REVIEW_STATUS ? { reviewRequestedAt: now } : {});
