import Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';
import type { AlertIdentifier } from 'flarum/common/states/AlertManagerState';
import type { ApiPayloadSingle } from 'flarum/common/Store';
import type { BulkAction } from '../utils/actions';
export type BulkType = 'discussions' | 'posts';
export type BulkModel = Discussion | Post;
export type BulkParams = Record<string, unknown>;
interface BulkResult {
    id: string;
    document?: ApiPayloadSingle | null;
    errors?: {
        status: string;
        detail?: string;
    }[];
}
interface Source {
    type: BulkType;
    items: () => BulkModel[];
    onScreen: () => boolean;
}
export default class BulkActionsState {
    static CHUNK_SIZE: number;
    type: BulkType | null;
    progress: {
        done: number;
        total: number;
    } | null;
    stopping: boolean;
    protected selected: Map<string, BulkModel>;
    protected errors: Map<string, string>;
    protected sources: Source[];
    protected anchor: string | null;
    protected alert: AlertIdentifier | null;
    allowed(): boolean;
    selecting(type: BulkType): boolean;
    isSelected(model: BulkModel): boolean;
    models(): BulkModel[];
    count(): number;
    errorFor(model: BulkModel): string | undefined;
    start(type: BulkType, model?: BulkModel): Promise<void>;
    stop(): void;
    clear(): void;
    toggle(model: BulkModel, selected: boolean, range?: boolean): void;
    selectAll(): void;
    addSource(type: BulkType, items: () => BulkModel[], onScreen?: () => boolean): () => void;
    loaded(): BulkModel[];
    countElsewhere(models?: BulkModel[]): number;
    requestStop(): void;
    run<M extends BulkModel>(action: BulkAction<M>, models: M[], params?: BulkParams): Promise<void>;
    protected request<M extends BulkModel>(action: BulkAction<M>, models: M[], params: BulkParams): Promise<Map<string, BulkResult>>;
    protected report<M extends BulkModel>(action: BulkAction<M>, done: M[], failed: M[], params: BulkParams): void;
    showSelected(): void;
    protected dismissAlert(): void;
    protected deselect(model: BulkModel): void;
    protected errorMessage(result?: BulkResult): string;
    protected refreshStream(models: BulkModel[]): void;
    protected lists(filter?: (source: Source) => boolean): BulkModel[][];
    protected rangeTo(model: BulkModel): BulkModel[];
}
export {};
