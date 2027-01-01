import app from 'flarum/forum/app';
import Component from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import type Mithril from 'mithril';

export default class BulkActionProgress extends Component {
  protected warnBeforeLeaving = (e: BeforeUnloadEvent) => e.preventDefault();

  oncreate(vnode: Mithril.VnodeDOM<{}, this>) {
    super.oncreate(vnode);

    window.addEventListener('beforeunload', this.warnBeforeLeaving);
  }

  onremove(vnode: Mithril.VnodeDOM<{}, this>) {
    super.onremove(vnode);

    window.removeEventListener('beforeunload', this.warnBeforeLeaving);
  }

  view() {
    const { done, total } = app.bulkActions.progress!;

    return (
      <div className="BulkActionBar-progress">
        <LoadingIndicator display="inline" size="small" />
        <span role="status">{app.translator.trans('datlechin-bulk-actions.forum.bar.progress_text', { done, total })}</span>
        <Button className="Button Button--link" onclick={() => app.bulkActions.requestStop()} disabled={app.bulkActions.stopping}>
          {app.translator.trans('datlechin-bulk-actions.forum.bar.stop_button')}
        </Button>
      </div>
    );
  }
}
