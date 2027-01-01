import Component from 'flarum/common/Component';
import type Mithril from 'mithril';
export default class BulkActionBar extends Component {
    view(): JSX.Element | null;
    selectionView(unselected: number, loaded: number): Mithril.Children;
    protected actionsKey(actions: any[]): string;
}
