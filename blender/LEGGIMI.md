# Sorgenti del dado (Blender)
Non fanno parte dell'app e non vanno nell'elenco dei file di `sw.js`.
- `icone.js`: estrae i sei simboli (Lucide, già in `vendor/`) come file SVG in `svg/` (serve Playwright).
- `dado.py`: costruisce il cubo arrotondato ocra, scava i simboli e li riempie di blu notte, e scrive le sei immagini. Uso: `pip install bpy numpy` in un ambiente a parte, poi `MODO=facce SAMPLI=128 RES=384 python dado.py`. Le immagini escono in `render/faccia_<nome>.png`; per l'app si riducono a 192×192 e si salvano in `icons/dado-<nome>.webp` (qualità 90).
- Colori: ocra `#BC9640` come base (nel render diventa ~`#C9A24B`), blu notte `#2F4B6E`. Facce: davanti lampadina, dietro microfono, destra penna, sinistra fotocamera, sopra video, sotto onde audio.
