# BigJob - Prototype Front

Prototype front-end pour le projet BigJob (La Plateforme) — simulation en front seulement.

Structure créée :

- `index.html` : page principale
- `styles/style.css` : styles personnalisés
- `js/app.js` : logique JS (auth, demandes, backoffice)
- `data/requests.json` : seed JSON exemple
- `assets/` : dossier pour images/polices (vide)

Hypothèses et notes :

- Domaine autorisé pour l'inscription : `@laplateforme.io` (hypothèse, à adapter).
- L'application stocke les utilisateurs et demandes dans `localStorage`. Un compte admin et modérateur sont seedés au premier chargement.
- Partie back-end non fournie : actions qui modifient des données sont simulées en localStorage. Pour persistance serveur, il faudra remplacer les appels de lecture/écriture.

Comment utiliser :

1. Ouvrir `bigjob/index.html` dans un navigateur (double-clic ou via serveur local).
2. Se connecter avec : `admin@laplateforme.io` / mot de passe `admin` (admin) ou `mod@laplateforme.io` / `mod` (moderator).
3. En tant qu'utilisateur, faire une demande pour une date future. Les demandes sont visibles par les modérateurs dans Backoffice.

Prochaines étapes recommandées :

- Remplacer storage local par API REST (POST/GET) et authentification sécurisée.
- Améliorer le calendrier (FullCalendar) et l'expérience mobile.
- Ajouter validations côté serveur et gestion d\u2019emails de confirmation.
