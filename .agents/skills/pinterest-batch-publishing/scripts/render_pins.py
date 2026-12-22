#!/usr/bin/env python3
"""Batch-render 1000x1500 (2:3) vertical Pinterest Pin graphics via Headless Chrome.

Usage:
  python3 render_pins.py pins.json ./out

Example pins.json:
[
  {
    "template": "before_after",
    "output": "pin-01-before-after.png",
    "eyebrow": "PET WITH ME · AI PET PORTRAITS",
    "h1": "No photo together?",
    "sub": "Turn 2 separate photos into 1 portrait",
    "person_image": "ai-tools-site/public/tools/pet-portrait/guide-person.webp",
    "pet_image": "ai-tools-site/public/tools/pet-portrait/guide-pet.webp",
    "result_image": "ai-tools-site/public/tools/pet-portrait/guide-result.webp",
    "person_label": "Your photo",
    "pet_label": "Your pet's photo",
    "cta": "Try up to 3 free previews · pet-with-me.com",
    "disclaimer": "AI-generated example · Results vary"
  },
  {
    "template": "showcase",
    "output": "pin-03-memorial.png",
    "eyebrow": "PET MEMORIAL KEEPSAKE",
    "h1": "A gentle portrait with<br/>the pet you miss",
    "sub": "Made from two separate photos",
    "hero_image": "ai-tools-site/public/tools/pet-portrait/scenes/coast.webp",
    "badge": "1 photo of you + 1 favorite photo of them",
    "pills": ["Works with older photos", "3 free previews", "Printable HD"],
    "cta": "Create a memorial portrait · pet-with-me.com",
    "disclaimer": "AI-generated style example · Results vary"
  }
]
"""

import base64
import json
import mimetypes
import pathlib
import shutil
import subprocess
import sys


CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "google-chrome",
    "chromium",
]

THEMES = {
    "forest": {
        "bg": "#F5F4EE",
        "gradient": "radial-gradient(circle at 85% 8%, #E6EFEA 0%, #F5F4EE 52%, #EFECE3 100%)",
        "title": "#172B2C",
        "accent": "#215E57",
        "eyebrow_bg": "#E2EEE9",
        "border": "#D1DDD7",
        "pill_bg": "#E4EEEA",
        "pill_text": "#1E4C47",
        "cta_bg": "#1B4E48",
        "muted": "#5E7372",
    },
    "warm": {
        "bg": "#F8F4EC",
        "gradient": "radial-gradient(circle at 18% 8%, #F2E4CE 0%, #F8F4EC 52%, #EEF2EC 100%)",
        "title": "#1C241E",
        "accent": "#9A5222",
        "eyebrow_bg": "#F3E2D0",
        "border": "#E3D4BE",
        "pill_bg": "#E6EFEA",
        "pill_text": "#1F4F49",
        "cta_bg": "#215E57",
        "muted": "#6B675E",
    },
    "memorial": {
        "bg": "#F4F2EE",
        "gradient": "radial-gradient(circle at 80% 10%, #EAE4DA 0%, #F4F2EE 52%, #E9ECEA 100%)",
        "title": "#1C292B",
        "accent": "#6E5840",
        "eyebrow_bg": "#EAE2D7",
        "border": "#D9D2C7",
        "pill_bg": "#E7ECEB",
        "pill_text": "#2F4749",
        "cta_bg": "#215E57",
        "muted": "#667170",
    },
}


def find_chrome() -> str:
    for candidate in CHROME_CANDIDATES:
        if pathlib.Path(candidate).exists():
            return candidate
        resolved = shutil.which(candidate)
        if resolved:
            return resolved
    raise SystemExit("Chrome/Chromium binary not found. Install Chrome or set PATH.")


def to_data_uri(path_str: str) -> str:
    p = pathlib.Path(path_str).expanduser().resolve()
    if not p.is_file():
        raise FileNotFoundError(f"Image not found: {p}")
    mime, _ = mimetypes.guess_type(str(p))
    mime = mime or "image/webp"
    return f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"


def render_before_after(item: dict, theme: dict) -> str:
    person_uri = to_data_uri(item["person_image"])
    pet_uri = to_data_uri(item["pet_image"])
    result_uri = to_data_uri(item["result_image"])
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: 1000px; height: 1500px; overflow: hidden; background: {theme['bg']}; font-family: 'Avenir Next', 'Helvetica Neue', sans-serif; color: {theme['title']}; }}
  .canvas {{ width: 1000px; height: 1500px; padding: 54px 56px 46px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; background: {theme['gradient']}; }}
  .eyebrow {{ font-size: 20px; font-weight: 700; letter-spacing: 0.22em; color: {theme['accent']}; background: {theme['eyebrow_bg']}; padding: 10px 26px; border-radius: 999px; }}
  .header {{ text-align: center; margin-top: 8px; }}
  h1 {{ font-family: Georgia, serif; font-weight: 400; font-size: 62px; line-height: 1.08; letter-spacing: -0.02em; color: {theme['title']}; }}
  h1 em {{ font-style: italic; color: {theme['accent']}; display: block; font-size: 44px; margin-top: 8px; }}
  .inputs {{ display: flex; align-items: center; justify-content: center; gap: 24px; width: 100%; }}
  .mini-card {{ background: #FFF; padding: 12px 12px 14px; border-radius: 20px; box-shadow: 0 12px 28px rgba(23,43,44,0.09); border: 1px solid {theme['border']}; width: 280px; text-align: center; }}
  .mini-card img {{ width: 254px; height: 220px; object-fit: cover; object-position: center 22%; border-radius: 13px; display: block; }}
  .mini-card span {{ display: block; margin-top: 10px; font-size: 22px; font-weight: 600; color: #2D4647; }}
  .plus {{ width: 56px; height: 56px; border-radius: 50%; background: {theme['accent']}; color: #FFF; font-size: 38px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }}
  .arrow-pill {{ background: {theme['accent']}; color: #FFF; font-size: 20px; font-weight: 700; letter-spacing: 0.14em; padding: 10px 28px; border-radius: 999px; }}
  .hero-frame {{ background: #FFF; padding: 16px; border-radius: 30px; border: 2px solid {theme['accent']}; box-shadow: 0 22px 48px rgba(23,43,44,0.15); width: 680px; }}
  .hero-frame img {{ width: 100%; height: 630px; object-fit: cover; object-position: {item.get('obj_pos', 'center 20%')}; border-radius: 20px; display: block; }}
  .footer {{ text-align: center; width: 100%; }}
  .cta {{ display: inline-block; background: {theme['cta_bg']}; color: #FFF; font-size: 26px; font-weight: 600; padding: 18px 44px; border-radius: 999px; }}
  .disclaimer {{ margin-top: 14px; font-size: 18px; color: {theme['muted']}; }}
</style></head>
<body><div class="canvas">
  <div class="eyebrow">{item['eyebrow']}</div>
  <div class="header"><h1>{item['h1']}<em>{item['sub']}</em></h1></div>
  <div class="inputs">
    <div class="mini-card"><img src="{person_uri}" /><span>{item.get('person_label', 'Your photo')}</span></div>
    <div class="plus">+</div>
    <div class="mini-card"><img src="{pet_uri}" /><span>{item.get('pet_label', "Your pet's photo")}</span></div>
  </div>
  <div class="arrow-pill">↓ &nbsp; {item.get('arrow_label', 'AI PORTRAIT')} &nbsp; ↓</div>
  <div class="hero-frame"><img src="{result_uri}" /></div>
  <div class="footer">
    <div class="cta">{item['cta']}</div>
    <div class="disclaimer">{item.get('disclaimer', 'AI-generated example · Results vary')}</div>
  </div>
</div></body></html>
"""


def render_showcase(item: dict, theme: dict) -> str:
    hero_uri = to_data_uri(item["hero_image"])
    pills_html = "".join(f"<span>✓ {p}</span>" for p in item.get("pills", []))
    badge = item.get("badge", "")
    badge_html = f'<div class="badge">{badge}</div>' if badge else ""
    return f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ width: 1000px; height: 1500px; overflow: hidden; background: {theme['bg']}; font-family: 'Avenir Next', 'Helvetica Neue', sans-serif; color: {theme['title']}; }}
  .canvas {{ width: 1000px; height: 1500px; padding: 52px 56px 44px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; background: {theme['gradient']}; }}
  .eyebrow {{ font-size: 19px; font-weight: 700; letter-spacing: 0.2em; color: {theme['accent']}; background: {theme['eyebrow_bg']}; padding: 10px 26px; border-radius: 999px; }}
  .header {{ text-align: center; max-width: 880px; }}
  h1 {{ font-family: Georgia, serif; font-weight: 400; font-size: 56px; line-height: 1.1; letter-spacing: -0.02em; color: {theme['title']}; }}
  h1 em {{ font-style: italic; color: {theme['accent']}; display: block; font-size: 42px; margin-top: 10px; line-height: 1.15; }}
  .hero-frame {{ background: #FFF; padding: 16px; border-radius: 30px; border: 1.5px solid {theme['border']}; box-shadow: 0 24px 52px rgba(25,32,32,0.16); width: 720px; position: relative; }}
  .hero-frame img {{ width: 100%; height: 830px; object-fit: cover; object-position: {item.get('obj_pos', 'center 22%')}; border-radius: 20px; display: block; }}
  .badge {{ position: absolute; bottom: 36px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.94); color: {theme['title']}; padding: 10px 24px; border-radius: 999px; font-size: 20px; font-weight: 600; box-shadow: 0 8px 20px rgba(0,0,0,0.14); white-space: nowrap; }}
  .pills {{ display: flex; gap: 14px; justify-content: center; font-size: 20px; font-weight: 600; color: {theme['pill_text']}; }}
  .pills span {{ background: {theme['pill_bg']}; padding: 10px 20px; border-radius: 999px; white-space: nowrap; }}
  .footer {{ text-align: center; width: 100%; }}
  .cta {{ display: inline-block; background: {theme['cta_bg']}; color: #FFF; font-size: 25px; font-weight: 600; padding: 18px 44px; border-radius: 999px; }}
  .disclaimer {{ margin-top: 13px; font-size: 18px; color: {theme['muted']}; }}
</style></head>
<body><div class="canvas">
  <div class="eyebrow">{item['eyebrow']}</div>
  <div class="header"><h1>{item['h1']}<em>{item['sub']}</em></h1></div>
  <div class="hero-frame"><img src="{hero_uri}" />{badge_html}</div>
  <div class="pills">{pills_html}</div>
  <div class="footer">
    <div class="cta">{item['cta']}</div>
    <div class="disclaimer">{item.get('disclaimer', 'AI-generated style example · Results vary')}</div>
  </div>
</div></body></html>
"""


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python3 render_pins.py <pins.json> <output_dir>")
    manifest_path = pathlib.Path(sys.argv[1])
    out_dir = pathlib.Path(sys.argv[2]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    chrome = find_chrome()
    items = json.loads(manifest_path.read_text(encoding="utf-8"))
    for item in items:
        theme = THEMES.get(item.get("theme", "forest"), THEMES["forest"])
        template = item.get("template", "showcase")
        html = render_before_after(item, theme) if template == "before_after" else render_showcase(item, theme)
        out_name = item["output"]
        html_path = out_dir / f".{pathlib.Path(out_name).stem}.html"
        png_path = out_dir / out_name
        html_path.write_text(html, encoding="utf-8")
        subprocess.run(
            [
                chrome,
                "--headless=new",
                "--disable-gpu",
                "--hide-scrollbars",
                "--window-size=1000,1500",
                "--force-device-scale-factor=1",
                f"--screenshot={png_path}",
                f"file://{html_path}",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        html_path.unlink(missing_ok=True)
        print(f"Rendered {png_path} ({png_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
