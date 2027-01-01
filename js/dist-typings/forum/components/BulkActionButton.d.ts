import Component, { type ComponentAttrs } from 'flarum/common/Component';
import type Mithril from 'mithril';
import type { BulkModel } from '../states/BulkActionsState';
import type { BulkAction } from '../utils/actions';
export interface IBulkActionButtonAttrs extends ComponentAttrs {
    action: BulkAction<any>;
    models: BulkModel[];
    icon: string;
    onclick?: (models: any[]) => void;
}
export default class BulkActionButton extends Component<IBulkActionButtonAttrs> {
    view(vnode: Mithril.Vnode<IBulkActionButtonAttrs, this>): JSX.Element;
}
