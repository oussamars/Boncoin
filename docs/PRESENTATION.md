# Présentation à la direction : déroulé (20 minutes)

Objectif : montrer en conditions réelles ce que la démo permet, puis obtenir les validations nécessaires pour un pilote.
Tout est réel dans l'application, mais le catalogue, les prix et les stocks sont fictifs : le dire dès le début.

## Avant la réunion

- Ouvrir l'aperçu HTTPS sur l'ordinateur et sur un téléphone. Vider le panier et les favoris du téléphone.
- Imprimer la planche d'étiquettes (`/admin/qr/imprimer`) et coller 2 ou 3 étiquettes, dont celle du réfrigérateur 2 portes 450 L.
- Se connecter à `/admin` dans un deuxième onglet.
- Si l'assistant IA est activé, vérifier qu'il répond (le quota gratuit peut être limité ; il repasse alors en mode démo, en le disant).

## Déroulé

| # | Montrer | Geste | Message |
|---|---|---|---|
| 1 | Accueil | Faire défiler sur le téléphone, toucher une étiquette de la photo | Une boutique maison et déco avant tout, fidèle au magasin de Tassila. Le bandeau « Démonstration » est volontaire. |
| 2 | Recherche | Taper « refrigirateur », puis « mraya », puis « frigo moins de 6000 dh » | Fautes, darija et budget sont compris : le client trouve sans connaître le mot exact. |
| 3 | Filtres | Filtrer par prix ou capacité, puis retirer un filtre | Des filtres simples, qui restent dans l'adresse de la page (partageable). |
| 4 | Comparateur | Ajouter deux réfrigérateurs, ouvrir « Comparer » | Les différences sont mises en évidence et l'écart de prix est calculé, pas estimé. |
| 5 | Scan en rayon | Scanner l'étiquette du réfrigérateur avec l'appareil photo du téléphone | La même fiche s'ouvre en mode magasin : zone indicative et assistant mis en avant. |
| 6 | Assistant | « Est-ce adapté à une famille de 5 ? », puis une question en darija | Les réponses viennent de la fiche et du catalogue. S'il manque une donnée, il le dit au lieu d'inventer. |
| 7 | Alternative | « Comparer avec un modèle moins cher » ou les produits complémentaires | Une vraie alternative du catalogue, disponible, avec l'écart de prix. |
| 8 | Plus tard, en ligne | Ajouter aux favoris, passer en ligne, rouvrir les favoris | Le client repart avec sa sélection et peut décider chez lui. |
| 9 | Commande de démo | Panier, puis commande en retrait | Référence `DEMO-…`, prix et stock revérifiés par le serveur. Aucun paiement, aucun envoi. |
| 10 | Admin | Changer un prix, puis recharger la fiche en ligne et en mode magasin | Un seul catalogue : une modification se voit partout. |
| 11 | Statistiques | Ouvrir `/admin/analytics` et la liste des étiquettes | Le scan de l'étape 5 est compté. Ce sont des chiffres réels et anonymes, pas un tableau de bord fictif. |

## Pourquoi pas de simples étiquettes QR ?

Une étiquette seule donne une fiche. Ici, le client obtient :

- une aide à la décision : taille adaptée, termes expliqués, comparaison ;
- une adéquation au budget ;
- la possibilité d'acheter plus tard, chez lui ;
- une mesure de l'intérêt, produit par produit.

L'équipe gagne des questions déjà dégrossies.

## À valider par la direction

- **Identité** : marque, ton, photos.
- **Catalogue réel** : qui le fournit, sous quel format, avec quelles photos autorisées.
- **Systèmes** : ERP/POS, propriété et accès à la boutique Shopify, source du stock réel.
- **Politiques** : prix et promotions, garantie, installation, paiement, livraison. Aucune n'est affichée tant qu'elle n'est pas validée.
- **Magasin** : plan des zones, et qui répond aux demandes d'aide en rayon.

## Pilote proposé

10 à 20 produits complexes (électroménager, salle de bain), étiquetés pendant 4 à 6 semaines. Mesurer :

- les scans par produit ;
- l'usage du comparateur et de l'assistant ;
- les demandes d'aide ;
- les ajouts au panier et les commandes ;
- les achats liés quand c'est mesurable ;
- l'avis des vendeurs.

Ne pas annoncer de hausse de chiffre d'affaires ni de remplacement du conseil en magasin sans ces mesures.
