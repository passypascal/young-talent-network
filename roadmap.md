# Roadmap

## Demande en cours — Mots de passe temporaires
- [x] Création de comptes Talent / Organisation / Agent par invitation ou mot de passe temporaire ; confirmation avant action.
- [x] Mot de passe temporaire généré par le service sécurisé, affiché une fois ; changement exigé dans l’application à la prochaine connexion.
- [x] Actions réservées au super administrateur, journal sans mot de passe, rôles inchangés.
- [x] Création, remplacement, refus de l’ancien mot de passe, changement obligatoire, refus serveur et reconnexion vérifiés dans l’aperçu.
- [x] Restriction de lecture et d’écriture en base avant changement du mot de passe ; accès rétabli après remplacement.
- Le compte d’essai « Essai mot de passe temporaire » (temp-password-check-20261223@yat.test) reste créé, sans rôle ni activité métier. Aucun e-mail envoyé.
- Non essayé : livraison réelle du lien de réinitialisation ou d’une invitation, pour ne contacter personne.

## Demande en cours — Administration des profils (super administrateur)
- [x] Onglet « Profils » réservé au super administrateur : recherche, création par invitation, informations, parcours, publications, photos et documents, compte, historique.
- [x] Aperçu avant chaque enregistrement ; historique (auteur, date, champs) ; restauration des modifications et des éléments supprimés ; notification du titulaire.
- [x] Lien temporaire de réinitialisation envoyé au titulaire ; aucun mot de passe visible ni journalisé ; rôles en lecture seule dans cet espace.
- [x] Les administrateurs simples gardent leur édition de base (choix du propriétaire).
- Non vérifié pour ne contacter personne : envoi réel d'une invitation et d'un lien de réinitialisation ; accès avec un compte administrateur simple ou modérateur (contrôlé par les règles de la base, pas essayé avec ces comptes).
- Limites : notifications au titulaire en français seulement ; publications non restaurables ; les fichiers ajoutés sont accessibles par leur lien comme le reste du portfolio.
- Constaté, hors demande : la liste Marketplace du panneau d'administration échoue au chargement (erreur 400).

## Demande en cours — YAT Work (CV, vérification, employeurs)
- [x] Éditeur de CV /work/cv : expériences, formations et diplômes, réalisations et certifications, compétences, langues, portfolio, préférences ; visibilité par élément ; import sans doublon depuis YAT Learning, YAT Work et YAT Events.
- [x] Vérification : En attente / Approuvée / Non approuvée, annuaire vérifié, organisation inconnue vers l'équipe YAT, motif de refus, correction, contestation, historique.
- [x] Espace employeur /work/employer : offres (brouillon ou publiées), profils correspondants expliqués, recherche et filtres, candidatures avec statuts, invitations, candidatures volontaires, messagerie.
- [x] Administration : onglet YAT Work (déclarations, annuaire vérifié des organisations, historique des décisions).
- Non vérifié faute de second compte : confirmation ou refus par une organisation vérifiée, décision d'un administrateur, invitation et candidature entre deux comptes, classement avec des talents réellement visibles (aucun pour l'instant).
- En attente du propriétaire : ajouter les premières organisations à l'annuaire vérifié (aucune aujourd'hui) depuis Administration > YAT Work.
- Limite connue : un compte devient « employeur » en choisissant le type organisation ou agent à l'inscription, sans contrôle préalable.

## YAT Coin, bourse mondiale de talents (démonstration)
- [x] Marché fictif des Talent Coins avec filtres domaine, pays, type d'organisation.
- [x] Page de chaque coin : cours, évolution, offre, volume, risques, projets, rapports.
- [x] Simulations : achat à l'émission, achat, revente, échange entre coins, distribution.
- [x] Portefeuille de démonstration et dépenses de promotion en YAT Coin.
- [x] Frais, méthode de distribution, marchés et validations à obtenir.
- [x] Files de vérification pour l'administration (éléments fictifs).
- [ ] Activation de transactions réelles : bloquée par les validations juridiques, financières, fiscales, de paiement et de protection des investisseurs dans chaque pays, et par le choix de partenaires agréés.

## Demande précédente — profil validé et Talent Dashboard
- [x] Talent Dashboard sur données réelles (candidatures, formations, événements, directs, vidéos, agents) avec onglets Vérification et Réglages.
- [x] Réglages déplacés du profil vers le Talent Dashboard ; le profil affiche les informations validées par l'équipe.
- [x] Badge vérifié affiché sur le profil et le profil public.
- [ ] Enregistrement de la disponibilité depuis le tableau de bord : non essayé sur le compte réel pour ne pas modifier ses données.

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

## YAT Coin — exports, avertissements, page juridique (terminé)
- [x] Export PDF des rapports de revenus et des mouvements du portefeuille de démonstration.
- [x] Avertissements de risque avant chaque simulation d'achat, de revente ou d'échange.
- [x] Page publique /yat-coin/legal (statut, pays non ouverts, validations requises).
- En attente du propriétaire : relecture du texte juridique par un conseil.

## Assistant vocal (terminé)
- [x] Microphone avec accord, transcription, réponses audio et commandes Écouter / Pause / Reprendre / Interrompre / Couper le son.
- [x] Commandes vocales reliées aux pages, à la recherche, aux brouillons et aux statistiques ; confirmation avant toute publication ou modification.
- [x] Permissions vérifiées côté serveur ; historique des actions consultable et effaçable.
- Non vérifié : statistiques et pages d'administration à la voix avec le compte super administrateur ; micro sur un vrai téléphone.

## YAT Media — état actuel
- [x] Types de médias, états de chargement/erreur/vide, filtres et navigation vers musique/Shorts corrigés ; sept médias existants affichés (deux photos, quatre vidéos, un audio historique).
- [x] Bibliothèque paginée, détails partageables, lecteurs, favoris/commentaires, historique personnel, abonnements et playlists privées reliés aux données persistantes.
- [x] Formulaire commun : aperçu puis confirmation, fichiers/miniatures/sous-titres, métadonnées internationales, progression, erreurs, édition propriétaire et stockage protégé.
- [x] Lecteur musical persistant : volume, répétition, aléatoire, file d’attente et navigation ; morceaux existants et audio historique réutilisés.
- [x] Sélection de médias publics dans le CV ; références de médias publics dans événements, cours et produits ; partage préparé dans YAT Social sans publication automatique.
- [x] Administration des médias : masquage/mise en avant avec confirmation, signalements et journal des décisions.
- [x] Tests : dix tests unitaires ; lecteur vidéo réel, audio persistant, Shorts à lecture unique, recherche/vide, mobile, CV, panne réseau et récupération, confirmation administrative, catalogue anonyme et absence d’historique personnel anonyme ; compilation OK.
- Non essayé par décision du propriétaire : toute publication, upload final, commentaire, favori, abonnement, décision de modération ou modification réelle. Les écritures automatiques des essais finaux ont été interceptées.
- Non vérifié : lecture et droits entre deux comptes sur un média privé réel (aucun média privé dans les données actuelles), téléchargement réel autorisé et sous-titres importés.
- Limites restantes : sélection dédiée de médias dans chaque candidature, rattachement aux rediffusions Live, traitement serveur des codecs et création automatique de miniatures optimisées ; les fichiers audio restent dans leur format d’origine. Ces fonctions ne sont pas présentées comme opérationnelles.
- Les vues comptent des spectateurs connectés enregistrés, pas une mesure exhaustive des visiteurs anonymes ; les anciennes données ne permettent pas de reconstituer les vues passées.
- Aucun média ni compte d’essai créé, aucune invitation envoyée, aucune mise en production. Les règles Lovable Cloud s’appliquent aux données partagées avec le site publié.
