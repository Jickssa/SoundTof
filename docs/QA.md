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
6. La STFT ne conservait qu'un sous-ensemble des bins ; le résultat et le CSV contiennent désormais tous les bins positifs calculés pour la taille FFT choisie.
7. Le mapping et le rendu valident les paramètres, les dimensions des buffers et la fréquence d'échantillonnage ; les oscillateurs sont bornés par Nyquist.
8. Le pont Android valide le nom/MIME du fichier, la taille et l'alignement Base64 des fragments ; l'activité restaure l'état WebView et nettoie les buffers à la destruction.
9. Les tests DSP utilisent les fonctions de production plutôt que des copies de formules.

## Tests automatisés

La suite Node doit vérifier :
- bornes, monotonie et valeurs finies pour les échelles linéaire, logarithmique, Mel et Bark ;
- validation de paramètres et dimensions ;
- rendu PCM stéréo, durée exacte, finitude et amplitude bornée ;
- différences entre les modes Spectral, Vertical et Spatial sweep ;
- effet réel de la largeur stéréo ;
- en-tête WAV RIFF/WAVE PCM16 et contenu d'échantillons ;
- FFT radix-2 sur une sinusoïde connue ;
- STFT avec tous les bins positifs et buffers plus courts qu'une fenêtre.

La CI doit aussi compiler l'APK Android debug. Le succès de la compilation ne prouve pas l'exécution sur téléphone.

## Tests non exécutés / non prouvés

Aucun appareil physique ni émulateur Android n'a été disponible dans l'environnement de travail. Ne sont donc pas déclarés passants :
- instrumentation Android, SAF réel avec différents fournisseurs de documents ;
- interruptions audio, appels entrants, pertes/reprises de focus audio ;
- haut-parleurs/casque, comportement Bluetooth et latence ;
- rotation, restauration après mort de processus, arrière-plan et reprise ;
- mesures réelles de mémoire, chauffe et durée de rendu sur A55 ou autres appareils ;
- validation multi-navigateur Chrome/Firefox/Safari et contrôle perceptif/écoute indépendante.

Aucune simulation de test matériel n'est assimilée à un test réel.

## Limites scientifiques et produit

Le rendu est un moteur Web Audio/PCM JavaScript dans une WebView. Le mode binaural est une approximation ITD/ILD et ne constitue pas une HRTF individualisée. Le dépôt ne contient pas de moteur natif Oboe/C++, MLP préentraîné, entraînement d'ancres neuronal ni HPSS complet. Ces éléments ne sont pas annoncés comme présents.

## Release

Seul le build debug peut être produit sans secrets. La release signée exige un keystore et mots de passe dans GitHub Actions Secrets. Aucun secret ni fichier keystore ne doit être commis. Sans secrets valides, le job release doit être ignoré ou échouer explicitement ; il ne doit jamais substituer un APK debug à une release.
