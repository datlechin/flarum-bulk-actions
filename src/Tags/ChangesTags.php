<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions\Tags;

use Datlechin\BulkActions\Operation;
use Flarum\Discussion\Discussion;
use Flarum\Tags\Tag;
use Flarum\User\User;
use Illuminate\Database\Eloquent\Collection;

abstract class ChangesTags
{
    abstract protected function change(Collection $current, Collection $chosen): Collection;

    public function __invoke(Discussion $discussion, User $actor, array $params): ?Operation
    {
        $ids = array_filter((array) ($params['tags'] ?? []), is_numeric(...));

        $current = Tag::query()->whereVisibleTo($actor)->whereRelation('discussions', 'discussions.id', $discussion->id)->get();
        $tags = $this->change($current, Tag::query()->whereVisibleTo($actor)->findMany($ids));

        if ($tags->modelKeys() == $current->modelKeys()) {
            return null;
        }

        return Operation::update(
            relationships: ['tags' => ['data' => array_map(fn (int $id): array => ['type' => 'tags', 'id' => (string) $id], $tags->modelKeys())]],
            include: 'tags',
        );
    }
}
