"""Daily read-only checks for public sites. No credentials, third-party modules or writes."""
import base64
import hashlib
import json
import re
import time
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree

MAIN = 'https://notion-next-xi-rouge.vercel.app'
MIRROR = 'https://notionnext-blog.yann-blog.workers.dev'
ASSETS = Path(__file__).resolve().parents[1] / 'cloudflare/blog-assets/manifest.json'
FUND = 'https://yann0001.github.io/djeva'
SCHEDULE = ('https://api.github.com/repos/yann0001/djeva/actions/workflows/'
            'fetch.yml/runs?branch=master&event=schedule&status=success&per_page=1')
VERIFY_FILE = 'google8d937b96344b7f42.html'
BEIJING = timezone(timedelta(hours=8))


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class CheckError(ValueError):
    pass


def require(condition, message):
    if not condition:
        raise CheckError(message)


def get(url):
    request = Request(url, headers={'User-Agent': 'yann0001-NotionNext-health/1'})
    for attempt in range(2):
        try:
            with build_opener(DirectOnly).open(request, timeout=15) as response:
                body = response.read(4_000_001)
                require(response.status == 200 and 0 < len(body) <= 4_000_000,
                        '响应状态或大小异常')
                return response.headers, body
        except HTTPError as error:
            if attempt or error.code not in (408, 429, 500, 502, 503, 504):
                raise
        except (OSError, HTTPException):
            if attempt:
                raise
        time.sleep(3)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.noindex = False
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonicals.append(attrs.get('href', '').removesuffix('/'))
        if tag == 'meta' and attrs.get('name') in ('robots', 'googlebot'):
            self.noindex |= 'noindex' in attrs.get('content', '').lower()
        if tag == 'script':
            src = attrs.get('src', '')
            if re.fullmatch(r'/_next/static/[\w./-]+\.js', src) and '..' not in src:
                self.scripts.append(src)


def check_font(prefix):
    headers, font = get(prefix + '/webfonts/fa-solid-900.woff2')
    require(headers.get_content_type() == 'font/woff2' and font.startswith(b'wOF2'),
            '字体内容或类型不正确')
    return headers


def check_blog(host):
    for path in ('/', '/about'):
        headers, body = get(host + path)
        page = Page()
        page.feed(body.decode())
        blocked = page.noindex or 'noindex' in headers.get('X-Robots-Tag', '').lower()
        require(blocked == (host == MIRROR), f'{path} noindex 不符合预期')
        require(page.canonicals == [MAIN + path.rstrip('/')], f'{path} 规范网址有误')
    require(page.scripts, '关于页缺少本地 Next.js 脚本')
    headers, _ = get(host + page.scripts[0])
    require('javascript' in headers.get_content_type(), '脚本类型错误')
    prefix = host + '/vendor/fontawesome'
    headers, css = get(prefix + '/css/all.min.css')
    require(headers.get_content_type() == 'text/css' and b'@font-face' in css
            and b'../webfonts/fa-solid-900.woff2' in css, '同源字体样式内容或类型不正确')
    check_font(prefix)
    root = ElementTree.fromstring(get(host + '/sitemap.xml')[1])
    urls = [node.findtext('{*}loc') or '' for node in root.findall('{*}url')]
    require(root.tag.split('}')[-1] == 'urlset' and urls, '站点地图无有效条目')
    for url in urls:
        parsed = urlsplit(url.strip())
        require((parsed.scheme, parsed.netloc) == ('https', urlsplit(MAIN).netloc),
                '站点地图含非主站网址')
    return f'首页、关于页、脚本及同源图标字体正常，站点地图含 {len(urls)} 个主站网址'


def check_assets():
    manifest = json.loads(ASSETS.read_text(encoding='utf-8'))
    prefix = manifest['cdn'] + manifest['fontPath']
    headers = check_font(prefix)
    require(headers.get('Access-Control-Allow-Origin') == '*', '字体跨域配置异常')
    headers, css = get(prefix + '/css/all.min.css')
    require(headers.get_content_type() == 'text/css', '样式表类型错误')
    digest = base64.b64encode(hashlib.sha384(css).digest()).decode()
    require('sha384-' + digest == manifest['cssIntegrity'], '字体样式完整性校验失败')
    require(headers.get('Access-Control-Allow-Origin') == '*', '样式表跨域配置异常')
    headers, cover = get(manifest['cdn'] + '/images/page-cover/nasa_fingerprints_of_water_on_the_sand.jpg')
    require(headers.get_content_type() == 'image/jpeg' and cover.startswith(b'\xff\xd8'),
            '封面内容或类型不正确')
    return '字体、跨域、样式和封面正常'


def check_fund():
    require(b'djeva.js' in get(FUND + '/')[1], '基金页面缺少日期索引')
    # 按页面实际加载方式读取日期索引及快照，不执行远程脚本。
    script = get(FUND + '/djeva.js')[1].decode()
    index = json.JSONDecoder().raw_decode(script.split('return', 1)[-1].lstrip())[0]['data']
    latest = max(f'{year}-{month}-{day}' for year, months in index.items()
                 for month, days in months.items() for day in days)
    snapshot = datetime.strptime(latest, '%Y-%m-%d').date()
    # 春节及国庆期间估值日可停更，任务本身仍应按周一至周五运行。
    age = (datetime.now(BEIJING).date() - snapshot).days
    require(0 <= age <= 14, f'估值日异常或已超过 14 天，当前为 {snapshot}')
    rows = json.loads(get(f'{FUND}/json/{snapshot}.json')[1])
    require(isinstance(rows, list) and rows, '最新估值为空')
    return f'估值日期 {snapshot}，{len(rows)} 项'


def check_schedule():
    try:
        runs = json.loads(get(SCHEDULE)[1])['workflow_runs']
    except HTTPError as error:
        if error.code not in (403, 429):
            raise
        print(f'::warning::GitHub 公开接口返回 {error.code}，未核实基金任务运行时间')
        return '采集时间未核实'
    require(runs, '无成功的基金定时任务')
    last = datetime.fromisoformat(runs[0]['updated_at'].replace('Z', '+00:00'))
    require(datetime.now(BEIJING) - last <= timedelta(days=7), '基金定时任务超过 7 天未成功')
    return '上次定时成功 ' + last.astimezone(BEIJING).strftime('%Y-%m-%d %H:%M 北京时间')


def check_text(url, expected):
    require(get(url)[1].strip() == expected.encode(), '返回内容不符')
    return '响应正常'


def main():
    checks = {
        '博客主站': lambda: check_blog(MAIN),
        '备用站': lambda: check_blog(MIRROR),
        '备用站 Google 验证': lambda: check_text(
            f'{MIRROR}/{VERIFY_FILE}', 'google-site-verification: ' + VERIFY_FILE),
        '静态站': check_assets,
        'RSSHub': lambda: check_text('https://rssh-ub-xi-neon.vercel.app/healthz', 'ok'),
        '基金估值': check_fund,
        '基金采集': check_schedule,
    }
    failed = False
    for name, check in checks.items():
        try:
            print(f'{name}  {check()}', flush=True)
        except Exception as error:
            failed = True
            # 不将第三方响应、重定向目标或请求参数写入 Actions 注解。
            if isinstance(error, HTTPError):
                note = f'HTTP {error.code}'
            elif isinstance(error, CheckError):
                note = str(error).splitlines()[0]
            else:
                note = type(error).__name__
            print(f'::error::{name}  {note}', flush=True)
    return int(failed)


if __name__ == '__main__':
    raise SystemExit(main())
