<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions;

use Datlechin\BulkActions\Extend\BulkActions;
use Flarum\Api\Context;
use Flarum\Api\Resource;
use Flarum\Api\Schema;
use Flarum\Discussion\Discussion;
use Flarum\Extend;

return [
    (new Extend\Frontend('forum'))
        ->js(__DIR__.'/js/dist/forum.js')
        ->jsDirectory(__DIR__.'/js/dist/forum')
        ->css(__DIR__.'/less/forum.less'),

    (new Extend\Frontend('admin'))
        ->js(__DIR__.'/js/dist/admin.js'),

    new Extend\Locales(__DIR__.'/locale'),

    (new Extend\ServiceProvider())
        ->register(BulkActionsServiceProvider::class),

    (new Extend\Routes('api'))
        ->post('/bulk-actions/{type}/{action}', 'datlechin-bulk-actions.run', Api\RunBulkActionController::class),

    (new Extend\ApiResource(Resource\ForumResource::class))
        ->fields(fn (): array => [
            Schema\Boolean::make('canUseBulkActions')
                ->get(fn (object $forum, Context $context): bool => $context->getActor()->hasPermission('bulkActions.use')),
        ]),

    (new BulkActions())
        ->action('discussions', 'markAsRead', fn (Discussion $discussion): ?Operation => $discussion->last_post_number
            ? Operation::update(['lastReadPostNumber' => $discussion->last_post_number])
            : null)
        ->action('discussions', 'hide', fn (): Operation => Operation::update(['isHidden' => true]))
        ->action('discussions', 'restore', fn (): Operation => Operation::update(['isHidden' => false]))
        ->action('discussions', 'delete', Operation::delete(...))
        ->action('posts', 'hide', fn (): Operation => Operation::update(['isHidden' => true]))
        ->action('posts', 'restore', fn (): Operation => Operation::update(['isHidden' => false]))
        ->action('posts', 'delete', Operation::delete(...)),

    (new Extend\Conditional())
        ->whenExtensionEnabled('flarum-lock', fn (): array => [
            (new BulkActions())
                ->action('discussions', 'lock', fn (): Operation => Operation::update(['isLocked' => true]))
                ->action('discussions', 'unlock', fn (): Operation => Operation::update(['isLocked' => false])),
        ])
        ->whenExtensionEnabled('flarum-sticky', fn (): array => [
            (new BulkActions())
                ->action('discussions', 'sticky', fn (): Operation => Operation::update(['isSticky' => true]))
                ->action('discussions', 'unsticky', fn (): Operation => Operation::update(['isSticky' => false])),
        ])
        ->whenExtensionEnabled('flarum-tags', fn (): array => [
            (new BulkActions())
                ->action('discussions', 'addTags', Tags\AddTags::class)
                ->action('discussions', 'removeTags', Tags\RemoveTags::class)
                ->action('discussions', 'replaceTags', Tags\ReplaceTags::class),
        ])
        ->whenExtensionEnabled('flarum-approval', fn (): array => [
            (new BulkActions())
                ->action('posts', 'approve', fn (): Operation => Operation::update(['isApproved' => true])),
        ]),
];
