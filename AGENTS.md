# NetAtlas TR: proje notları ve çalışma kuralları

Bu dosya, projede çalışırken izlenecek komutların, yapının ve kuralların kısa özetidir. Ayrıntılar `README.md` ve `docs/YOL-HARITASI.md` içinde.

## Amaç ve teknoloji

Türkiye'de ev interneti hızlarının etkileşimli haritası: Ookla'nın açık Speedtest verisi (2019'dan bu yana), BTK, TÜİK, WorldPop ve OECD verileriyle.

- **Veri hattı (`pipeline/`):** Python 3.11+, uv, PyArrow, Shapely, Rasterio. Çevrimdışı çalışır; çıktısı Tippecanoe ile dönem başına PMTiles ve JSON dosyalarıdır.
- **Site (`web/`):** Next.js 16 (statik çıktı, `web/out`), React 19, MapLibre, react-map-gl, Recharts. Sunucu ve veritabanı yok; tarayıcı karoları HTTP Range istekleriyle okur.
- **Veri dosyaları git'te değil:** PMTiles ve JSON dosyaları GitHub Releases'ta (`veri-YYYYqQ[-N]`). Sitenin kullandığı sürüm `web/data-release.txt` içinde yazar.

## Kurulum ve komutlar

Gerekenler: oturum açılmış GitHub CLI, Node.js 22, uv. Komutlar reponun kökünden:

```bash
gh release download "$(cat web/data-release.txt)" --dir web/public/data   # site verisi (bir kez, sürüm değişince yeniden)
cd web && npm ci && npm run dev                                           # http://localhost:3000
```

| İş | Komut |
|---|---|
| Python lint | `uv run --locked ruff check` |
| Python testleri | `uv run --locked pytest` (ham veri yoksa ilgili testler atlanır) |
| Web lint | `cd web && npm run lint` |
| Tip denetimi | `cd web && npx tsc --noEmit` |
| Web birim testleri | `cd web && npm test` (`web/public/data` ile uyum testleri dahil) |
| Derleme | `cd web && npm run build` (yerel önizleme için `NEXT_PUBLIC_BASE_PATH= npm run build`) |
| Uçtan uca testler | `cd web && npm run test:e2e` (Playwright; önce bir kez `npx playwright install chromium`, ardından `npm run build`) |

Veri hattının tamamı (ham Ookla verisi ve Tippecanoe 2.79.0 gerekir): `uv run --locked python -m pipeline.<adım>` ile sırayla `boundaries`, `ookla`, `population`, `build`, `tiles`, `preview`. Elle yenilenen tablolar (`oecd`, `tuik`) README'de anlatılıyor.

## Klasör yapısı

```
pipeline/        Python veri hattı; testleri pipeline/tests/
data/processed/  Sitenin arkasındaki CSV tablolar (git'te)
data/raw/        Ham indirmeler (git'te değil)
web/app/         Next.js sayfaları: harita, /il, /fiber, /yontem, /veri
web/components/  React bileşenleri
web/lib/         Karo önbelleği, URL durumu, renkler, biçimlendirme
web/tests/       node --test birim ve Python–TypeScript uyum testleri
web/e2e/         Playwright duman testleri
docs/            Yol haritası (YOL-HARITASI.md) ve README görselleri
.github/         CI: site.yml (test, derleme, dağıtım), data-update.yml (çeyreklik veri)
```

## Dağıtım ve canlı ortam

- Canlı site: https://mertkara256.github.io/netatlas-tr/ (GitHub Pages).
- `site.yml` her PR'da ve `main`'e her push'ta ruff, pytest, web lint, web testleri, GitHub Pages yolu (`/netatlas-tr`) ile derleme ve Playwright'ı çalıştırır. `main`'de ayrıca Pages'e dağıtır.
- `data-update.yml` haftada bir Ookla'da yeni çeyrek arar; varsa veri hattını çalıştırır, Release yayımlar ve `data-update/<etiket>` dalından PR açar. Actions'ın açtığı PR'larda kontroller "Approve and run" ile başlatılır.
- Veri değişikliği, onu gerektiren kodla aynı PR'da gelir: yeni Release önce yayımlanır, `web/data-release.txt` ve `data/processed/` son commit'te güncellenir. Yoksa CI'daki uyum testi eski veriyle başarısız olur.
- Birleştirmeden sonra dağıtım bitince canlı sitede kontrol et (konsol dahil). Pages 10 dakika önbellekler; eski sayfa görürsen adrese `?v=N` ekle.

## Git, commit ve PR biçimi

- Her konu ayrı bir dalda ve ayrı bir PR'da. `main`'e doğrudan push yapılmaz.
- Dal önekleri: `web/`, `pipeline/`, `docs/`, `ci/`, `maintenance/`; adın geri kalanı kısa ve çoğu zaman Türkçe (`web/secim-yarisi`, `pipeline/ilce-hiz-dagilimi`).
- Commit ve PR başlığı İngilizce, büyük harfle başlayan, emir kipinde düz bir cümle; önek yok. Örnek: `Keep newer area selections and tile requests`.
- PR açıklaması İngilizce, üç bölüm: `## Why`, `## What changed`, `## Verification`. Verification'da hangi komutların geçtiğini, tarayıcıda neyin nasıl denendiğini ve neyin denenmediğini yaz.
- Birleştirme merge commit ile, başlık şu biçimde:
  `gh pr merge N --merge --subject "Merge pull request #N: <PR başlığı, ilk harfi küçük>" --body "<PR başlığı>" --delete-branch`
- Üst üste dizili PR'larda alttakini birleştirmeden önce üsttekinin tabanını `main` yap (`gh pr edit <üst> --base main`); yoksa GitHub üstteki PR'ı kapatır.
- Commit mesajlarına ve PR metinlerine `Co-Authored-By`, imza ya da otomatik alt bilgi satırı ekleme. Dal adları yalnızca yapılan işi anlatsın.
- `work/` ve araç klasörleri yerel kalır, commit'lenmez. Dosyaları adıyla ekle, `git add .` kullanma.

## "Bitti" tanımı

Bir iş ancak şunlar sağlanınca biter:

1. `ruff check`, `pytest`, `npm run lint`, `tsc --noEmit`, `npm test` ve `npm run build` yerelde geçti.
2. Arayüzü değiştiren işlerde `npm run test:e2e` geçti ve site tarayıcıda denendi: masaüstü ve 375 px telefon genişliği, açık ve koyu tema, konsolda hata yok.
3. Sayılar değiştiyse gerçek veriyle yeniden hesaplanıp karşılaştırıldı.
4. PR açıldı ve CI yeşil. Yapılmayan ya da denenemeyen her şey PR açıklamasında yazıyor.

## PR birleştirme politikası

CI'daki bütün kontroller yeşilse PR'ı sormadan birleştir (yukarıdaki merge commit biçimiyle). PR'larda `deploy` işinin atlanmış (skipped) görünmesi normaldir; birleştirmek için `build` işinin yeşil olması yeterlidir. `build` kırmızıysa ya da hiç çalışmadıysa birleştirme, repo sahibine bildir. Birleştirme `main`'i canlı siteye dağıtır: dağıtım bitince canlı sitede kontrol et ve sonucu repo sahibine bildir.
