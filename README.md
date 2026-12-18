# Toy planı

Azərbaycan dilində toy planlayıcısı: qonaq siyahısı, "birlikdə / ayrı" qaydaları, masa planı, büdcə və nəmər, çap/PDF, JSON ixrac/idxal.

## İşə salmaq

Quraşdırma və yığma (build) yoxdur. ES modul olduğu üçün fayldan deyil, serverdən açılmalıdır:

```
python -m http.server 8765
```

Sonra `http://localhost:8765/toy-plan/` (layihə kökündən işə salındıqda).

## Fayllar

- `index.html`, `style.css`, `app.js` — interfeys
- `solver.js` — `solveSeating` və `budget` hesablamaları

## Məlumat

Hər şey yalnız brauzerin `localStorage` yaddaşında saxlanır (`toy-plan-v1`), heç bir serverə göndərilmir. Brauzer yaddaşı silinsə məlumat itir, ona görə JSON ixracından istifadə edin. "Nümunə məlumatla doldur" düyməsindəki adlar və rəqəmlər uydurmadır.
