import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import Button from 'flarum/common/components/Button';
import classList from 'flarum/common/utils/classList';
import CommentPost from 'flarum/forum/components/CommentPost';
import DiscussionPage from 'flarum/forum/components/DiscussionPage';
import PostControls from 'flarum/forum/utils/PostControls';
import type Post from 'flarum/common/models/Post';
import SelectionCheckbox from './components/SelectionCheckbox';
import listSource from './utils/listSource';

const comments = (posts: (Post | null)[]) => posts.filter((post): post is Post => post?.contentType() === 'comment');

export default function addPostSelection() {
  listSource(DiscussionPage.prototype, 'posts', (page: any) => comments(page.stream?.posts() ?? []));
  listSource('flarum/forum/components/PostList', 'posts', (list: any) => comments(list.shownPages(list.attrs.state).flat()));

  extend(CommentPost.prototype, 'oninit', function () {
    this.subtree.check(
      () => app.bulkActions.selecting('posts'),
      () => !!app.bulkActions.progress,
      () => app.bulkActions.isSelected(this.attrs.post)
    );
  });

  extend(CommentPost.prototype, 'elementAttrs', function (attrs: any) {
    attrs.className = classList(attrs.className, { 'Post--selected': app.bulkActions.isSelected(this.attrs.post) });
  });

  extend(CommentPost.prototype, 'headerItems', function (items: any) {
    const post: Post = this.attrs.post;

    if (!app.bulkActions.selecting('posts')) return;

    items.add(
      'bulkSelect',
      <SelectionCheckbox
        model={post}
        label={app.translator.trans('datlechin-bulk-actions.forum.selection.post_label', { number: post.number(), user: post.user() })}
      />,
      110
    );
  });

  extend(PostControls, 'moderationControls', (items: any, post: Post) => {
    if (!app.bulkActions.allowed() || post.contentType() !== 'comment' || app.bulkActions.isSelected(post)) return;

    items.add(
      'bulkSelect',
      <Button icon="fas fa-list-check" onclick={() => app.bulkActions.start('posts', post)}>
        {app.translator.trans('datlechin-bulk-actions.forum.selection.select_button')}
      </Button>,
      -10
    );
  });
}
