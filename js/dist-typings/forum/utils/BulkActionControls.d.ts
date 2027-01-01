import ItemList from 'flarum/common/utils/ItemList';
import type Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';
import type Mithril from 'mithril';
import type { BulkModel, BulkType } from '../states/BulkActionsState';
import { type BulkAction } from './actions';
declare const BulkActionControls: {
    controls(type: BulkType, models: BulkModel[]): ItemList<Mithril.Children>;
    discussionControls(models: Discussion[]): ItemList<Mithril.Children>;
    postControls(models: Post[]): ItemList<Mithril.Children>;
    deleteAction<M extends BulkModel>(action: BulkAction<M>, models: M[]): Promise<void>;
};
export default BulkActionControls;
