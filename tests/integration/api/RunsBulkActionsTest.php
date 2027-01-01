<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions\Tests\integration\api;

use Datlechin\BulkActions\Extend\BulkActions;
use Datlechin\BulkActions\Operation;
use Flarum\Discussion\Discussion;
use Flarum\Discussion\UserState;
use Flarum\Post\Post;
use Flarum\User\User;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;

class RunsBulkActionsTest extends BulkActionTestCase
{
    #[Test]
    public function guests_are_refused(): void
    {
        $this->assertSame(401, $this->runAction('discussions', 'hide', [1], null)[0]);
    }

    #[Test]
    public function members_without_the_permission_are_refused(): void
    {
        [$status] = $this->runAction('discussions', 'hide', [1], self::MEMBER);

        $this->assertSame(403, $status);
        $this->assertNull(Discussion::find(1)->hidden_at);
    }

    #[Test]
    public function moderators_can_hide_and_restore_discussions(): void
    {
        [$status, $json, $body] = $this->runAction('discussions', 'hide', [3, 1, 2]);

        $this->assertSame(200, $status, $body);
        $this->assertSame(['3', '1', '2'], array_column($json['results'], 'id'));
        $this->assertNotNull($json['results'][0]['document']['data']['attributes']['hiddenAt'] ?? null, $body);
        $this->assertSame(3, Discussion::whereNotNull('hidden_at')->where('hidden_user_id', self::MODERATOR)->count());

        $this->runAction('discussions', 'restore', [1, 2]);

        $this->assertSame([3], Discussion::whereNotNull('hidden_at')->pluck('id')->all());
    }

    #[Test]
    public function each_item_is_checked_on_its_own(): void
    {
        $this->grant('bulkActions.use');
        $this->grant('discussion.hideOwn');
        $this->setting('allow_hide_own_posts', '-1');

        [$status, $json] = $this->runAction('posts', 'hide', [1, 11, 4], self::MEMBER);

        $this->assertSame(200, $status);
        $this->assertSame([1 => 200, 11 => 403, 4 => 200], $this->statuses($json));
        $this->assertSame([1, 4], Post::whereNotNull('hidden_at')->orderBy('id')->pluck('id')->all());
    }

    #[Test]
    public function deleting_needs_the_delete_permission(): void
    {
        $this->grant('bulkActions.use');

        foreach (['discussions' => Discussion::class, 'posts' => Post::class] as $type => $model) {
            [$status, $json] = $this->runAction($type, 'delete', [1, 2], self::MEMBER);

            $this->assertSame(200, $status);
            $this->assertSame([1 => 403, 2 => 403], $this->statuses($json));
            $this->assertSame(2, $model::whereIn('id', [1, 2])->count());
        }
    }

    #[Test]
    public function admins_can_delete_for_good(): void
    {
        [, $json] = $this->runAction('discussions', 'delete', [2, 3], self::ADMIN);

        $this->assertSame([2 => 200, 3 => 200], $this->statuses($json));
        $this->assertNull($json['results'][0]['document']);
        $this->assertSame([1, 4], Discussion::orderBy('id')->pluck('id')->all());
    }

    #[Test]
    public function items_the_actor_cannot_see_are_reported_as_missing(): void
    {
        $this->grant('bulkActions.use');
        $this->prepareDatabase([Discussion::class => [
            ['id' => 9, 'title' => 'Private', 'created_at' => '2026-12-01 00:00:00', 'user_id' => self::OTHER, 'comment_count' => 1, 'is_private' => 1],
        ]]);

        [, $json] = $this->runAction('discussions', 'markAsRead', [1, 9, 999], self::MEMBER);

        $this->assertSame([1 => 200, 9 => 404, 999 => 404], $this->statuses($json));
    }

    #[Test]
    public function marks_discussions_as_read_up_to_their_last_post(): void
    {
        $this->runAction('discussions', 'markAsRead', [1, 2]);

        $this->assertEquals(
            [1 => 4, 2 => 1],
            UserState::where('user_id', self::MODERATOR)->pluck('last_read_post_number', 'discussion_id')->all(),
        );
    }

    #[Test]
    public function deleting_every_post_deletes_the_discussion(): void
    {
        [, $json] = $this->runAction('posts', 'delete', [1, 11, 12, 13], self::ADMIN);

        $this->assertSame([1 => 200, 11 => 200, 12 => 200, 13 => 200], $this->statuses($json));
        $this->assertNull(Discussion::find(1));
    }

    public static function invalidRequests(): array
    {
        return [
            'no such action' => ['discussions', 'explode', [1], 404],
            'no such type' => ['nothing', 'hide', [1], 404],
            'another type\'s action' => ['users', 'hide', [1], 404],
            'nothing selected' => ['discussions', 'hide', [], 422],
            'an item twice' => ['discussions', 'hide', [1, 1], 422],
            'not an id' => ['discussions', 'hide', ['1 or 1=1'], 422],
            'too many' => ['discussions', 'hide', range(1, 51), 422],
        ];
    }

    #[Test]
    #[DataProvider('invalidRequests')]
    public function invalid_requests_change_nothing(string $type, string $action, array $ids, int $expected): void
    {
        [$status, , $body] = $this->runAction($type, $action, $ids);

        $this->assertSame($expected, $status, $body);
        $this->assertSame(0, Discussion::whereNotNull('hidden_at')->count());
    }

    #[Test]
    public function other_extensions_can_add_an_action(): void
    {
        $this->extend((new BulkActions())->action('discussions', 'rename', fn (Discussion $discussion, User $actor, array $params): ?Operation => $discussion->id === 2
            ? null
            : Operation::update(['title' => $params['title'].' '.$discussion->id])));

        [, $json, $body] = $this->runAction('discussions', 'rename', [1, 2], params: ['title' => 'Renamed']);

        $this->assertSame([1 => 200, 2 => 200], $this->statuses($json), $body);
        $this->assertSame(['Renamed 1', 'Discussion 2'], Discussion::whereIn('id', [1, 2])->orderBy('id')->pluck('title')->all());
    }

    #[Test]
    public function the_forum_says_who_may_use_it(): void
    {
        foreach ([self::MODERATOR => true, self::MEMBER => false] as $user => $expected) {
            $json = json_decode((string) $this->send($this->request('GET', '/api', ['authenticatedAs' => $user]))->getBody(), true);

            $this->assertSame($expected, $json['data']['attributes']['canUseBulkActions']);
        }
    }
}
