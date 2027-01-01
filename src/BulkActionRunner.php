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

use Flarum\Api\Client;
use Flarum\Api\JsonApi;
use Flarum\Api\Resource\AbstractDatabaseResource;
use Flarum\Http\Exception\RouteNotFoundException;
use Flarum\Http\RequestUtil;
use Psr\Http\Message\ServerRequestInterface;
use Tobyz\JsonApiServer\Exception\ResourceNotFoundException;

class BulkActionRunner
{
    public function __construct(
        protected JsonApi $api,
        protected Client $client,
        protected array $actions,
    ) {
    }

    public function run(ServerRequestInterface $request, string $type, string $action, array $ids, array $params): array
    {
        $handler = $this->actions[$type][$action] ?? throw new RouteNotFoundException();
        $actor = RequestUtil::getActor($request);
        $models = $this->modelClass($type)::query()->whereVisibleTo($actor)->findMany($ids)->keyBy(fn ($model): string => (string) $model->getKey());

        $results = [];

        foreach ($ids as $id) {
            $model = $models->get($id);

            if (! $model) {
                $results[] = ['id' => $id, 'errors' => [['status' => '404', 'code' => 'not_found']]];

                continue;
            }

            $operation = $handler($model, $actor, $params);

            $results[] = ['id' => $id, ...($operation ? $this->send($request, $type, $id, $operation) : ['document' => null])];
        }

        return $results;
    }

    // A request of its own per item, as JsonApi::process() skips the endpoint's permission checks.
    protected function send(ServerRequestInterface $request, string $type, string $id, Operation $operation): array
    {
        $client = $this->client->withParentRequest($request);

        $response = $operation->deletes ? $client->delete("/$type/$id") : $client
            ->withQueryParams(array_filter(['include' => $operation->include]))
            ->withBody(['data' => array_filter([
                'type' => $type,
                'id' => $id,
                'attributes' => $operation->attributes,
                'relationships' => $operation->relationships,
            ])])
            ->patch("/$type/$id");

        $document = json_decode((string) $response->getBody(), true);

        if ($response->getStatusCode() >= 400) {
            return ['errors' => $document['errors'] ?? [['status' => (string) $response->getStatusCode(), 'code' => 'unknown']]];
        }

        return ['document' => $document];
    }

    protected function modelClass(string $type): string
    {
        try {
            $resource = $this->api->getResource($type);
        } catch (ResourceNotFoundException) {
            throw new RouteNotFoundException();
        }

        return $resource instanceof AbstractDatabaseResource ? $resource->model() : throw new RouteNotFoundException();
    }
}
