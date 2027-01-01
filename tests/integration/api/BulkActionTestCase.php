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

use Carbon\Carbon;
use Flarum\Discussion\Discussion;
use Flarum\Group\Group;
use Flarum\Post\Post;
use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;

abstract class BulkActionTestCase extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected const int ADMIN = 1;
    protected const int MEMBER = 2;
    protected const int MODERATOR = 3;
    protected const int OTHER = 4;

    protected function setUp(): void
    {
        parent::setUp();

        $this->extension('datlechin-bulk-actions');

        $now = Carbon::parse('2026-12-01')->toDateTimeString();
        $discussions = $posts = [];

        foreach ([1 => self::MEMBER, 2 => self::OTHER, 3 => self::OTHER, 4 => self::MEMBER] as $id => $userId) {
            $discussions[] = ['id' => $id, 'title' => "Discussion $id", 'created_at' => $now, 'last_posted_at' => $now, 'user_id' => $userId, 'first_post_id' => $id, 'last_post_id' => $id, 'last_post_number' => 1, 'comment_count' => 1];
            $posts[] = ['id' => $id, 'number' => 1, 'discussion_id' => $id, 'created_at' => $now, 'user_id' => $userId, 'type' => 'comment', 'content' => '<t><p>Hello</p></t>'];
        }

        foreach ([11 => 2, 12 => 3, 13 => 4] as $id => $number) {
            $posts[] = ['id' => $id, 'number' => $number, 'discussion_id' => 1, 'created_at' => $now, 'user_id' => self::OTHER, 'type' => 'comment', 'content' => '<t><p>Reply</p></t>'];
        }

        $discussions[0] = ['last_post_id' => 13, 'last_post_number' => 4, 'comment_count' => 4] + $discussions[0];

        $this->prepareDatabase([
            User::class => [
                $this->normalUser(),
                ['id' => self::MODERATOR, 'username' => 'moderator', 'email' => 'moderator@machine.local', 'is_email_confirmed' => 1],
                ['id' => self::OTHER, 'username' => 'other', 'email' => 'other@machine.local', 'is_email_confirmed' => 1],
            ],
            'group_user' => [
                ['user_id' => self::MODERATOR, 'group_id' => Group::MODERATOR_ID],
            ],
            Discussion::class => $discussions,
            Post::class => $posts,
        ]);
    }

    protected function detectsRepeatedQueries(): bool
    {
        // Every item is a request of its own, so its queries repeat by design.
        return false;
    }

    protected function grant(string $permission, int $group = Group::MEMBER_ID): void
    {
        $this->prepareDatabase(['group_permission' => [['permission' => $permission, 'group_id' => $group]]]);
    }

    protected function runAction(string $type, string $action, array $ids, ?int $as = self::MODERATOR, array $params = []): array
    {
        $request = $this->request('POST', "/api/bulk-actions/$type/$action", array_filter([
            'authenticatedAs' => $as,
            'json' => ['ids' => $ids, 'params' => $params],
        ]));
        $response = $this->send($request->withAttribute('bypassCsrfToken', true));

        $body = (string) $response->getBody();

        return [$response->getStatusCode(), json_decode($body, true), $body];
    }

    protected function statuses(array $json): array
    {
        return array_combine(
            array_column($json['results'], 'id'),
            array_map(fn (array $result): int => (int) ($result['errors'][0]['status'] ?? 200), $json['results']),
        );
    }
}
