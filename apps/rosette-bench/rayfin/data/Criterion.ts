import { entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.stewardSub),
  exclude: ['stewardSub', 'showId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
export class Criterion {
  @uuid()
  id!: string;

  @uuid()
  showId!: string;

  @text({ min: 2, max: 40 })
  label!: string;

  @int()
  weight!: number;

  @int()
  maxScore!: number;

  @text({ max: 100 })
  stewardSub!: string;
}
