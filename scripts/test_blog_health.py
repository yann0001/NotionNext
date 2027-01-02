import json
import unittest
from datetime import datetime, timedelta
from email.message import Message
from unittest.mock import patch

import blog_health as health


def response(value, mime='text/html', **headers):
    meta = Message()
    meta['Content-Type'] = mime
    for key, header in headers.items():
        meta[key] = header
    return meta, value if isinstance(value, bytes) else value.encode()


class HealthTest(unittest.TestCase):
    def blog(self, host, blocked=False, site=health.MAIN, css=None, font=None):
        headers = {'X-Robots-Tag': 'noindex'} if blocked else {}
        homepage = f'<link rel="canonical" href="{health.MAIN}/">'
        about = (f'<link href="{health.MAIN}/about" rel="canonical">'
                 '<script src="/_next/static/chunks/build-123.js"></script>')
        sitemap = f'<urlset><url><loc>{site}/post</loc></url></urlset>'
        css = css or response('@font-face{src:url(../webfonts/fa-solid-900.woff2)}', 'text/css')
        font = font or response(b'wOF2', 'font/woff2')
        with patch.object(health, 'get', side_effect=[
            response(homepage, **headers), response(about, **headers),
            response('js', 'text/javascript'), css, font, response(sitemap)
        ]) as get:
            result = health.check_blog(host)
            get.assert_any_call(host + '/vendor/fontawesome/css/all.min.css')
            get.assert_any_call(host + '/vendor/fontawesome/webfonts/fa-solid-900.woff2')
            return result

    def test_local_font_requires_expected_content_and_mime(self):
        for invalid in [
            {'css': response('body{}', 'text/css')},
            {'css': response('@font-face{src:url(../webfonts/fa-solid-900.woff2)}')},
            {'font': response('not a font', 'font/woff2')},
            {'font': response(b'wOF2')},
        ]:
            with self.subTest(invalid=invalid), self.assertRaisesRegex(health.CheckError, '字体'):
                self.blog(health.MAIN, **invalid)

    def test_mirror_requires_noindex_and_main_canonical(self):
        self.blog(health.MIRROR, True)
        self.blog(health.MAIN)
        with self.assertRaises(health.CheckError):
            self.blog(health.MIRROR)
        with self.assertRaises(health.CheckError):
            self.blog(health.MAIN, True)

    def test_sitemap_rejects_other_host(self):
        with self.assertRaises(health.CheckError):
            self.blog(health.MAIN, site=health.MAIN + '.example.org')

    def test_static_files_require_font_cors(self):
        with patch.object(health, 'get', return_value=response(b'wOF2', 'font/woff2')):
            with self.assertRaisesRegex(health.CheckError, '跨域'):
                health.check_assets()

    def test_modified_css_is_reported(self):
        font = response(b'wOF2', 'font/woff2', **{'Access-Control-Allow-Origin': '*'})
        with patch.object(health, 'get', side_effect=[font, response('modified', 'text/css')]):
            with self.assertRaisesRegex(health.CheckError, '完整性'):
                health.check_assets()

    def test_fund_holiday_and_stalled_data(self):
        for days in (12, 15):
            day = datetime.now(health.BEIJING).date() - timedelta(days=days)
            year, month, date = day.isoformat().split('-')
            data = json.dumps({'data': {year: {month: [date]}}})
            with patch.object(health, 'get', side_effect=[
                response('djeva.js'), response('function get_djeva(){return ' + data + ';}'),
                response('[{}]')
            ]):
                if days == 12:
                    self.assertIn(day.isoformat(), health.check_fund())
                else:
                    with self.assertRaises(health.CheckError):
                        health.check_fund()

    def test_stalled_schedule(self):
        last = datetime.now(health.BEIJING) - timedelta(days=8)
        runs = json.dumps({'workflow_runs': [{'updated_at': last.isoformat()}]})
        with patch.object(health, 'get', return_value=response(runs)):
            with self.assertRaises(health.CheckError):
                health.check_schedule()
