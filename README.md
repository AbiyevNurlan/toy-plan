# Toy planı

Canlı: https://abiyevnurlan.github.io/toy-plan/

**Kimə lazımdır:** toy və ya nişan təşkil edən ailələrə. Kimin kiminlə oturacağını və büdcəni əl ilə hesablamağa ehtiyac qalmır.

Azərbaycan dilində toy planlayıcısı: qonaq siyahısı, "birlikdə / ayrı" qaydaları, masa planı, büdcə və nəmər, çap/PDF, JSON ixrac/idxal.

## İşə salmaq

Quraşdırma və yığma (build) yoxdur. ES modul olduğu üçün fayldan deyil, serverdən açılmalıdır:

```
python -m http.server 8765
```

Sonra `http://localhost:8765/`.

## Fayllar

- `index.html`, `style.css`, `app.js` — interfeys
- `solver.js` — `solveSeating` və `budget` hesablamaları
- `worker.js` — masa hesablamasını ayrıca axında aparır

## Məlumat

Hər şey yalnız brauzerin `localStorage` yaddaşında saxlanır (`toy-plan-v1`), heç bir serverə göndərilmir. Brauzer yaddaşı silinsə məlumat itir, ona görə JSON ixracından istifadə edin. "Nümunə məlumatla doldur" düyməsindəki adlar və rəqəmlər uydurmadır.

Yazdığınız məlumat heç yerə göndərilmir. Şriftlər (Google Fonts) və fotolar (Unsplash) isə internetdən yüklənir.

## Mənbələr

Şriftlər: EB Garamond və Manrope (SIL Open Font License).

Fotolar (Unsplash License, https://unsplash.com/license):

- Narlar (üz qabığı): https://unsplash.com/photos/pomegranates-and-a-bottle-of-wine-on-a-table-4CrPpv9TFr8 (@vladyslavaa)
- Gül süfrəsi (masa planı): https://unsplash.com/photos/a-row-of-wine-glasses-sitting-on-top-of-a-wooden-table-efjNhdPEHj4 (@josem_leon)
- Şamlı süfrə (büdcə): https://unsplash.com/photos/a-decorated-table-with-flowers-and-candles-bMGG7FKSISg (@xuanvan229)
