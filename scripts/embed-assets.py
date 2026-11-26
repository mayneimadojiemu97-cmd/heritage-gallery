"""Embed public/art and public/rooms images into the single-file preview build."""
import base64, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'dist-preview' / 'index.html'
assets = {}
for folder in ('art', 'rooms'):
    for f in sorted((root / 'public' / folder).glob('*.webp')):
        if folder == 'rooms' and f.stem.endswith('-sm'):
            continue
        assets[f'{folder}/{f.name}'] = 'data:image/webp;base64,' + base64.b64encode(f.read_bytes()).decode()
html = out.read_text()
html = re.sub(r'<link rel="preload" as="image"[^>]*>', '', html)
script = '<script>window.__ASSETS=' + json.dumps(assets) + '</script>'
html = html.replace('<head>', '<head>' + script, 1)
out.write_text(html)
print(f'{out} {out.stat().st_size/1e6:.1f} MB, {len(assets)} images embedded')
