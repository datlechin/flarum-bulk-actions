import app from 'flarum/forum/app';
import Component from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import OverflowingList from 'flarum/common/components/OverflowingList';
import type Mithril from 'mithril';
import BulkActionControls from '../utils/BulkActionControls';
import BulkActionProgress from './BulkActionProgress';

export default class BulkActionBar extends Component {
  view() {
    const state = app.bulkActions;
    const loaded = state.loaded();

    if (!state.type || (!state.count() && !loaded.length && !state.progress)) return null;

    return (
      <section className="BulkActionBar" aria-label={app.translator.trans('datlechin-bulk-actions.forum.bar.label')}>
        {state.progress ? <BulkActionProgress /> : this.selectionView(loaded.filter((model) => !state.isSelected(model)).length, loaded.length)}
      </section>
    );
  }

  selectionView(unselected: number, loaded: number): Mithril.Children {
    const state = app.bulkActions;
    const count = state.count();
    const actions = count ? BulkActionControls.controls(state.type!, state.models()).toArray() : [];

    return [
      <div className="BulkActionBar-summary">
        <Button className="Button Button--link BulkActionBar-count" disabled={!count} onclick={() => state.showSelected()}>
          <span role="status">{app.translator.trans('datlechin-bulk-actions.forum.bar.selected_button', { count })}</span>
        </Button>
        {!!unselected && (
          <Button className="Button Button--link BulkActionBar-selectAll" onclick={() => state.selectAll()}>
            {app.translator.trans('datlechin-bulk-actions.forum.bar.select_all_button', { count: loaded })}
          </Button>
        )}
      </div>,
      <div className="BulkActionBar-actions">
        {/* It measures its items once, so a different set needs a new one. */}
        {[<OverflowingList key={this.actionsKey(actions)} items={actions} />]}
      </div>,
      <Button
        className="Button Button--icon Button--link BulkActionBar-close"
        icon="fas fa-times"
        aria-label={app.translator.trans('datlechin-bulk-actions.forum.bar.close_button')}
        onclick={() => state.stop()}
      />,
    ];
  }

  protected actionsKey(actions: any[]): string {
    const models = app.bulkActions.models();

    return actions
      .map((item) => {
        const applicable = item.attrs?.action ? models.filter(item.attrs.action.appliesTo).length : models.length;

        return item.itemName + (applicable < models.length ? `${applicable}/${models.length}`.length : '');
      })
      .join();
  }
}
