# Bulk Actions

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/datlechin/flarum-bulk-actions/blob/main/LICENSE.md) [![Latest Stable Version](https://img.shields.io/packagist/v/datlechin/flarum-bulk-actions.svg)](https://packagist.org/packages/datlechin/flarum-bulk-actions) [![Total Downloads](https://img.shields.io/packagist/dt/datlechin/flarum-bulk-actions.svg)](https://packagist.org/packages/datlechin/flarum-bulk-actions) [![Sponsor](https://img.shields.io/github/sponsors/datlechin?logo=githubsponsors&label=Sponsor)](https://github.com/sponsors/datlechin)

Select several discussions or posts, then lock, tag, approve or delete them all at once.

![Four discussions selected, with the actions in a bar at the bottom](https://raw.githubusercontent.com/datlechin/flarum-bulk-actions/main/screenshots/discussions.png)

## Install

```sh
composer require datlechin/flarum-bulk-actions
```

Enable Bulk Actions under Admin > Extensions. Needs Flarum 2.1 and PHP 8.3.

## Use

### Discussions

Click the checklist button above the discussion list, or **Select** in a discussion's menu.

### Posts

Click **Select** in a post's menu, in a discussion or on a member's Posts page.

![A spam reply selected in a discussion](https://raw.githubusercontent.com/datlechin/flarum-bulk-actions/main/screenshots/posts.png)

### Selecting

- Shift+click selects everything between two checkboxes.
- **Select all** takes what is loaded, not the whole forum. Load more to select more.
- The selection stays while you move around the forum, and is gone after a reload.
- Click the count to see what is selected.

### When some can't be changed

An action shows how many items it applies to when that isn't all of them, such as "Lock (12/15)".

Items that fail stay selected. **Details** says why, **Retry** tries them again.

![Two discussions that could not be changed, with the reason under each](https://raw.githubusercontent.com/datlechin/flarum-bulk-actions/main/screenshots/details.png)

### On a phone

Same bar, with the actions in a menu.

<img src="https://raw.githubusercontent.com/datlechin/flarum-bulk-actions/main/screenshots/phone.png" alt="Two discussions selected on a phone" width="390">

## Actions

| Action | Discussions | Posts | Undo |
| --- | --- | --- | --- |
| Mark as read | Yes | | |
| Lock, unlock | With [Lock](https://packagist.org/packages/flarum/lock) | | Yes |
| Sticky, unsticky | With [Sticky](https://packagist.org/packages/flarum/sticky) | | Yes |
| Add, remove, replace tags | With [Tags](https://packagist.org/packages/flarum/tags) | | |
| Approve | | With [Approval](https://packagist.org/packages/flarum/approval) | |
| Delete, restore | Yes | Yes | Yes |
| Delete forever | Yes | Yes | |

Removing a parent tag also removes its child tags.

## Permissions

**Use bulk actions** is given to moderators. It gives no other rights: each item is still checked against the member's own permissions, per tag, as if it was changed alone.

## Update

```sh
composer update datlechin/flarum-bulk-actions
php flarum migrate
php flarum cache:clear
```

The [changelog](https://github.com/datlechin/flarum-bulk-actions/blob/main/CHANGELOG.md) lists what changed.

## For extension authors

Add the action to the API. The callback returns the change for one item, or `null` to leave it alone. Each change goes through the item's normal `PATCH` or `DELETE` endpoint, with its permissions, validation and events.

```php
use Datlechin\BulkActions\Extend\BulkActions;
use Datlechin\BulkActions\Operation;

(new Extend\Conditional())
    ->whenExtensionEnabled('datlechin-bulk-actions', fn () => [
        (new BulkActions())->action('discussions', 'archive', fn (Discussion $discussion, User $actor, array $params) => Operation::update(['isArchived' => true])),
    ]),
```

Then add its button:

```jsx
import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';

app.initializers.add('acme-archive', () => {
  flarum.reg.onLoad('datlechin-bulk-actions', 'forum/utils/BulkActionControls', (BulkActionControls) => {
    const BulkActionButton = flarum.reg.get('datlechin-bulk-actions', 'forum/components/BulkActionButton');

    const archive = {
      type: 'discussions',
      name: 'archive',
      appliesTo: (discussion) => !discussion.isArchived() && discussion.canArchive(),
      success: (count) => app.translator.trans('acme-archive.forum.archived_message', { count }),
    };

    extend(BulkActionControls, 'discussionControls', (items, discussions) => {
      if (!discussions.some(archive.appliesTo)) return;

      items.add(
        'archive',
        <BulkActionButton action={archive} models={discussions} icon="fas fa-box-archive">
          {app.translator.trans('acme-archive.forum.archive_button')}
        </BulkActionButton>
      );
    });
  });
});
```

`postControls` does the same for posts. An action can also have `onsuccess(model)`, for local changes the response doesn't carry, and `undo()`, returning the action that reverses it.

The endpoint is `POST /api/bulk-actions/{type}/{action}` with `{"ids": [1, 2], "params": {}}`, up to 50 ids. It answers with one result per id, holding either the item's `document` or its `errors`.

## Sponsors

If this extension is useful to you, you can sponsor the work via [GitHub Sponsors](https://github.com/sponsors/datlechin) or [Buy Me a Coffee](https://buymeacoffee.com/ngoquocdat).

## Links

- [Discuss](https://discuss.flarum.org/d/40807)
- [Packagist](https://packagist.org/packages/datlechin/flarum-bulk-actions)
- [GitHub](https://github.com/datlechin/flarum-bulk-actions)
- [Report an issue](https://github.com/datlechin/flarum-bulk-actions/issues)
