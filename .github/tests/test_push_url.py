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
        self.get.assert_called_once_with('https://example.org/sitemap.xml', timeout=30)
        bing, baidu = self.post.call_args_list
        self.assertEqual(bing.kwargs['params']['apikey'], 'fake-bing')
        self.assertEqual(baidu.kwargs['params']['token'], 'fake-baidu')
        urls = bing.kwargs['json']['urlList']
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
