import { entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type EntryClass = 'hand_knit' | 'customised' | 'group' | 'light_up';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.stewardSub).or(claims.sub.eq(item.entrantSub)),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.stewardSub),
  exclude: ['stewardSub', 'showId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
export class Entry {
  @uuid()
  id!: string;

  @uuid()
  showId!: string;

  @int()
  entryNo!: number;

  @text({ min: 3, max: 80 })
  title!: string;

  @set('hand_knit', 'customised', 'group', 'light_up')
  class!: EntryClass;

  @text({ max: 40 })
  team!: string;

  @text({ max: 100 })
  entrantSub!: string;

  @text({ max: 100 })
  entrantName!: string;

  @text({ max: 100 })
  stewardSub!: string;
}
