import Component from 'flarum/common/Component';
import type Mithril from 'mithril';
export default class BulkActionProgress extends Component {
    protected warnBeforeLeaving: (e: BeforeUnloadEvent) => void;
    oncreate(vnode: Mithril.VnodeDOM<{}, this>): void;
    onremove(vnode: Mithril.VnodeDOM<{}, this>): void;
    view(): JSX.Element;
}
