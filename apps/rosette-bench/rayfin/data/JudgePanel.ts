import { entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.stewardSub),
  exclude: ['stewardSub', 'showId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.stewardSub) })
export class JudgePanel {
  @uuid()
  id!: string;

  @uuid()
  showId!: string;

  @text({ max: 100 })
  judgeSub!: string;

  @text({ max: 100 })
  judgeName!: string;

  @text({ max: 40 })
  team!: string;

  @text({ max: 100 })
  stewardSub!: string;
}
