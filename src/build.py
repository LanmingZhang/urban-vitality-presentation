"""从仓库共用 assets 生成28页交互汇报和配套讲稿。"""
from pathlib import Path
import argparse
import base64
import gzip
import json
import re
import shutil
import subprocess

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
DATA = ROOT / 'assets/deck-data.json.gz'
IMAGES = ROOT / 'assets/photos'
OUT = ROOT / 'dist/index.html'


def encode(raw):
    return base64.b64encode(raw).decode('ascii')


def build(online=False):
    shell = (SRC / 'shell.html').read_text('utf8')
    app = (SRC / 'app.js').read_text('utf8')
    # 提取可单独编辑的口述、标题和第五章正文，图件与原仓库共用。
    outline = json.loads((SRC/'pages.json').read_text('utf-8-sig'))
    flat = [r for ch in outline for r in ch['rows']]
    if [r['n'] for r in flat] != list(range(1, 29)) or [r['slot'] for r in flat] != [12, 1, *range(3, 12), *range(13, 27), 30, 31, 32]:
        raise ValueError("页序与研究图件不匹配，请核对 pages.json 的 n 与 slot")
    if sum(r['sec'] for r in flat) != 330 or flat[-1]['end'] != '05:30':
        raise ValueError("请核对讲稿分段时间，总时长应为 5 分 30 秒。")
    for n,count in [(23,6),(24,10),(25,8)]:
        if len(flat[n-1].get('findings',{})) != count:
            raise ValueError(f"第{n}页缺少视图结论，请检查 findings。")
    def plug(tag,value):
        nonlocal app
        if app.count(tag) != 1:
            raise ValueError("找不到唯一模板标记 "+tag)
        app=app.replace(tag,value)
    plug('__EDITABLE_PAGES__',json.dumps(outline,ensure_ascii=False,indent=1))
    chapter = (SRC/'chapter5.html').read_text('utf-8-sig')
    for ix,name in [(27,'BRIDGE'),(28,'PRODUCT')]:
        html=chapter.split(f'<!-- PAGE {ix} -->')[1].split('<!-- END PAGE -->')[0].strip()
        if not html or '`' in html or '${' in html or '<script' in html.lower():
            raise ValueError("检查 chapter5.html 中的正文和分隔标记")
        plug('__EDITABLE_'+name+'__',html)
    spoken = '# 何以聚人，何以留人？\n\n上海商业综合体双尺度空间活力研究\n\n研究汇报共5分30秒，已计入图表切换与短暂停顿。产品演示与收尾共4分30秒。\n\n'+'\n\n'.join(
       '## '+c['k']+'　'+c['title']+'\n\n'+'\n\n'.join(
           '### P%02d　%s　%s–%s\n\n%s'%(r['n'],r['title'],r['start'],r['end'],r['spoken']+('\n\n> 操作提示　'+r['cue'] if r.get('cue') else '')) for r in c['rows']) for c in outline)
    for tag in ('__APP__', '__IMAGES__', '__DATA__'):
        if shell.count(tag) != 1:
            raise ValueError('模板占位符必须唯一：' + tag)
    files = sorted(IMAGES.glob('*.jpg'))
    slots = sorted(re.findall(r'data-photo="([^"]+)"', shell))
    if len(files) != 20 or slots != [f.name for f in files]:
        raise ValueError('照片与图位未一一对应')
    images = {}
    for f in files:
        jpg = f.read_bytes()
        if not jpg.startswith(b'\xff\xd8\xff') or b'\xff\xd9' not in jpg:
            raise ValueError(f.name)
        images[f.name] = 'data:image/jpeg;base64,' + encode(jpg)
    if re.findall(r'class="slide pre-slide" id="(pre\d+)"', shell) != [f'pre{i:02}' for i in range(1,11)]:
        raise ValueError('前置页顺序错误')
    template = shell.replace('__APP__', app)
    if (re.search(r'https?://|@import\b|url\(\s*[^#]|\bfetch\s*\(|\bXMLHttpRequest\b|//cdn\.', template, re.I)
            or re.search(r'\b(?:src|href|poster)\s*=\s*["\'](?!#|data:)', shell, re.I)):
        raise ValueError('存在外部资源引用')
    node = shutil.which('node') or shutil.which('node.exe')
    if not node:
        raise RuntimeError('PATH 中找不到 Node.js')
    subprocess.run([node, '--check', str(SRC / 'app.js')], check=True)
    full_js = template.rsplit('<script>', 1)[1].split('</script>', 1)[0]
    subprocess.run([node, '--check', '-'], input=full_js.encode('utf8'), check=True)
    compressed = DATA.read_bytes()
    raw = gzip.decompress(compressed)
    figures = json.loads(raw)['figures']
    if not figures or not all(src.startswith('data:image/') for src in figures.values()):
        raise ValueError('研究原图必须全部内联')
    if online:
        text = online_html(template, json.loads(raw), files)
    else:
        text = template.replace('__DATA__', encode(compressed)).replace('__IMAGES__', json.dumps(images,ensure_ascii=False))
    if any(tag in text for tag in ('__DATA__', '__IMAGES__', '__APP__')):
        raise ValueError('未替换的占位符')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix('.html.tmp')
    tmp.write_bytes(text.encode('utf8'))
    tmp.replace(OUT)
    (ROOT/'5分30秒逐页讲稿.md').write_text(spoken,encoding='utf-8-sig',newline='\n')
    print(f'node --check x2 OK | JPG {len(images)}/20 | figures {len(figures)} | data {len(raw)} -> gzip {len(compressed)} | external 0')
    print(OUT, OUT.stat().st_size, 'bytes')


def online_html(template, data, photos):
    """Serve heavyweight resources separately; keep offline build unchanged."""
    dest = OUT.parent / 'web-assets'
    if dest.exists():
        shutil.rmtree(dest)
    (dest / 'figures').mkdir(parents=True)
    (dest / 'photos').mkdir()
    for f in photos:
        shutil.copy2(f, dest / 'photos' / f.name)
    urls = {}
    for key, url in data['figures'].items():
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', key):
            raise ValueError(key)
        mime, payload = url.split(',', 1)
        ext = {'data:image/png;base64':'png', 'data:image/jpeg;base64':'jpg',
               'data:image/webp;base64':'webp', 'data:image/svg+xml;base64':'svg'}[mime]
        name = key + '.' + ext
        (dest / 'figures' / name).write_bytes(base64.b64decode(payload))
        urls[key] = 'web-assets/figures/' + name
    data['figures'] = urls
    tiles = data.pop('buildingTiles')
    def gz(name, obj):
        (dest / name).write_bytes(gzip.compress(json.dumps(obj, ensure_ascii=False,
            separators=(',', ':')).encode('utf8'), compresslevel=6, mtime=0))
    gz('buildings.json.gz', tiles)
    gz('core.json.gz', data)
    print('Online core:', (dest / 'core.json.gz').stat().st_size, 'bytes')
    start = "const encoded=document.getElementById('deckData')"
    a = template.index(start)
    b = template.index("document.getElementById('deckData').remove();", a)
    b += len("document.getElementById('deckData').remove();")
    loader = """async function fetchGzip(path){
  const r=await fetch(path); if(!r.ok) throw Error('HTTP '+r.status+' '+path);
  const bytes=new Uint8Array(await r.arrayBuffer());
  const stream=new Blob([bytes]).stream();
  return JSON.parse(await new Response(bytes[0]===31&&bytes[1]===139?stream.pipeThrough(new DecompressionStream('gzip')):stream).text());
}
const D=await fetchGzip('web-assets/core.json.gz');
let buildingLoad=null;
function ensureBuildings(){
  if(D.buildingTiles) return;
  if(!buildingLoad) {
    buildingLoad=fetchGzip('web-assets/buildings.json.gz').then(data=>{
      D.buildingTiles=data;
      if(state.metrics.C==='C5') renderMap('C',false);
    }).catch(e=>{
      console.error(e); buildingLoad=null;
      const el=document.getElementById('buildingStatus');
      if(el) el.textContent='建筑轮廓加载失败，重新点击 C5 重试。';
    });
  }
}
"""
    template=template[:a]+loader+template[b:]
    template=template.replace("img-src data:;", "img-src data: 'self'; connect-src 'self';")
    template=template.replace('<script id="deckData" type="application/octet-stream">__DATA__</script>','')
    template=template.replace('__IMAGES__',json.dumps({f.name:'web-assets/photos/'+f.name for f in photos},ensure_ascii=False))
    template=template.replace("img.src = images[img.dataset.photo];", "img.loading='lazy'; img.src = images[img.dataset.photo];")
    template=template.replace("currentZoomSrc=src;", "currentZoomSrc=new URL(src,location.href).href;")
    template=template.replace("const f=state.metrics[g],items=getMapItems(g,f),c=$('map'+g);", """const f=state.metrics[g],items=getMapItems(g,f),c=$('map'+g);
  if(g==='C'){
    let status=document.getElementById('buildingStatus');
    if(f==='C5'&&!D.buildingTiles){
      if(!status){status=document.createElement('div');status.id='buildingStatus';status.style.cssText='position:absolute;top:12px;left:12px;background:#fff;padding:8px;z-index:8;color:#1d524c;font-size:14px;pointer-events:none';c.parentElement.appendChild(status);}
      status.textContent='正在加载建筑轮廓…';ensureBuildings();
    }else if(status) status.remove();
  }""")
    template=template.replace('<div id="viewport">','''<div id="hostLoading" style="position:fixed;inset:0;z-index:99999;background:#15201e;color:#fbfaf6;display:grid;place-items:center;text-align:center"><div><h1 style="font-size:32px;margin-bottom:20px">何以聚人，何以留人？</h1><p id="hostMessage" role="status" style="font-size:18px">正在加载交互汇报，请稍候…</p><button id="hostRetry" hidden onclick="location.reload()" style="margin:20px;padding:10px 20px">重新加载</button></div></div><div id="viewport">''')
    template=template.replace("route();\n\n})().catch", "route();\ndocument.getElementById('hostLoading').remove();\n})().catch")
    template=template.replace("console.error(e);\n  document.getElementById('slides')", """console.error(e);
  document.getElementById('hostMessage').textContent='加载失败，请检查网络后重试。';
  document.getElementById('hostRetry').hidden=false;
  document.getElementById('slides')""")
    assert "document.getElementById('hostLoading').remove();" in template
    assert 'const D=await fetchGzip' in template
    return template


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--online', action='store_true')
    build(parser.parse_args().online)
