import argparse
import os
import random
import time
from urllib.parse import urlsplit
from xml.etree import ElementTree

import requests


# 每日推送限额
QUOTA = 100
TIMEOUT = 30


def read_sitemap(site):
    # 只重试读取操作，避免重复提交。域名迁移必须显式更新 SITE_URL。
    for attempt in range(3):
        try:
            response = requests.get(f'{site}/sitemap.xml', timeout=TIMEOUT,
                                    allow_redirects=False)
        except requests.exceptions.SSLError:
            raise ValueError('站点地图 HTTPS 证书验证失败') from None
        except (requests.Timeout, requests.ConnectionError):
            error = '站点地图连接失败或超时'
        else:
            if response.status_code == 200:
                return response.content
            error = f'站点地图返回 HTTP {response.status_code}，请核对 SITE_URL'
            if response.status_code not in (500, 502, 503, 504):
                raise ValueError(error)
        if attempt < 2:
            time.sleep(2 ** attempt)
    raise ValueError(error)


def parse_sitemap(site):
    root = ElementTree.fromstring(read_sitemap(site))
    if root.tag.split('}')[-1] != 'urlset':
        raise ValueError('站点地图不是 urlset 文档')
    origin = urlsplit(site)
    urls = {}
    for node in root.iterfind('./{*}url/{*}loc'):
        url = (node.text or '').strip()
        try:
            target = urlsplit(url)
        except ValueError:
            raise ValueError('站点地图包含无效网址') from None
        if (target.scheme != origin.scheme or target.netloc != origin.netloc
                or target.fragment or '\\' in url or not url.isprintable()):
            raise ValueError('站点地图包含无效或非本站网址，停止推送')
        urls[requests.utils.requote_uri(url)] = None
    if not urls:
        raise ValueError("站点地图没有网址")
    return list(urls)


def bing_quota(site, api_key):
    response = requests.get(
        'https://ssl.bing.com/webmaster/api.svc/json/GetUrlSubmissionQuota',
        params={'siteUrl': site, 'apikey': api_key},
        allow_redirects=False, timeout=TIMEOUT,
    )
    if response.status_code != 200:
        raise SystemExit(f'必应额度查询失败，HTTP {response.status_code}')
    result = response.json()
    quota = result.get('d') if isinstance(result, dict) else None
    if not isinstance(quota, dict) or type(quota.get('DailyQuota')) is not int:
        raise SystemExit('无法确认必应每日剩余额度')
    limits = [quota.get(name) for name in ('DailyQuota', 'MonthlyQuota')]
    return min([QUOTA] + [n for n in limits if type(n) is int and n >= 0])


def push_to_bing(site, urls, api_key):
    response = requests.post(
        'https://ssl.bing.com/webmaster/api.svc/json/SubmitUrlbatch',
        params={'apikey': api_key},
        json={'siteUrl': site, 'urlList': urls},
        allow_redirects=False, timeout=TIMEOUT,
    )
    if response.status_code != 200:
        print(f'必应接口返回 HTTP {response.status_code}')
        # 响应可能包含带密钥的 URL，只记录数字错误码。
        result = response.json()
        if isinstance(result, dict) and type(result.get('ErrorCode')) is int:
            print(f'必应错误码 {result["ErrorCode"]}')
        return False
    result = response.json()
    return isinstance(result, dict) and 'd' in result and result['d'] is None and 'ErrorCode' not in result


def push_to_baidu(site, urls, token):
    response = requests.post(
        'https://data.zz.baidu.com/urls',
        params={'site': site, 'token': token},
        data='\n'.join(urls).encode('utf-8'),
        headers={'Content-Type': 'text/plain'},
        allow_redirects=False, timeout=TIMEOUT,
    )
    if response.status_code != 200:
        print(f'百度接口返回 HTTP {response.status_code}')
        return False
    result = response.json()
    return isinstance(result, dict) and bool(result.get('success'))


def main():
    parser = argparse.ArgumentParser(description='提交站点地图中的网址')
    parser.add_argument('--url', default=os.getenv('URL'))
    parser.add_argument('--verify-only', action='store_true')
    parser.add_argument('--bing_api_key', default=os.getenv('BING_API_KEY'))
    parser.add_argument('--baidu_token', default=os.getenv('BAIDU_TOKEN'))
    args = parser.parse_args()
    site = (args.url or '').strip().rstrip('/')
    try:
        parsed = urlsplit(site)
        if (parsed.scheme != 'https' or not parsed.hostname or parsed.username is not None
                or parsed.path or parsed.query or parsed.fragment or parsed.port not in (443, None)
                or '\\' in site or any(c.isspace() for c in site)):
            raise ValueError()
    except ValueError:
        raise SystemExit('请将 SITE_URL 设为生产站点的 HTTPS 根地址') from None
    try:
        urls = parse_sitemap(site)
    except ElementTree.ParseError:
        raise SystemExit('站点地图不是有效的 XML') from None
    except requests.RequestException:
        raise SystemExit('读取站点地图时发生网络错误') from None
    except ValueError as exc:
        raise SystemExit(str(exc)) from None
    print(f'生产站点地图校验通过，共 {len(urls)} 个同域网址')
    if args.verify_only:
        return
    if not (args.bing_api_key or args.baidu_token):
        raise SystemExit('请至少配置一种推送密钥')
    limit = QUOTA
    if args.bing_api_key and not args.baidu_token:
        try:
            limit = bing_quota(site, args.bing_api_key)
        except (requests.RequestException, ValueError):
            raise SystemExit('无法读取必应推送额度') from None
        if not limit:
            print('::warning::必应推送额度已用完，本次未发送网址')
            return
    if len(urls) > limit:
        urls = random.sample(urls, limit)

    failed = False
    sent = False
    for name, submit, credential in [
        ('必应', push_to_bing, args.bing_api_key),
        ('百度', push_to_baidu, args.baidu_token),
    ]:
        if not credential:
            continue
        try:
            if submit(site, urls, credential):
                print(f'{name}接受了推送请求，本次发送 {len(urls)} 个网址')
                sent = True
                continue
        except requests.exceptions.SSLError:
            # 不通过明文 HTTP 发送密钥。另一个通道仍可独立执行。
            print(f'::warning::{name} HTTPS 验证失败，已跳过该通道')
            continue
        except (requests.RequestException, ValueError):
            # 原始异常可能含有查询参数中的密钥。
            pass
        print(f'::error::{name}推送失败，请检查接口、推送额度和密钥')
        failed = True
    if failed or not sent:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
