import app from 'flarum/forum/app';
import ItemList from 'flarum/common/utils/ItemList';
import type Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';
import type Mithril from 'mithril';
import BulkActionButton from '../components/BulkActionButton';
import type { BulkModel, BulkType } from '../states/BulkActionsState';
import { discussionActions, postActions, type BulkAction } from './actions';
import chooseTags from './chooseTags';

const BulkActionControls = {
  controls(type: BulkType, models: BulkModel[]): ItemList<Mithril.Children> {
    return type === 'discussions' ? this.discussionControls(models as Discussion[]) : this.postControls(models as Post[]);
  },

  discussionControls(models: Discussion[]): ItemList<Mithril.Children> {
    const items = new ItemList<Mithril.Children>();
    const { markAsRead, lock, unlock, sticky, unsticky, addTags, removeTags, replaceTags, hide, restore } = discussionActions;

    const add = (
      action: BulkAction<Discussion>,
      icon: string,
      label: Mithril.Children,
      priority: number,
      onclick?: (models: Discussion[]) => void
    ) => {
      if (!models.some(action.appliesTo)) return;

      items.add(
        action.name,
        <BulkActionButton action={action} models={models} icon={icon} onclick={onclick}>
          {label}
        </BulkActionButton>,
        priority
      );
    };

    add(markAsRead, 'fas fa-check', app.translator.trans('datlechin-bulk-actions.forum.discussions.markAsRead_button'), 100);

    if ('flarum-lock' in flarum.extensions) {
      add(lock, 'fas fa-lock', app.translator.trans('flarum-lock.forum.discussion_controls.lock_button'), 90);
      add(unlock, 'fas fa-unlock', app.translator.trans('flarum-lock.forum.discussion_controls.unlock_button'), 85);
    }

    if ('flarum-sticky' in flarum.extensions) {
      add(sticky, 'fas fa-thumbtack', app.translator.trans('flarum-sticky.forum.discussion_controls.sticky_button'), 80);
      add(unsticky, 'fas fa-thumbtack', app.translator.trans('flarum-sticky.forum.discussion_controls.unsticky_button'), 75);
    }

    if ('flarum-tags' in flarum.extensions) {
      [addTags, removeTags, replaceTags].forEach((action, index) =>
        add(
          action,
          ['fas fa-tag', 'fas fa-eraser', 'fas fa-tags'][index],
          app.translator.trans(`datlechin-bulk-actions.forum.discussions.${action.name}_button`),
          70 - index * 5,
          (applicable) => chooseTags(action, applicable)
        )
      );
    }

    add(hide, 'far fa-trash-alt', app.translator.trans('core.forum.discussion_controls.delete_button'), 30);
    add(restore, 'fas fa-reply', app.translator.trans('core.forum.discussion_controls.restore_button'), 20);
    add(discussionActions.delete, 'fas fa-times', app.translator.trans('core.forum.discussion_controls.delete_forever_button'), 10, (applicable) =>
      this.deleteAction(discussionActions.delete, applicable)
    );

    return items;
  },

  postControls(models: Post[]): ItemList<Mithril.Children> {
    const items = new ItemList<Mithril.Children>();

    const add = (action: BulkAction<Post>, icon: string, label: Mithril.Children, priority: number, onclick?: (models: Post[]) => void) => {
      if (!models.some(action.appliesTo)) return;

      items.add(
        action.name,
        <BulkActionButton action={action} models={models} icon={icon} onclick={onclick}>
          {label}
        </BulkActionButton>,
        priority
      );
    };

    if ('flarum-approval' in flarum.extensions) {
      add(postActions.approve, 'fas fa-check', app.translator.trans('flarum-approval.forum.post_controls.approve_button'), 100);
    }

    add(postActions.hide, 'far fa-trash-alt', app.translator.trans('core.forum.post_controls.delete_button'), 30);
    add(postActions.restore, 'fas fa-reply', app.translator.trans('core.forum.post_controls.restore_button'), 20);
    add(postActions.delete, 'fas fa-times', app.translator.trans('core.forum.post_controls.delete_forever_button'), 10, (applicable) =>
      this.deleteAction(postActions.delete, applicable)
    );

    return items;
  },

  async deleteAction<M extends BulkModel>(action: BulkAction<M>, models: M[]): Promise<void> {
    const elsewhere = app.bulkActions.countElsewhere(models);

    const confirmed = await app.confirm({
      title: app.translator.trans(`datlechin-bulk-actions.forum.${action.type}.delete_title`, { count: models.length }),
      message: app.translator.trans('datlechin-bulk-actions.forum.delete.message'),
      details: elsewhere ? app.translator.trans('datlechin-bulk-actions.forum.delete.elsewhere_text', { count: elsewhere }) : undefined,
      confirmText: app.translator.trans('core.forum.discussion_controls.delete_forever_button'),
      danger: true,
    });

    if (confirmed) await app.bulkActions.run(action, models);
  },
};

export default BulkActionControls;
