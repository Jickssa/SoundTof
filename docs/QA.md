# Rapport d'audit QA — branche de correction

## Périmètre inspecté

- `dist/SoundTof-Standalone.html` : application, interface, transport, projet et exports.
- `src/dsp.js` et bundle généré : mapping fréquentiel, rendu PCM, encodeur WAV, FFT et STFT.
- `android/` : WebViewAssetLoader, pont JavaScript, SAF, export document et cycle de vie.
- `scripts/`, `tests/`, workflow GitHub Actions et documentation.

## Défauts corrigés dans cette branche

1. Le runtime DSP était chargé après le script qui l'utilisait ; il est désormais référencé avant l'initialisation UI.
2. Le chemin du runtime n'était pas inclus dans le dossier des assets Android ; la préparation Android copie aussi `SoundTof-DSP.js`.
3. Le rendu `Vertical spectrum` et `Spatial sweep` n'avait pas de branches distinctes ; le moteur applique maintenant des pondérations propres à ces modes.
4. La largeur stéréo était stockée mais non appliquée ; elle agit maintenant sur la composante latérale mid/side.
5. Le gain de lecture n'était pas conservé ; le curseur pilote maintenant le GainNode actif.
6. La STFT conserve désormais N/2+1 bins, de DC jusqu'au bin de Nyquist inclus. Son entrée mono d'analyse est la moyenne des deux canaux PCM, afin de ne pas perdre un signal présent seulement à droite.
7. Le mapping et le rendu valident les paramètres, les dimensions des buffers et la fréquence d'échantillonnage ; les oscillateurs sont bornés par Nyquist.
8. Le pont Android valide le nom/MIME du fichier, la taille et l'alignement Base64 des fragments ; l'activité restaure l'état WebView et nettoie les buffers à la destruction.
9. Les tests DSP utilisent les fonctions de production plutôt que des copies de formules.
10. Le runtime navigateur est versionné dans `src/dsp-browser.js` et `dist/SoundTof-DSP.js`, et régénéré depuis `src/dsp.js` par `scripts/build-dsp.mjs`.

## Tests automatisés

La suite Node doit vérifier :
- bornes, monotonie et valeurs finies pour les échelles linéaire, logarithmique, Mel et Bark ;
- validation de paramètres et dimensions ;
- rendu PCM stéréo, durée exacte, finitude et amplitude bornée ;
- différences entre les modes Spectral, Vertical et Spatial sweep ;
- effet réel de la largeur stéréo ;
- en-tête WAV RIFF/WAVE PCM16 et contenu d'échantillons ;
- FFT radix-2 sur une sinusoïde connue ;
- STFT avec DC et Nyquist inclus, buffers plus courts qu'une fenêtre, et sinus présent uniquement dans le canal droit.

La CI compile l'APK Android debug et provisionne un émulateur API 35 pour vérifier le chargement du HTML/runtime et la surface du pont JavaScript. Cela ne constitue pas un test sur téléphone physique.

## Tests non exécutés / non prouvés

Aucun appareil physique Android n'a été disponible. Les tests instrumentés CI sont limités au WebView local et au pont public ; ne sont pas déclarés passants sans résultat explicite du run courant :
- flux SAF de bout en bout avec fournisseurs locaux, cloud et documents virtuels ;
- gestion explicite de l'audio focus Android (aucun AudioFocusRequest natif n'est actuellement implémenté), interruptions par appels entrants et pertes/reprises de focus ;
- haut-parleurs/casque, comportement Bluetooth et latence ;
- rotation, restauration de l'état JavaScript/PCM après mort de processus, arrière-plan et reprise ; la sauvegarde/restauration WebView ne préserve pas à elle seule les buffers JS ;
- mesures réelles de mémoire, chauffe et durée de rendu sur A55 ou autres appareils ;
- matrice Android complète API 26 à 35 : l'émulateur CI cible API 35, sans test de toutes les versions intermédiaires ;
- validation multi-navigateur Chrome/Firefox/Safari et contrôle perceptif/écoute indépendante.

Aucune simulation de test matériel n'est assimilée à un test réel.

## Limites scientifiques et produit

L'import Android est plafonné à 32 MiB et l'export à 64 MiB ; les transferts Base64 augmentent temporairement l'empreinte mémoire. À mesurer sur appareils physiques. Le rendu est un moteur Web Audio/PCM JavaScript dans une WebView. Le mode binaural est une approximation ITD/ILD et ne constitue pas une HRTF individualisée. Le dépôt ne contient pas de moteur natif Oboe/C++, MLP préentraîné, entraînement d'ancres neuronal ni HPSS complet. Ces éléments ne sont pas annoncés comme présents.

## Release

Seul le build debug peut être produit sans secrets. La release signée exige un keystore et mots de passe dans GitHub Actions Secrets. Aucun secret ni fichier keystore ne doit être commis. Sans secrets valides, le job release doit être ignoré ou échouer explicitement ; il ne doit jamais substituer un APK debug à une release.
