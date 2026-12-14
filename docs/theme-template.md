# Štruktúra vlastnej témy AIS+

Vytvor priečinok a vlož doň súbory `theme.json` a voliteľne `theme.css`. Potom ich zabaľ do ZIP archívu. Názvy súborov musia zostať presne takéto.

## theme.json

```json
{
  "name": "Moja téma",
  "tagline": "Krátky opis témy",
  "radius": 12,
  "font": "system-ui, -apple-system, Segoe UI, sans-serif",
  "colors": {
    "light": {
      "bg0": "#f4f6fa",
      "bg": "#ffffff",
      "bg2": "#f7f8fb",
      "bg3": "#edf0f5",
      "border": "#d8dee8",
      "text": "#202735",
      "muted": "#586273",
      "link": "#1557a6",
      "accent": "#245da8",
      "info": "#1557a6",
      "warn": "#805000",
      "crit": "#a32632"
    },
    "dark": {
      "bg0": "#151b26",
      "bg": "#1c2431",
      "bg2": "#252f3e",
      "bg3": "#303c4d",
      "border": "#465366",
      "text": "#f0f3f8",
      "muted": "#c0c9d6",
      "link": "#9bc5ff",
      "accent": "#78aaf0",
      "info": "#9bc5ff",
      "warn": "#f2c477",
      "crit": "#ff9da5"
    }
  },
  "tokens": {
    "light": {
      "header-bg": "#f4f6fa",
      "header-fg": "#202735",
      "nav-bg": "#f7f8fb",
      "nav-fg": "#202735",
      "card-bg": "#f7f8fb",
      "card-head-bg": "#edf0f5",
      "card-head-fg": "#202735",
      "button-bg": "#edf0f5",
      "button-fg": "#202735"
    },
    "dark": {
      "header-bg": "#151b26",
      "header-fg": "#f0f3f8",
      "nav-bg": "#252f3e",
      "nav-fg": "#f0f3f8",
      "card-bg": "#252f3e",
      "card-head-bg": "#303c4d",
      "card-head-fg": "#f0f3f8",
      "button-bg": "#303c4d",
      "button-fg": "#f0f3f8"
    }
  }
}
```

Komentáre k JSON: JSON nepovoľuje komentáre. Vysvetlenia preto píš mimo bloku. Všetky farby musia byť v tvare `#rrggbb`. Kľúče `colors.light` a `colors.dark` sú povinné.

## theme.css (voliteľný)

```css
/* Všetky vlastné selektory musia začínať týmto prefixom. */
:root[data-ap]:not(#ap-t) {
  /* Príklad: jemnejšie rohy kariet a tlačidiel. */
  --card-radius: 14px;
  --button-radius: 8px;
}

/* Príklad úpravy okraja karty AIS+. */
:root[data-ap]:not(#ap-t) .ap-panel {
  border-width: 1px !important;
}
```

Do CSS nepridávaj externé fonty, `@import`, externé obrázky ani skrývanie obsahu AIS. Používaj iba povolené tokeny a selektory z dokumentácie AIS+.

## Zabalenie

ZIP musí obsahovať `theme.json` a prípadne `theme.css` priamo v koreňovom priečinku archívu (nie v ďalšom vnorenom priečinku). Výsledný súbor pomenuj napríklad `moja-aisplus-tema.zip`.
