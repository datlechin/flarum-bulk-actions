import type Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';
import type Mithril from 'mithril';
import type { BulkModel, BulkType } from '../states/BulkActionsState';
export interface BulkAction<M extends BulkModel = BulkModel> {
    type: BulkType;
    name: string;
    appliesTo: (model: M) => boolean;
    success: (count: number) => Mithril.Children;
    onsuccess?: (model: M) => void;
    undo?: () => BulkAction<M>;
}
export declare const discussionActions: {
    markAsRead: BulkAction<Discussion>;
    lock: BulkAction<Discussion>;
    unlock: BulkAction<Discussion>;
    sticky: BulkAction<Discussion>;
    unsticky: BulkAction<Discussion>;
    addTags: BulkAction<Discussion>;
    removeTags: BulkAction<Discussion>;
    replaceTags: BulkAction<Discussion>;
    hide: BulkAction<Discussion>;
    restore: BulkAction<Discussion>;
    delete: BulkAction<Discussion>;
};
export declare const postActions: {
    approve: BulkAction<Post>;
    hide: BulkAction<Post>;
    restore: BulkAction<Post>;
    delete: BulkAction<Post>;
};
