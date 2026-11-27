import { describe, expect, test } from 'vitest'
import {
  projectAssetUrl,
  projectUiAssetUrl,
} from '../src/lib/project-assets'
import { resolveFoodDeliveryAssetUrl } from '../src/lib/food-shop-presentation'

const siteAssets = `${import.meta.env.BASE_URL}schatphone-assets/`

describe('project asset URLs', () => {
  test('builds same-site asset URLs under the configured deployment base', () => {
    expect(projectAssetUrl('/images/ui-assets/apps/map/seoul map.webp')).toBe(
      `${siteAssets}images/ui-assets/apps/map/seoul%20map.webp`,
    )
    expect(projectUiAssetUrl('/apps/wallet/cards/card.webp')).toBe(
      `${siteAssets}images/ui-assets/apps/wallet/cards/card.webp`,
    )
  })

  test('rejects unsafe or incomplete project asset paths', () => {
    expect(projectAssetUrl('../secret.png')).toBe('')
    expect(projectAssetUrl('images/ui-assets/')).toBe('')
  })

  test('migrates same-origin legacy food assets and preserves external URLs', () => {
    const expected =
      `${siteAssets}images/ui-assets/` +
      'apps/food-delivery/moon-bistro/dish.png?v=2#hero'
    expect(
      resolveFoodDeliveryAssetUrl(
        'https://schatphone.example/schatphone/images/ui-assets/apps/food-delivery/moon-bistro/dish.png?v=2#hero',
        { origin: 'https://schatphone.example' },
      ),
    ).toBe(expected)
    expect(
      resolveFoodDeliveryAssetUrl('https://images.example.com/dish.png', {
        origin: 'https://schatphone.example',
      }),
    ).toBe('https://images.example.com/dish.png')
  })

  test('maps an older project image URL to its bundled WebP and keeps personal uploads', () => {
    const origin = 'https://cloudflare-imgbed-7z3.pages.dev'
    const cover = 'images/ui-assets/apps/food-delivery/harbor-roast/cover/harbor-roast-cover-01'
    const personal = `${origin}/file/schatphone-user/personal.png`

    expect(resolveFoodDeliveryAssetUrl(`${origin}/file/schatphone-assets/${cover}.png?v=2#hero`))
      .toBe(`${siteAssets}${cover}.webp?v=2#hero`)
    expect(resolveFoodDeliveryAssetUrl(personal)).toBe(personal)
  })
})
