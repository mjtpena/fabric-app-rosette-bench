import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.judgeSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.judgeSub),
  exclude: ['judgeSub', 'entryId', 'criterionId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.judgeSub) })
export class Score {
  @uuid()
  id!: string;

  @uuid()
  entryId!: string;

  @uuid()
  criterionId!: string;

  @text({ max: 100 })
  judgeSub!: string;

  @text({ max: 100 })
  judgeName!: string;

  @int()
  value!: number;

  @date()
  createdAt!: Date;
}
