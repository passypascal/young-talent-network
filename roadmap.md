# Roadmap — fiabilité, langues et navigation YAT

## Demande en cours
- [x] Diagnostiquer et corriger les chargements de /communities, /events, /marketplace, l’Historique d’activité du fil et le panneau latéral de /assistant.
- [x] Garantir sur ces écrans quatre états explicites : chargement, résultats, vide, erreur avec « Réessayer ».
- [x] Remplacer les compteurs indéterminés de /work et /learning par des données réelles, zéro ou « indisponible », avec des états vides adaptés au rôle.
- [x] Harmoniser les langues sur les pages touchées, l’authentification, les menus, erreurs, notifications et chargements, y compris le chargement Telegram.
- [x] Regrouper les rubriques secondaires dans « Explorer / Services » repliable et distinguer YAT Marketplace de Talent Marketplace.
- [x] Vérifier les parcours principaux, exécuter les tests ciblés et contrôler le build.

## Configuration externe restante
- [ ] Autoriser le domaine public utilisé dans les réglages du bot Telegram : Telegram répond actuellement « Bot domain invalid » sur le preview. Cette configuration n’est pas accessible depuis le code du projet.

## Travaux antérieurs terminés
- [x] Création officielle YAT et au nom des membres : publications, événements, produits.
- [x] Édition des publications et gestion des communautés pour admins et super admins.
- [x] Boutiques des membres gérées par l’administration.
- [x] Avatar assistant, navigation, recherche et modifications de profil avec confirmation.
- [x] Permissions serveur, traçabilité, traductions et tests.
- [x] Vérification connectée des parcours sans publier de contenu réel.

## Hors de cette demande
- Liens profonds événement/formation/offre et détails connectés à compléter.
- Signets du fil à compléter.
- Les anciens parcours non listés n’ont pas été réécrits.

## Vérifications de cette demande
- 18 tests unitaires verts ; dernier build OK.
- Navigateur : deux événements passés et deux produits réels affichés ; aucun spinner restant sur le fil après chargement.
- Pannes simulées Marketplace et YAT Score : erreur visible, « Réessayer » fonctionnel et données restaurées.
- Menu repliable, accès directs et distinction des deux marketplaces vérifiés.
- Espagnol et arabe (RTL) vérifiés ; aucune erreur JavaScript durant les parcours testés.
- Aucun contenu publié, aucune personne contactée et aucune mise en production effectuée.
