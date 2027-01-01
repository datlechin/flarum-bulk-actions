<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions\Tests\unit;

use Datlechin\BulkActions\Tags\RemoveTags;
use Flarum\Tags\Tag;
use Flarum\Testing\unit\TestCase;
use Illuminate\Database\Eloquent\Collection;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;

class RemoveTagsTest extends TestCase
{
    public static function removals(): array
    {
        return [
            'a child stays out of its parent\'s way' => [[2], [1, 3]],
            'a parent takes its children with it' => [[1], [3]],
            'a tag the discussion doesn\'t have' => [[9], [1, 2, 3]],
        ];
    }

    #[Test]
    #[DataProvider('removals')]
    public function removes(array $chosen, array $left): void
    {
        $remove = new class extends RemoveTags {
            public function change(Collection $current, Collection $chosen): Collection
            {
                return parent::change($current, $chosen);
            }
        };

        $current = new Collection([$this->tag(1), $this->tag(2, 1), $this->tag(3)]);

        $this->assertSame($left, $remove->change($current, new Collection(array_map($this->tag(...), $chosen)))->pluck('id')->all());
    }

    private function tag(int $id, ?int $parentId = null): Tag
    {
        return (new Tag())->forceFill(['id' => $id, 'parent_id' => $parentId]);
    }
}
