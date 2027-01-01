import app from 'flarum/forum/app';
import extractText from 'flarum/common/utils/extractText';
import type Discussion from 'flarum/common/models/Discussion';
import type Tag from 'ext:flarum/tags/common/models/Tag';
import type { BulkAction } from './actions';

export default function chooseTags(action: BulkAction<Discussion>, discussions: Discussion[]) {
  const current = new Set(discussions.flatMap((discussion) => ((discussion as any).tags() || []) as Tag[]));
  const removing = action.name === 'removeTags';
  const replacing = action.name === 'replaceTags';
  const selectable = (tag: Tag) => (removing ? current.has(tag) : tag.canAddToDiscussion());
  const canBypass = !!app.forum.attribute<boolean>('canBypassTagCounts');

  app.modal.show(() => import('ext:flarum/tags/common/components/TagSelectionModal'), {
    title: extractText(app.translator.trans(`datlechin-bulk-actions.forum.discussions.${action.name}_title`, { count: discussions.length })),
    selectableTags: (tags: Tag[]) => tags.filter(selectable),
    canSelect: selectable,
    requireParentTag: !removing,
    allowResetting: false,
    limits: replacing
      ? {
          allowBypassing: canBypass,
          min: { primary: app.forum.attribute<number>('minPrimaryTags'), secondary: app.forum.attribute<number>('minSecondaryTags') },
          max: { primary: app.forum.attribute<number>('maxPrimaryTags'), secondary: app.forum.attribute<number>('maxSecondaryTags') },
        }
      : { min: { total: 1 } },
    onsubmit: (tags: Tag[]) => app.bulkActions.run(action, discussions, { tags: tags.map((tag) => tag.id()) }),
  });
}
