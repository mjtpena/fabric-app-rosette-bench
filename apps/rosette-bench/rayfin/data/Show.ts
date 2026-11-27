import { entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ShowStatus = 'open' | 'judging' | 'published';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.stewardSub),
  exclude: ['stewardSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
export class Show {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  name!: string;

  @set('open', 'judging', 'published')
  status!: ShowStatus;

  @text({ max: 100 })
  stewardSub!: string;

  @text({ max: 100 })
  stewardName!: string;
}
