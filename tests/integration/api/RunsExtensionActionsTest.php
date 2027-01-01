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

use Flarum\Discussion\Discussion;
use Flarum\Extend;
use Flarum\Group\Group;
use Flarum\Post\Post;
use Flarum\Tags\Tag;
use Flarum\User\User;
use Illuminate\Database\Eloquent\Builder;
use PHPUnit\Framework\Attributes\Test;

class RunsExtensionActionsTest extends BulkActionTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->extend((new Extend\ModelVisibility(Tag::class))->scope(function (User $actor, Builder $query): void {
            if (! $actor->isAdmin()) {
                $query->where('tags.slug', '!=', 'staff');
            }
        }));
        $this->extension('flarum-flags', 'flarum-approval', 'flarum-audit', 'flarum-lock', 'flarum-sticky', 'flarum-tags');

        $this->prepareDatabase([
            Tag::class => [
                ['id' => 1, 'name' => 'General', 'slug' => 'general', 'position' => 0, 'parent_id' => null, 'is_restricted' => 0],
                ['id' => 2, 'name' => 'Child', 'slug' => 'child', 'position' => 0, 'parent_id' => 1, 'is_restricted' => 0],
                ['id' => 3, 'name' => 'Support', 'slug' => 'support', 'position' => 1, 'parent_id' => null, 'is_restricted' => 0],
                ['id' => 4, 'name' => 'Staff', 'slug' => 'staff', 'position' => null, 'parent_id' => null, 'is_restricted' => 0],
                ['id' => 5, 'name' => 'Solved', 'slug' => 'solved', 'position' => null, 'parent_id' => null, 'is_restricted' => 0],
            ],
            'discussion_tag' => [
                ['discussion_id' => 1, 'tag_id' => 1],
                ['discussion_id' => 1, 'tag_id' => 2],
                ['discussion_id' => 2, 'tag_id' => 3],
                ['discussion_id' => 2, 'tag_id' => 4],
                ['discussion_id' => 3, 'tag_id' => 3],
                ['discussion_id' => 4, 'tag_id' => 1],
            ],
        ]);
    }

    protected function tags(int $discussion): array
    {
        return $this->database()->table('discussion_tag')->where('discussion_id', $discussion)->orderBy('tag_id')->pluck('tag_id')->all();
    }

    #[Test]
    public function locks_and_stickies_with_an_audit_entry_each(): void
    {
        foreach (['lock', 'sticky'] as $action) {
            [, $json, $body] = $this->runAction('discussions', $action, [1, 3]);

            $this->assertSame([1 => 200, 3 => 200], $this->statuses($json), $body);
        }

        $this->assertSame(2, Discussion::where('is_locked', true)->where('is_sticky', true)->count());
        $this->assertSame(2, $this->database()->table('audit_log')->where('action', 'discussion.locked')->where('actor_id', self::MODERATOR)->count());

        $this->runAction('discussions', 'unlock', [1]);
        $this->runAction('discussions', 'unsticky', [3]);

        $this->assertSame([3], Discussion::where('is_locked', true)->pluck('id')->all());
        $this->assertSame([1], Discussion::where('is_sticky', true)->pluck('id')->all());
    }

    #[Test]
    public function approves_held_posts(): void
    {
        $this->app();
        Post::whereIn('id', [11, 12])->update(['is_approved' => false]);

        [, $json, $body] = $this->runAction('posts', 'approve', [11, 12]);

        $this->assertSame([11 => 200, 12 => 200], $this->statuses($json), $body);
        $this->assertSame(0, Post::where('is_approved', false)->count());
    }

    #[Test]
    public function adds_tags_next_to_the_ones_already_there(): void
    {
        [, $json, $body] = $this->runAction('discussions', 'addTags', [1, 3], params: ['tags' => [5]]);

        $this->assertSame([1 => 200, 3 => 200], $this->statuses($json), $body);
        $this->assertSame([1, 2, 5], $this->tags(1));
        $this->assertSame([3, 5], $this->tags(3));
        $this->assertEqualsCanonicalizing(['3', '5'], array_column($json['results'][1]['document']['data']['relationships']['tags']['data'], 'id'));
    }

    #[Test]
    public function leaves_a_discussion_alone_when_it_has_the_tag(): void
    {
        [, $json] = $this->runAction('discussions', 'addTags', [3], params: ['tags' => [3]]);

        $this->assertNull($json['results'][0]['document']);
        $this->assertSame(0, Post::where('type', 'discussionTagged')->count());
    }

    #[Test]
    public function reports_the_discussions_that_would_break_the_tag_limits(): void
    {
        [, $json, $body] = $this->runAction('discussions', 'addTags', [4, 3], params: ['tags' => [3]]);

        $this->assertSame([4 => 422, 3 => 200], $this->statuses($json), $body);
        $this->assertNotEmpty($json['results'][0]['errors'][0]['detail']);
        $this->assertSame([1], $this->tags(4));
    }

    #[Test]
    public function removes_a_parent_tag_with_its_children(): void
    {
        [, $json, $body] = $this->runAction('discussions', 'removeTags', [1], self::ADMIN, ['tags' => [1]]);

        $this->assertSame([1 => 200], $this->statuses($json), $body);
        $this->assertSame([], $this->tags(1));
    }

    #[Test]
    public function keeps_tags_the_actor_cannot_see_when_replacing(): void
    {
        [, $json, $body] = $this->runAction('discussions', 'replaceTags', [2, 3], params: ['tags' => [1]]);

        $this->assertSame([2 => 200, 3 => 200], $this->statuses($json), $body);
        $this->assertSame([1, 4], $this->tags(2));
        $this->assertSame([1], $this->tags(3));
    }

    #[Test]
    public function a_moderator_of_one_tag_changes_that_tag_only(): void
    {
        $this->grant('bulkActions.use');
        $this->prepareDatabase([
            Tag::class => [['id' => 6, 'name' => 'Club', 'slug' => 'club', 'position' => 2, 'parent_id' => null, 'is_restricted' => 1]],
            Discussion::class => [['id' => 6, 'title' => 'Club', 'created_at' => '2026-12-01 00:00:00', 'user_id' => self::OTHER, 'first_post_id' => 6, 'comment_count' => 1]],
            Post::class => [['id' => 6, 'number' => 1, 'discussion_id' => 6, 'created_at' => '2026-12-01 00:00:00', 'user_id' => self::OTHER, 'type' => 'comment', 'content' => '<t><p>Hi</p></t>']],
            'discussion_tag' => [['discussion_id' => 6, 'tag_id' => 6]],
        ]);
        $this->grant('tag6.viewForum', Group::MEMBER_ID);
        $this->grant('tag6.discussion.lock', Group::MEMBER_ID);

        [, $json, $body] = $this->runAction('discussions', 'lock', [6, 3], self::MEMBER);

        $this->assertSame([6 => 200, 3 => 403], $this->statuses($json), $body);
        $this->assertSame([6], Discussion::where('is_locked', true)->pluck('id')->all());
    }
}
