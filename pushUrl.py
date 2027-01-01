import argparse
import os
import random
from urllib.parse import urlsplit
from xml.etree import ElementTree

import requests


# 每日推送限额
QUOTA = 100
TIMEOUT = 30


def parse_sitemap(site):
    response = requests.get(f"{site.rstrip('/')}/sitemap.xml", timeout=TIMEOUT)
    response.raise_for_status()
    root = ElementTree.fromstring(response.content)
    # 接受带命名空间与不带命名空间的站点地图。
    urls = [node.text.strip() for node in root.iterfind('.//{*}loc')
            if node.text and node.text.strip()]
    if not urls:
        raise ValueError("站点地图没有网址")
    return urls


def push_to_bing(site, urls, api_key):
    response = requests.post(
        'https://ssl.bing.com/webmaster/api.svc/json/SubmitUrlbatch',
        params={'apikey': api_key},
        json={'siteUrl': site, 'urlList': urls},
        allow_redirects=False, timeout=TIMEOUT,
    )
    if response.status_code != 200:
        return False
    result = response.json()
    return isinstance(result, dict) and 'ErrorCode' not in result


def push_to_baidu(site, urls, token):
    response = requests.post(
        'https://data.zz.baidu.com/urls',
        params={'site': site, 'token': token},
        data='\n'.join(urls).encode('utf-8'),
        headers={'Content-Type': 'text/plain'},
        allow_redirects=False, timeout=TIMEOUT,
    )
    if response.status_code != 200:
        return False
    result = response.json()
    return isinstance(result, dict) and bool(result.get('success'))


def main():
    parser = argparse.ArgumentParser(description='提交站点地图中的网址')
    parser.add_argument('--url', default=os.getenv('URL'))
    parser.add_argument('--bing_api_key', default=os.getenv('BING_API_KEY'))
    parser.add_argument('--baidu_token', default=os.getenv('BAIDU_TOKEN'))
    args = parser.parse_args()
    if not args.url or urlsplit(args.url).scheme not in ('http', 'https'):
        raise SystemExit('请为 URL 配置完整的网站地址')
    if not (args.bing_api_key or args.baidu_token):
        raise SystemExit('请至少配置一种推送密钥')

    try:
        urls = parse_sitemap(args.url)
    except (requests.RequestException, ElementTree.ParseError, ValueError):
        raise SystemExit('无法读取有效的站点地图') from None
    if len(urls) > QUOTA:
        urls = random.sample(urls, QUOTA)

    failed = False
    sent = False
    for name, submit, credential in [
        ('必应', push_to_bing, args.bing_api_key),
        ('百度', push_to_baidu, args.baidu_token),
    ]:
        if not credential:
            continue
        try:
            if submit(args.url, urls, credential):
                print(f'{name}接受了推送请求')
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
