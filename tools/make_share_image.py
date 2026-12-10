"""Builds assets/share.jpg (1200x630, og:image) and assets/apple-touch-icon.png (180x180) from the edition's cover art.
Only pixels of the printed cover are used: no added text, no new claims. Run after build_edition.py: python tools/make_share_image.py
Each new edition: check the crop boxes below against the new cover (they are in 1600 px cover coordinates)."""
import io, json, os, urllib.request
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TITLE = (440, 105, 1170, 700)      # logo + headline
FIGURE = (230, 750, 1420, 2000)    # model + year
DATES = (1015, 2042, 1515, 2098)   # the printed validity line
LOGO = (727, 126, 875, 274)        # the round mark


def cover():
    cached = os.path.join(ROOT, 'tools', '.cache', 'p1.jpg')
    if os.path.exists(cached):
        im = Image.open(cached)
    else:
        url = json.load(open(os.path.join(ROOT, 'data', 'current.json'), encoding='utf-8'))['pages'][0]
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (magazine build)'})
        im = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read()))
    im = im.convert('RGB')
    return im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)


def paste(canvas, art, box, x, y, h, feather):
    """Scales art[box] to height h and blends its edges into the canvas."""
    piece = art.crop(box)
    w = round(piece.width * h / piece.height)
    piece = piece.resize((w, h), Image.LANCZOS)
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rectangle((feather, feather, w - feather, h - feather), fill=255)
    canvas.paste(piece, (x, y), mask.filter(ImageFilter.GaussianBlur(feather / 2)))
    return w


def main():
    art = cover()
    canvas = Image.new('RGB', (1200, 630), art.getpixel((60, 900)))   # the cover's own background colour
    paste(canvas, art, FIGURE, 20, 28, 580, 28)
    ImageDraw.Draw(canvas).rectangle((0, 596, 225, 630), fill=canvas.getpixel((0, 0)))   # tops of the cover's social icons under the figure
    paste(canvas, art, TITLE, 572, 36, 490, 24)
    paste(canvas, art, DATES, 704, 540, 42, 6)
    canvas.save(os.path.join(ROOT, 'assets', 'share.jpg'), quality=88, optimize=True, progressive=True)
    art.crop(LOGO).resize((180, 180), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'apple-touch-icon.png'), optimize=True)
    for f in ('share.jpg', 'apple-touch-icon.png'):
        p = os.path.join(ROOT, 'assets', f)
        print(f, Image.open(p).size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
