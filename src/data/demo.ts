import { i18n } from '../i18n'
import type { SeedTree } from './seed'

/** Sample projects for the demo space, written in the language the app is currently using. */
export function demoTrees(): SeedTree[] {
  const t = i18n.t.bind(i18n)
  return [
    {
      title: t('demo.tripTitle'),
      children: [
        {
          title: t('demo.suitcase'),
          children: [{ title: t('demo.clothes'), done: true }, { title: t('demo.toiletries') }, { title: t('demo.chargers'), done: true }],
        },
        { title: t('demo.backpack'), children: [{ title: t('demo.toys') }, { title: t('demo.snacks') }] },
      ],
    },
    {
      title: t('demo.dinnerTitle'),
      children: [{ title: t('demo.groceries'), done: true }, { title: t('demo.setTable') }, { title: t('demo.cook') }],
    },
  ]
}
