import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import Mock, patch

import pushUrl


class SubmissionTest(unittest.TestCase):
    def setUp(self):
        self.get = self.enterContext(patch('pushUrl.requests.get'))
        self.post = self.enterContext(patch('pushUrl.requests.post'))
        self.enterContext(patch('sys.argv', ['pushUrl.py']))
        self.enterContext(patch.dict('os.environ', {
            'URL': 'https://example.org/',
            'BAIDU_TOKEN': 'fake-baidu',
            'BING_API_KEY': 'fake-bing',
        }, clear=True))
        self.output = self.enterContext(redirect_stdout(io.StringIO()))
        self.get.return_value.status_code = 200
        self.get.return_value.content = (
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            + ''.join(f'<url><loc>https://example.org/{n}</loc></url>' for n in range(110))
            + '</urlset>'
        ).encode()
        self.bing = Mock(status_code=200)
        self.bing.json.return_value = {'d': None}
        self.baidu = Mock(status_code=200)
        self.baidu.json.return_value = {'success': 100}

    def test_both_services_share_one_daily_sample(self):
        self.post.side_effect = [self.bing, self.baidu]
        pushUrl.main()
        self.get.assert_called_once_with('https://example.org/sitemap.xml', timeout=30,
                                         allow_redirects=False)
        bing, baidu = self.post.call_args_list
        self.assertEqual(bing.kwargs['params']['apikey'], 'fake-bing')
        self.assertEqual(baidu.kwargs['params']['token'], 'fake-baidu')
        urls = bing.kwargs['json']['urlList']
        self.assertEqual(bing.kwargs['json']['siteUrl'], 'https://example.org')
        self.assertEqual(baidu.kwargs['params']['site'], 'https://example.org')
        self.assertEqual(len(urls), 100)
        self.assertEqual(baidu.kwargs['data'].decode().splitlines(), urls)
        for call in (bing, baidu):
            self.assertTrue(call.args[0].startswith('https://'))
            self.assertFalse(call.kwargs['allow_redirects'])
            self.assertNotIn('verify', call.kwargs)

    def test_tls_failure_never_falls_back_to_http(self):
        self.post.side_effect = [self.bing, pushUrl.requests.exceptions.SSLError('fake-baidu')]
        pushUrl.main()
        self.assertEqual(self.post.call_count, 2)
        self.assertIn('::warning::', self.output.getvalue())
        self.assertNotIn('fake-baidu', self.output.getvalue())

    def test_no_success_fails_and_redacts_error(self):
        self.post.side_effect = pushUrl.requests.exceptions.SSLError('fake-bing')
        with self.assertRaises(SystemExit):
            pushUrl.main()
        self.assertNotIn('fake-bing', self.output.getvalue())

    def test_rejected_request_is_reported(self):
        self.bing.json.return_value = {'ErrorCode': 1}
        self.post.side_effect = [self.bing, self.baidu]
        with self.assertRaises(SystemExit):
            pushUrl.main()
        self.assertEqual(self.post.call_count, 2)

    def test_bing_error_only_logs_numeric_code(self):
        self.bing.status_code = 400
        self.bing.json.return_value = {'ErrorCode': 7, 'Message': 'fake-bing'}
        self.post.side_effect = [self.bing, self.baidu]
        with self.assertRaises(SystemExit):
            pushUrl.main()
        self.assertIn('必应错误码 7', self.output.getvalue())
        self.assertNotIn('fake-bing', self.output.getvalue())

    def test_bing_only_respects_available_quota(self):
        quota = Mock(status_code=200)
        quota.json.return_value = {'d': {'DailyQuota': 30, 'MonthlyQuota': 12}}
        self.get.side_effect = [self.get.return_value, quota]
        self.post.return_value = self.bing
        with patch.dict('os.environ', {'BAIDU_TOKEN': ''}):
            pushUrl.main()
        self.post.assert_called_once()
        self.assertEqual(len(self.post.call_args.kwargs['json']['urlList']), 12)
        self.assertIn('ssl.bing.com/', self.post.call_args.args[0])
        self.assertFalse(self.get.call_args.kwargs['allow_redirects'])

    def test_exhausted_bing_quota_does_not_post(self):
        quota = Mock(status_code=200)
        quota.json.return_value = {'d': {'DailyQuota': 0}}
        self.get.side_effect = [self.get.return_value, quota]
        with patch.dict('os.environ', {'BAIDU_TOKEN': ''}):
            pushUrl.main()
        self.post.assert_not_called()
        self.assertIn('本次未发送', self.output.getvalue())

    def test_invalid_response_still_attempts_other_provider(self):
        self.bing.json.return_value = None
        self.post.side_effect = [self.bing, self.baidu]
        with self.assertRaises(SystemExit):
            pushUrl.main()
        self.assertEqual(self.post.call_count, 2)
        self.assertIn('百度接受了推送请求', self.output.getvalue())

    def test_empty_sitemap_never_submits(self):
        self.get.return_value.content = b'<urlset/>'
        with self.assertRaises(SystemExit):
            pushUrl.main()
        self.post.assert_not_called()

    def test_online_check_never_submits_or_requires_keys(self):
        with patch('sys.argv', ['pushUrl.py', '--url', 'https://example.org', '--verify-only']), \
                patch.dict('os.environ', {}, clear=True):
            pushUrl.main()
        self.get.assert_called_once()
        self.assertIn('110 个同域网址', self.output.getvalue())
        self.post.assert_not_called()

    def test_no_redirect_or_foreign_site(self):
        self.get.return_value.status_code = 301
        with self.assertRaisesRegex(SystemExit, 'HTTP 301'):
            pushUrl.main()
        self.get.return_value.status_code = 200
        for url in ('https://example.org.other.org', 'https://example.org@other.org/',
                    'http://example.org/', 'https://example.org:444/', '/relative',
                    'https://example.org/a\nb', 'https://example.org/a#section'):
            self.get.return_value.content = f'<urlset><url><loc>{url}</loc></url></urlset>'.encode()
            with self.subTest(url=url), self.assertRaisesRegex(SystemExit, '非本站'):
                pushUrl.main()
        self.post.assert_not_called()

    def test_sitemap_encodes_titles_deduplicates_and_ignores_images(self):
        self.get.return_value.content = (
            '<urlset xmlns:image="urn:img">'
            '<url><loc>https://example.org/中 a"</loc>'
            '<image:image><image:loc>https://cdn.org/pic</image:loc></image:image></url>'
            '<url><loc>https://example.org/%E4%B8%AD%20a%22</loc></url></urlset>'
        ).encode()
        self.assertEqual(pushUrl.parse_sitemap('https://example.org'),
                         ['https://example.org/%E4%B8%AD%20a%22'])

    @patch('pushUrl.time.sleep')
    def test_only_sitemap_read_is_retried(self, sleep):
        self.get.side_effect = [pushUrl.requests.Timeout(), Mock(status_code=503), self.get.return_value]
        self.post.side_effect = [self.bing, self.baidu]
        pushUrl.main()
        self.assertEqual(self.get.call_count, 3)
        self.assertEqual(sleep.call_count, 2)
        self.assertEqual(self.post.call_count, 2)

    def test_rejects_invalid_site_before_contact(self):
        for url in ('http://example.org', 'https://user@example.org', 'https://example.org/path',
                    'https://example.org?secret=x', 'https://example.org:99'):
            with patch.dict('os.environ', {'URL': url}), self.assertRaisesRegex(SystemExit, 'SITE_URL'):
                pushUrl.main()
        self.get.assert_not_called()
        self.post.assert_not_called()

    def test_bad_xml_or_tls_fails_before_post(self):
        self.get.return_value.content = b'<html>'
        with self.assertRaisesRegex(SystemExit, 'XML'):
            pushUrl.main()
        self.get.side_effect = pushUrl.requests.exceptions.SSLError('secret')
        with self.assertRaisesRegex(SystemExit, '证书'):
            pushUrl.main()
        self.post.assert_not_called()
