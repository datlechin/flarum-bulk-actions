<?php

/*
 * This file is part of datlechin/flarum-bulk-actions.
 *
 * Copyright (c) 2027 Ngo Quoc Dat.
 *
 * For the full copyright and license information, please view the LICENSE.md
 * file that was distributed with this source code.
 */

namespace Datlechin\BulkActions\Api;

use Datlechin\BulkActions\BulkActionRunner;
use Flarum\Http\RequestUtil;
use Illuminate\Contracts\Validation\Factory;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;

class RunBulkActionController implements RequestHandlerInterface
{
    public const int MAX_ITEMS = 50;

    public function __construct(
        protected BulkActionRunner $runner,
        protected Factory $validator,
    ) {
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $actor = RequestUtil::getActor($request);
        $actor->assertRegistered();
        $actor->assertCan('bulkActions.use');

        $data = $this->validator->make((array) $request->getParsedBody(), [
            'ids' => ['required', 'array', 'list', 'max:'.self::MAX_ITEMS],
            'ids.*' => ['required', 'integer', 'min:1', 'distinct'],
            'params' => ['array'],
        ])->validate();

        $route = $request->getAttribute('routeParameters');

        return new JsonResponse([
            'results' => $this->runner->run($request, $route['type'], $route['action'], array_map(strval(...), $data['ids']), $data['params'] ?? []),
        ]);
    }
}
