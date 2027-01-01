import app from 'flarum/forum/app';
import type Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';
import PostControls from 'flarum/forum/utils/PostControls';
import type Mithril from 'mithril';
import type { BulkModel, BulkType } from '../states/BulkActionsState';

export interface BulkAction<M extends BulkModel = BulkModel> {
  type: BulkType;
  name: string;
  appliesTo: (model: M) => boolean;
  success: (count: number) => Mithril.Children;
  onsuccess?: (model: M) => void;
  undo?: () => BulkAction<M>;
}

const success = (key: string) => (count: number) => app.translator.trans(`datlechin-bulk-actions.forum.${key}_success`, { count });

// The API leaves these out once an item is restored.
const markRestored = (model: BulkModel) => {
  model.pushData({ attributes: { hiddenAt: null }, relationships: { hiddenUser: null } });
};

const discussionAction = (name: string, action: Omit<BulkAction<Discussion>, 'type' | 'name' | 'success'>): BulkAction<Discussion> => ({
  type: 'discussions',
  name,
  success: success(`discussions.${name}`),
  ...action,
});

const postAction = (name: string, action: Omit<BulkAction<Post>, 'type' | 'name' | 'success'>): BulkAction<Post> => ({
  type: 'posts',
  name,
  success: success(`posts.${name}`),
  ...action,
});

export const discussionActions = {
  markAsRead: discussionAction('markAsRead', {
    appliesTo: (discussion) => !!discussion.isUnread(),
    onsuccess: (discussion) => discussion.pushAttributes({ lastReadPostNumber: discussion.lastPostNumber() }),
  }),
  lock: discussionAction('lock', {
    appliesTo: (discussion) => !discussion.isLocked() && discussion.canLock(),
    undo: (): BulkAction<Discussion> => discussionActions.unlock,
  }),
  unlock: discussionAction('unlock', {
    appliesTo: (discussion) => discussion.isLocked() && discussion.canLock(),
    undo: (): BulkAction<Discussion> => discussionActions.lock,
  }),
  sticky: discussionAction('sticky', {
    appliesTo: (discussion) => !discussion.isSticky() && discussion.canSticky(),
    undo: (): BulkAction<Discussion> => discussionActions.unsticky,
  }),
  unsticky: discussionAction('unsticky', {
    appliesTo: (discussion) => discussion.isSticky() && discussion.canSticky(),
    undo: (): BulkAction<Discussion> => discussionActions.sticky,
  }),
  addTags: discussionAction('addTags', { appliesTo: (discussion) => discussion.canTag() }),
  removeTags: discussionAction('removeTags', {
    appliesTo: (discussion) => discussion.canTag() && !!(discussion as any).tags()?.length,
  }),
  replaceTags: discussionAction('replaceTags', { appliesTo: (discussion) => discussion.canTag() }),
  hide: discussionAction('hide', {
    appliesTo: (discussion) => !discussion.isHidden() && !!discussion.canHide(),
    undo: (): BulkAction<Discussion> => discussionActions.restore,
  }),
  restore: discussionAction('restore', {
    appliesTo: (discussion) => discussion.isHidden() && !!discussion.canHide(),
    onsuccess: markRestored,
    undo: (): BulkAction<Discussion> => discussionActions.hide,
  }),
  delete: discussionAction('delete', {
    appliesTo: (discussion) => discussion.isHidden() && !!discussion.canDelete(),
    onsuccess: (discussion) => {
      if (app.viewingDiscussion(discussion)) app.history.back();

      forget(discussion);
      app.discussions.removeDiscussion(discussion);
    },
  }),
};

export const postActions = {
  approve: postAction('approve', {
    appliesTo: (post) => !post.isApproved() && post.canApprove(),
    onsuccess: (post) => {
      const types: string[] = (PostControls as any).flagTypesRemovedOnApproval ?? [];
      const flags: any[] | undefined = (post as any).flags?.();

      if (flags?.length) {
        post.pushData({ relationships: { flags: flags.filter((flag) => flag && !types.includes(flag.type())) } });
        (app as any).flags?.clear();
      }

      if (post.number() === 1) post.discussion().pushAttributes({ isApproved: true });
    },
  }),
  hide: postAction('hide', {
    appliesTo: (post) => !post.isHidden() && !!post.canHide(),
    undo: (): BulkAction<Post> => postActions.restore,
  }),
  restore: postAction('restore', {
    appliesTo: (post) => post.isHidden() && !!post.canHide(),
    onsuccess: markRestored,
    undo: (): BulkAction<Post> => postActions.hide,
  }),
  delete: postAction('delete', {
    appliesTo: (post) => post.isHidden() && !!post.canDelete(),
    onsuccess: (post) => {
      const discussion = post.discussion();

      forget(post);
      if (!discussion) return;

      discussion.removePost(post.id()!);

      // Deleting its last post deletes the discussion.
      if (discussion.postIds().length) return;

      app.discussions.removeDiscussion(discussion);
      if (app.viewingDiscussion(discussion)) app.history.back();
    },
  }),
};

function forget(model: BulkModel) {
  model.exists = false;
  app.store.remove(model);
}
