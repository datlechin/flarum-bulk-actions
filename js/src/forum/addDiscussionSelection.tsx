import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import Button from 'flarum/common/components/Button';
import Tooltip from 'flarum/common/components/Tooltip';
import classList from 'flarum/common/utils/classList';
import DiscussionList from 'flarum/forum/components/DiscussionList';
import DiscussionListItem from 'flarum/forum/components/DiscussionListItem';
import DiscussionPage from 'flarum/forum/components/DiscussionPage';
import IndexPage from 'flarum/forum/components/IndexPage';
import DiscussionControls from 'flarum/forum/utils/DiscussionControls';
import SelectionCheckbox from './components/SelectionCheckbox';
import listSource from './utils/listSource';

export default function addDiscussionSelection() {
  listSource(
    DiscussionList.prototype,
    'discussions',
    (list: any) => list.shownPages(list.attrs.state).flat(),
    // On a discussion's page the list sits in a pane that is usually closed.
    () => !app.current.matches(DiscussionPage) || !!app.pane?.pinned
  );

  extend(IndexPage.prototype, 'actionItems', (items) => {
    if (!app.bulkActions.allowed()) return;

    const selecting = app.bulkActions.selecting('discussions');

    items.add(
      'bulkSelect',
      <Tooltip text={app.translator.trans('datlechin-bulk-actions.forum.index.select_tooltip')} container="body">
        <Button
          icon="fas fa-list-check"
          className={classList('Button Button--icon', { active: selecting })}
          aria-pressed={String(selecting)}
          onclick={() => (selecting ? app.bulkActions.stop() : app.bulkActions.start('discussions'))}
        />
      </Tooltip>,
      -10
    );
  });

  extend(DiscussionListItem.prototype, 'oninit', function () {
    this.subtree.check(
      () => app.bulkActions.selecting('discussions'),
      () => !!app.bulkActions.progress,
      () => app.bulkActions.isSelected(this.attrs.discussion)
    );
  });

  extend(DiscussionListItem.prototype, 'elementAttrs', function (attrs) {
    attrs.className = classList(attrs.className, { 'DiscussionListItem--selected': app.bulkActions.isSelected(this.attrs.discussion) });
  });

  extend(DiscussionListItem.prototype, 'contentItems', function (items) {
    const { discussion } = this.attrs;

    if (!app.bulkActions.selecting('discussions')) return;

    items.add(
      'bulkSelect',
      <SelectionCheckbox
        model={discussion}
        label={app.translator.trans('datlechin-bulk-actions.forum.selection.discussion_label', { title: discussion.title() })}
      />,
      110
    );
  });

  // Search results aren't part of a list that can be selected from.
  extend('flarum/forum/components/MinimalDiscussionListItem', 'contentItems', (items: any) => {
    items.remove('bulkSelect');
  });

  extend(DiscussionControls as any, 'moderationControls', (items: any, discussion: any, context: unknown) => {
    if (!app.bulkActions.allowed() || !(context instanceof DiscussionListItem) || app.bulkActions.isSelected(discussion)) return;

    items.add(
      'bulkSelect',
      <Button icon="fas fa-list-check" onclick={() => app.bulkActions.start('discussions', discussion)}>
        {app.translator.trans('datlechin-bulk-actions.forum.selection.select_button')}
      </Button>,
      -10
    );
  });
}
