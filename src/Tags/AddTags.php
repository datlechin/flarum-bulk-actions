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

use Illuminate\Database\Eloquent\Collection;

class AddTags extends ChangesTags
{
    protected function change(Collection $current, Collection $chosen): Collection
    {
        return $current->merge($chosen);
    }
}
