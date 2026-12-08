# UNSLOP — dizayn istiqaməti və qaydalar

Bu sənəd layihənin vizual istiqamətini və onu pozmamaq üçün qaydaları saxlayır.
Yeni səhifə, komponent və ya ekran əlavə etməzdən əvvəl bu faylı oxuyun.

## İstiqamət

**Klubun naviqasiya masası.** Dərin naviy fon, ağ mürəkkəb, loqodan gələn parlaq
mavi vurğu və saç teli qalınlığında xətlər. Sayt və panel bir texniki cizgi vərəqi
kimi davranır: sxemlər, indeks cədvəlləri, mono qeydlər.

Bu, "tech startup" görünüşü deyil — peşə kollecinin rəsmi texnoloji platformasıdır.
Rəqəmlər cədvəldə, adlar siyahıda, izahlar mono şriftlə kənar qeyd kimi yazılır.
Brendin öz bannerləri və ikonları bu dilin mənbəyidir.

## Tokenlər

Hər iki tema eyni palitranı paylaşır: public `assets/css/style.css`, panel
`app/app.css` — dəyərlər yalnız `:root` blokunda dəyişdirilməlidir.

```css
--bg:      #000b26;  /* əsas fon */
--surface: #04122e;  /* qaldırılmış səth */
--side:    #01081a;  /* footer / sidebar */
--text:    #f7f8fc;  /* əsas mətn */
--text-2:  #b7c2d8;  /* ikinci dərəcəli mətn */
--text-3:  #7e8da9;  /* mono qeydlər */
--accent:  #0071fe;  /* brend mavisi */
--blue:    #4bc8fe;  /* orbit mavisi, yalnız çertyojlarda */
```

- **Şriftlər:** IBM Plex Sans (mətn), IBM Plex Mono (rəqəm, kod, kənar qeydlər).
- **Forma:** 3–5px radius. Kart yoxdur — səthlər hairline və fon tonu ilə ayrılır.
- **Kölgə:** yalnız modal/drawer üçün yumşaq qara kölgə. Glow, neon və şüşə effekti yoxdur.
- **Brend materialları:** `assets/img/brand/` — banner və tərəfdaş loqoları.

## İmza elementləri

1. **İş vərəqi (worksheet)** — hero-nun sağında: grid fon, mavi çertyoj xətləri,
   `öyrən → sına → qur` düymələri və altında 4 xanalı **title block**.
2. **Vərəq nömrəsi** — hər səhifənin başlığında `vərəq 02` kimi mono qeyd.
3. **İndeks cədvəli** — fəaliyyət istiqamətləri nömrə + ad + format sütunları ilə
   cizgili siyahı kimi.
4. **Brend lövhəsi** — Haqqımızda səhifəsində rəsmi banner, çərçivə və mono caption.

## Doqquz keçid (yeni iş üçün)

1. **Məkan** — 96px bölmə ritmi, 1120px maksimum en, 28px kənar.
2. **Rəng** — yalnız yuxarıdakı tokenlər; yeni hex əlavə etmə.
3. **İkon** — 1.5–1.9px xətti SVG; emoji və doldurulmuş ikon yoxdur.
4. **Mətn** — cümlə registri; BÖYÜK HƏRF və geniş hərf aralığı ilə "label" yoxdur.
5. **Tipoqrafiya** — başlıq 500–600 çəki, mənfi tracking; mono yalnız texniki məlumat.
6. **Layout** — asimmetrik grid (1.02 / 0.98, 280px + qalan); kart şəbəkəsi yoxdur.
7. **Detallar** — hairline ayırıcılar, tabular rəqəmlər, mavi alt xətt.
8. **Vizual** — sxemlər SVG ilə çəkilir; brend şəkilləri çərçivəli lövhə kimi verilir.
9. **Hərəkət** — 140–480ms, yalnız opacity/transform; hover-də sürüşmə və fırlanma yoxdur.

## Checklist (hər dəyişiklikdən sonra)

- [ ] Yeni rəng yalnız tokenlərdən götürülüb?
- [ ] BÖYÜK HƏRF + `letter-spacing` kombinasiyası yoxdur?
- [ ] Qradiyent mətn, glow, backdrop-blur, 99px pill yoxdur?
- [ ] Hover yalnız rəng/fon dəyişir, element yerindən sürüşmür?
- [ ] Rəqəmlər `font-variant-numeric: tabular-nums` ilədir?
- [ ] Mobil (390px) və geniş (1440px) görünüş yoxlanılıb?
- [ ] `prefers-reduced-motion` işləyir?
- [ ] Konsolda xəta yoxdur?

## Anti-nümunələr

Açıq boz "dashboard" fonu, bənövşəyi qradiyent, neon glow, şüşə effekti,
"✨ Yeni" nişanları, emoji ilə bölmə adları, mərkəzləşdirilmiş hər şey,
eyni ölçülü kart şəbəkəsi, `text-transform: uppercase` + `letter-spacing` etiketlər.
