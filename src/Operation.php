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

final readonly class Operation
{
    private function __construct(
        public bool $deletes = false,
        public array $attributes = [],
        public array $relationships = [],
        public ?string $include = null,
    ) {
    }

    public static function update(array $attributes = [], array $relationships = [], ?string $include = null): self
    {
        return new self(attributes: $attributes, relationships: $relationships, include: $include);
    }

    public static function delete(): self
    {
        return new self(deletes: true);
    }
}
