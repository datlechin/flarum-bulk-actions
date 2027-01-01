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

use Flarum\Foundation\AbstractServiceProvider;

class BulkActionsServiceProvider extends AbstractServiceProvider
{
    public function register(): void
    {
        $this->container->singleton('datlechin-bulk-actions.actions', fn (): array => []);

        $this->container->when(BulkActionRunner::class)
            ->needs('$actions')
            ->give(fn (): array => $this->container->make('datlechin-bulk-actions.actions'));
    }
}
