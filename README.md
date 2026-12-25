# Aussirath Explorer · première édition

Atlas local en français pour meneur de jeu. Version de travail. Le dépôt contient le lecteur, les tests et le constructeur. Le corpus MJ se charge séparément. Ne déposez jamais de campagne, de fichier de table ou de version autonome dans le dépôt ou dans un dossier servi publiquement.

## Lancement

- Ordinateur, sans installation. Ouvrir le fichier HTML autonome privé dans un navigateur moderne, avec JavaScript activé. Si la persistance des fichiers locaux est limitée, exporter la table avant de fermer.
- Version du dépôt. Dans le dossier du lecteur, lancer `python3 -m http.server 8080 --bind 127.0.0.1`, ouvrir [le lecteur local](http://127.0.0.1:8080/) et choisir le fichier .aex, conservé ailleurs. Le serveur ne reçoit pas le fichier.
- iPad. Servir uniquement les fichiers du lecteur sur un hébergement HTTPS de confiance. Dans Safari, ajouter la page à l’écran d’accueil. **Ouvrir ensuite l’icône et importer le .aex depuis Fichiers dans cette fenêtre.** Vérifier une réouverture en mode avion avant une séance. Un aperçu dans Fichiers peut ne pas exécuter JavaScript. Aucun hébergement n'est activé par ce projet.
- Sans réseau. Le service worker met en cache le lecteur. Le paquet complet est conservé dans IndexedDB sur cette origine. Les tables utilisent localStorage. L’effacement des données du site, le mode privé ou une éviction peuvent les faire disparaître. Garder une copie séparée du paquet et des exports de tables.

## À la table

Le bouton étoilé ouvre la carte générale. Choisir une région dans la liste. Carte montre le document d’origine. Terrain est le plan sans texte. Relief, Marche et Survol utilisent WebGL. Glisser, pincer, tourner ou utiliser les touches fléchées et Maj + glisser. En marche, glisser oriente la vue. La mini-carte permet de se repositionner. H rétablit le cadrage régional.

Atlas recherche les noms, codes, anciens noms et PNJ. Les noms empilés ouvrent une liste. Une fiche distingue les notes du lieu et le suivi partagé de son intrigue. Récits rassemble la trame, les communautés et le guide. Table permet de dupliquer un état, de l’exporter et d’importer une copie. Les 30 dernières éditions sont annulables pendant la session courante. L’historique est vidé au changement de table.

Trajet permet de sélectionner deux fiches par + Étape ou de toucher un point libre. Un appui long propose la fermeture d'un secteur. Retenir ce trajet mémorise une variante par région. Ouvrir mon tracé enregistre les segments droits comme passage prioritaire, y compris au-dessus de l’eau. Les fermetures restent prioritaires. Libre et Vol contournent les restrictions terrestres. Caler sur 2 points demande la distance horizontale en kilomètres. Les essais préchargés sont accessibles au bas du panneau dans la première région.

Joueurs affiche un plan de découverte limité aux environs des points révélés. Le PNG est le seul fichier à transmettre. Ne partagez jamais le HTML, le paquet, un export JSON ou l’accès au lecteur déverrouillé. Un bouton de retour au MJ n’est pas un verrou de sécurité.

## Architecture et contrôle

JavaScript natif, aucune dépendance distante. core.js gère les mesures, le calcul A* et les contrôles de références. render.js gère la géométrie, les shaders et les tampons réutilisés. view.js projette les repères et traite les gestes. state.js sépare les tables du corpus. panel.js et app.js gèrent les fiches et les actions. Une région active, rendu à la demande, trois résolutions et densités. La vue en plan fonctionne sans WebGL.

- `node test.cjs` lance les tests synthétiques avec Node 22 ou plus récent.
- `node test.cjs /chemin/prive/atlas.aex` contrôle les références, les maillages et les exemples du paquet complet.
- `python3 build.py /chemin/prive/atlas.aex /chemin/prive/Explorer.html` construit un exemplaire autonome hors du dépôt avec Python 3.10+.
- Pour mettre à jour le lecteur, exporter les tables, conserver la précédente révision, changer VERSION dans sw.js et remplacer les fichiers publics ensemble. Fermer puis rouvrir les fenêtres. En cas de problème, restaurer la révision précédente avec une nouvelle version du cache. Les imports de table v1 ajoutent une copie. Aucun convertisseur des formats futurs n’est fourni.

Le paquet JSON v1 réunit les régions R, lieux D indexés par uid, intrigues A, trames W, guide G, groupes groups, sessions initiales et la carte générale world. Pour chaque entrée m, w et h sont les dimensions locales, n et m les dimensions de grille, z un tableau d’octets en base64, tex et map des JPEG en base64. Les cartes et la préparation géographique restent privées. Le constructeur assemble les données préparées, il ne reconstruit pas un relief depuis une image arbitraire.

## Limites de cette édition

Les régions sont des scènes distinctes. Les passages reliés ouvrent une autre scène. Pas de continuité physique ni de durée interrégionale automatique. Relief, eau et volumes sont interprétés. Les modèles architecturaux sont symboliques. Les intérieurs et réseaux souterrains ne sont pas modélisés. Les étiquettes sont des indications de carte et peuvent traverser le relief.

Distances estimées sur grille locale de 6 pixels. Échelle initiale réglable de 50 m par pixel, hauteur de 6 m par unité, amplification visuelle indépendante. Les rivières peintes ne sont pas toutes navigables. L’algorithme ne connaît ni les dangers narratifs ni tous les ponts et chemins. La visée teste uniquement le relief. Le vol est une mesure rectiligne qui ne garantit pas le franchissement des crêtes. Les temps sont des hypothèses de jeu. Les bivouacs suivent un budget quotidien, sans simulation du coucher du soleil.

Les chargements sont groupés. Pas de téléchargement par région, d’édition des intérieurs, de synchronisation distante ni de migration automatique des données. Les performances iPad, le cycle hors ligne de longue durée, la reprise après veille et les gestes tactiles restent à valider sur matériel.

## 1.1 · Affichage HD

Le mode Retina monte à deux pixels par point avec un plafond de 3,6 mégapixels. Haute définition monte à trois pixels par point avec un plafond de 5,6 mégapixels. Le profil Économie limite le rendu à un pixel par point. La résolution réelle figure sous Options. La densité physique de l’écran borne chaque profil.

Le paquet HD reste en version de données 1. La grille de 832 colonnes se découpe en bandes de 60 lignes. Le champ facultatif fine complète chaque altitude par une fraction de 1/256. Les paquets classiques restent lisibles. Un ancien lecteur ne doit pas servir à ouvrir une grille HD. Vérifiez la présence du profil Retina avant import. Conservez un export de table avant de changer de paquet. Le relief peut modifier les trajets recalculés.
