<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions\Extend;

use Flarum\Extend\ExtenderInterface;
use Flarum\Extension\Extension;
use Flarum\Foundation\ContainerUtil;
use Illuminate\Contracts\Container\Container;

class BulkActions implements ExtenderInterface
{
    private array $actions = [];

    public function action(string $type, string $name, callable|string $handler): self
    {
        $this->actions[$type][$name] = $handler;

        return $this;
    }

    public function extend(Container $container, ?Extension $extension = null): void
    {
        $container->extend('datlechin-bulk-actions.actions', function (array $actions) use ($container): array {
            foreach ($this->actions as $type => $handlers) {
                foreach ($handlers as $name => $handler) {
                    $actions[$type][$name] = ContainerUtil::wrapCallback($handler, $container);
                }
            }

            return $actions;
        });
    }
}
