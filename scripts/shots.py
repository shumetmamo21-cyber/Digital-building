# Not part of the app. Cuts the pictures of the product on the front page from what the browser tests made.
# Usage: python3 scripts/shots.py /folder/with/the/pictures/branch   (it looks for d-shot-chat.png and the others)
import os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
for name, size in (*((n, (468, 912)) for n in ('chat', 'order', 'page', 'questions')), ('posts', (1148, 1260))):
    im = Image.open(os.path.join(sys.argv[1], f'd-shot-{name}.png')).convert('RGB').resize(size, Image.LANCZOS)
    to = os.path.join(ROOT, f'shot-{name}.webp'); im.save(to, 'WEBP', quality=80, method=6); print(to, os.path.getsize(to))
