"""Assembler un exemplaire autonome et privé en dehors du dépôt."""
import json,re,sys
from pathlib import Path
src=Path(__file__).resolve().parent
if len(sys.argv)!=3:
    raise SystemExit("python3 build.py /chemin/prive/atlas.aex /chemin/prive/Explorer.html")
target=Path(sys.argv[2]).resolve()
if target.is_relative_to(src) or target.exists():
    raise SystemExit("Choisissez un nouveau fichier hors du dépôt.")
pack=json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
assert pack['v']==1 and len(pack['D'])==1166
def get(path):
    return (src/path).read_text(encoding="utf-8")
page=re.sub('<link [^>]+>','',get('index.html'))
page=page.replace('</head>','<style>'+get('style.css')+'</style></head>')
page=re.sub(r'<script src="([a-z]+\.js)"></script>',lambda m:'<script>'+get(m[1])+'</script>',page)
payload=json.dumps(pack,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
page=page.replace('type="application/json"></script>','type="application/json">'+payload+'</script>')
target.write_text(page,encoding='utf-8')
