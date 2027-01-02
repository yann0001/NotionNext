import fs from 'fs'
import { generateRobotsTxt } from '@/lib/utils/robots.txt'

afterEach(() => jest.restoreAllMocks())

it('advertises the sitemap without a double slash in robots.txt', () => {
  jest.spyOn(fs, 'mkdirSync').mockImplementation(() => {})
  const write = jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {})

  generateRobotsTxt({ siteInfo: { link: 'https://example.com/' } })

  expect(write).toHaveBeenCalledWith(
    './public/robots.txt',
    expect.stringContaining('Sitemap: https://example.com/sitemap.xml')
  )
})
