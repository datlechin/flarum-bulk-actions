import app from 'flarum/forum/app';
import Button from 'flarum/common/components/Button';
import Discussion from 'flarum/common/models/Discussion';
import extractText from 'flarum/common/utils/extractText';
import haptic from 'flarum/common/utils/haptic';
import type Post from 'flarum/common/models/Post';
import type { AlertIdentifier } from 'flarum/common/states/AlertManagerState';
import type { ApiPayloadSingle } from 'flarum/common/Store';
import type Mithril from 'mithril';
import type { BulkAction } from '../utils/actions';

export type BulkType = 'discussions' | 'posts';
export type BulkModel = Discussion | Post;
export type BulkParams = Record<string, unknown>;

interface BulkResult {
  id: string;
  document?: ApiPayloadSingle | null;
  errors?: { status: string; detail?: string }[];
}

interface Source {
  type: BulkType;
  items: () => BulkModel[];
  onScreen: () => boolean;
}

export default class BulkActionsState {
  static CHUNK_SIZE = 20;

  type: BulkType | null = null;
  progress: { done: number; total: number } | null = null;
  stopping = false;

  protected selected = new Map<string, BulkModel>();
  protected errors = new Map<string, string>();
  protected sources: Source[] = [];
  protected anchor: string | null = null;
  protected alert: AlertIdentifier | null = null;

  allowed(): boolean {
    return !!app.session.user && !!app.forum.attribute<boolean>('canUseBulkActions');
  }

  selecting(type: BulkType): boolean {
    return this.type === type;
  }

  isSelected(model: BulkModel): boolean {
    return this.type === model.data.type && this.selected.has(model.id()!);
  }

  models(): BulkModel[] {
    return Array.from(this.selected.values());
  }

  count(): number {
    return this.selected.size;
  }

  errorFor(model: BulkModel): string | undefined {
    return this.errors.get(model.id()!);
  }

  async start(type: BulkType, model?: BulkModel): Promise<void> {
    if (this.progress) return;

    if (this.type !== type && this.count()) {
      const confirmed = await app.confirm({
        title: app.translator.trans('datlechin-bulk-actions.forum.selection.replace_title'),
        message: app.translator.trans(`datlechin-bulk-actions.forum.selection.replace_${this.type}_message`, { count: this.count() }),
        confirmText: app.translator.trans('datlechin-bulk-actions.forum.selection.replace_button'),
      });

      if (!confirmed) return;
    }

    if (this.type !== type) this.stop();

    this.type = type;
    if (model) this.toggle(model, true);

    m.redraw();
  }

  stop(): void {
    if (this.progress) return;

    this.type = null;
    this.clear();
  }

  clear(): void {
    this.selected.clear();
    this.errors.clear();
    this.anchor = null;
  }

  toggle(model: BulkModel, selected: boolean, range = false): void {
    if (this.progress) return;

    (range ? this.rangeTo(model) : [model]).forEach((item) => (selected ? this.selected.set(item.id()!, item) : this.deselect(item)));

    this.anchor = model.id()!;
  }

  selectAll(): void {
    if (this.progress) return;

    this.loaded().forEach((model) => this.selected.set(model.id()!, model));
  }

  addSource(type: BulkType, items: () => BulkModel[], onScreen = () => true): () => void {
    const source = { type, items, onScreen };

    this.sources.push(source);

    return () => {
      this.sources = this.sources.filter((other) => other !== source);
    };
  }

  loaded(): BulkModel[] {
    const models = this.lists((source) => source.onScreen()).flat();

    return Array.from(new Map(models.map((model) => [model.id()!, model])).values());
  }

  countElsewhere(models = this.models()): number {
    const loaded = new Set(this.loaded().map((model) => model.id()));

    return models.filter((model) => !loaded.has(model.id())).length;
  }

  requestStop(): void {
    this.stopping = true;
  }

  async run<M extends BulkModel>(action: BulkAction<M>, models: M[], params: BulkParams = {}): Promise<void> {
    if (this.progress || !models.length) return;

    this.dismissAlert();
    this.errors.clear();
    this.stopping = false;
    this.progress = { done: 0, total: models.length };
    m.redraw();

    const done: M[] = [];
    const failed: M[] = [];

    try {
      for (let start = 0; start < models.length && !this.stopping; start += BulkActionsState.CHUNK_SIZE) {
        const chunk = models.slice(start, start + BulkActionsState.CHUNK_SIZE);
        const results = await this.request(action, chunk, params);

        chunk.forEach((model) => {
          const result = results.get(model.id()!);

          if (!result || result.errors) {
            this.errors.set(model.id()!, this.errorMessage(result));
            failed.push(model);
            return;
          }

          if (result.document) app.store.pushPayload(result.document);
          action.onsuccess?.(model);
          this.deselect(model);
          done.push(model);
        });

        this.progress.done += chunk.length;
        m.redraw();
      }
    } catch {
      // The request has shown its own error. What it didn't reach stays selected.
    } finally {
      this.progress = null;
    }

    this.refreshStream(done);
    this.report(action, done, failed, params);
    m.redraw();
  }

  protected async request<M extends BulkModel>(action: BulkAction<M>, models: M[], params: BulkParams): Promise<Map<string, BulkResult>> {
    const { results } = await app.request<{ results: BulkResult[] }>({
      method: 'POST',
      url: `${app.forum.attribute('apiUrl')}/bulk-actions/${action.type}/${action.name}`,
      body: { ids: models.map((model) => model.id()), params },
    });

    return new Map(results.map((result) => [result.id, result]));
  }

  protected report<M extends BulkModel>(action: BulkAction<M>, done: M[], failed: M[], params: BulkParams): void {
    if (!done.length && !failed.length) return;

    haptic(failed.length ? 'error' : 'success');

    const undo = action.undo?.();
    const controls: Mithril.Children[] = [];

    if (failed.length) {
      controls.push(
        <Button className="Button Button--link" onclick={() => this.showSelected()}>
          {app.translator.trans('datlechin-bulk-actions.forum.result.details_button')}
        </Button>,
        <Button className="Button Button--link" onclick={() => this.run(action, failed, params)}>
          {app.translator.trans('datlechin-bulk-actions.forum.result.retry_button')}
        </Button>
      );
    }

    if (undo && done.length) {
      controls.push(
        <Button className="Button Button--link" onclick={() => this.run({ ...undo, undo: undefined }, done)}>
          {app.translator.trans('datlechin-bulk-actions.forum.result.undo_button')}
        </Button>
      );
    }

    this.alert = app.alerts.show({ type: failed.length ? 'error' : 'success', controls }, [
      !!done.length && action.success(done.length),
      !!done.length && !!failed.length && ' ',
      !!failed.length && app.translator.trans(`datlechin-bulk-actions.forum.result.failed_${action.type}_message`, { count: failed.length }),
    ]);
  }

  showSelected(): void {
    app.modal.show(() => import('../components/SelectedItemsModal'));
  }

  protected dismissAlert(): void {
    if (this.alert !== null) app.alerts.dismiss(this.alert);

    this.alert = null;
  }

  protected deselect(model: BulkModel): void {
    this.selected.delete(model.id()!);
    this.errors.delete(model.id()!);
  }

  protected errorMessage(result?: BulkResult): string {
    const error = result?.errors?.[0];

    if (error?.status === '403') return extractText(app.translator.trans('core.lib.error.permission_denied_message'));
    if (error?.status === '404') return extractText(app.translator.trans('core.lib.error.not_found_message'));
    if (error?.status === '422' && error.detail) return error.detail;

    return extractText(app.translator.trans('core.lib.error.generic_message'));
  }

  // Changing a discussion can add a post to it.
  protected refreshStream(models: BulkModel[]): void {
    const viewed = models.some((model) => model instanceof Discussion && model.exists && app.viewingDiscussion(model));

    if (viewed) app.current.get('stream')?.update().then(m.redraw);
  }

  protected lists(filter: (source: Source) => boolean = () => true): BulkModel[][] {
    return this.sources.filter((source) => source.type === this.type && filter(source)).map((source) => source.items());
  }

  protected rangeTo(model: BulkModel): BulkModel[] {
    for (const list of this.lists()) {
      const ids = list.map((item) => item.id());
      const from = ids.indexOf(this.anchor ?? undefined);
      const to = ids.indexOf(model.id());

      if (from !== -1 && to !== -1) return list.slice(Math.min(from, to), Math.max(from, to) + 1);
    }

    return [model];
  }
}
