# Architecture SoundTof — état de la branche audit

## Application actuelle

L'application est une page HTML locale qui charge un runtime DSP JavaScript compagnon. Le build génère `dist/SoundTof-DSP.js` à partir de la source canonique `src/dsp.js`. Cette paire fonctionne sans CDN ni service distant ; le répertoire distribué contient le HTML et son runtime.

## Pipeline audio

1. La page charge l'image en mémoire et réduit son contenu à une grille de pixels.
2. Le module DSP mappe les composantes d'image vers les oscillateurs et amplitudes.
3. Le rendu asynchrone produit deux tableaux PCM Float32 à 48 kHz par défaut.
4. La même paire PCM nourrit la visualisation, le transport Web Audio et l'export WAV PCM16.
5. Le module d'analyse applique une fenêtre Hann, un FFT radix-2 et un hop de N/4 pour produire les valeurs STFT. Tous les bins positifs sont conservés dans le modèle analytique et l'export CSV ; le canvas peut en projeter une version réduite pour l'affichage.

## Modes et spatialisation

Les modes Spectral, Vertical, RGB, Contour, Spatial sweep et Pentatonic colour ont des transformations de luminance/énergie distinctes. Les sorties stéréo appliquent le contrôle de largeur à la composante latérale mid/side. Les variantes Orbit et binaurale emploient des indices simplifiés. Le modèle binaural est une approximation ITD/ILD ; il ne réalise pas de convolution HRTF individualisée.

## Hôte Android

Android est un hôte natif léger WebView. AndroidX WebViewAssetLoader fournit le HTML et son JavaScript depuis un origin HTTPS local. Les accès file/content sont désactivés. Le pont JavaScript expose uniquement l'ouverture SAF et la sauvegarde de documents, avec limites de transfert (import 32 MiB, export 64 MiB). La couche Kotlin ne demande pas encore explicitement l'audio focus Android ; ce point requiert une intégration native séparée ou une validation ciblée du comportement WebView. L'application n'intègre pas de backend audio natif Oboe/C++.

## Évolutions natives futures — architecture séparée

Ne pas remplacer le moteur Web actuel au fil de patches UI. Une éventuelle migration native doit être un module séparé :
- `dsp-core` C++ pur : mapping, oscillateurs, enveloppes, panoramique et encodeur, indépendant d'Android ;
- `audio-io-android` : Oboe/AAudio, audio focus, callbacks temps réel, buffers préalloués et zéro allocation dans le callback ;
- `jni-bridge` : API Kotlin/JNI étroite avec ownership des buffers explicite ;
- `dsp-reference` : vecteurs PCM de référence produits par le module JavaScript pour tests de parité ;
- tests de latence, underrun, fréquence, RMS, peak, stabilité et mémoire sur appareils cibles.

Les traitements lourds (FFT/HPSS/ML) doivent travailler hors callback audio, avec files SPSC et résultats publiés sans verrou bloquant dans le thread temps réel. Aucun moteur Oboe, MLP ou HPSS n'est fourni à ce stade.

## Reproductibilité et limites

Les transformations DSP de référence sont centralisées dans `src/dsp.js`. `scripts/build-dsp.mjs` produit le runtime navigateur. Les tests Node importent les mêmes fonctions de production. Les contrôles automatisés et l'émulateur API 35 ne certifient pas l'expérience sonore ni les interactions Android physiques ; les API 26–34 ne sont pas couvertes par une matrice d'émulateurs.
