import type BulkActionsState from '../forum/states/BulkActionsState';

declare module 'flarum/forum/ForumApplication' {
  export default interface ForumApplication {
    bulkActions: BulkActionsState;
  }
}

declare module 'flarum/common/models/Discussion' {
  export default interface Discussion {
    isLocked(): boolean;
    canLock(): boolean;
    isSticky(): boolean;
    canSticky(): boolean;
    canTag(): boolean;
  }
}

declare module 'flarum/common/models/Post' {
  export default interface Post {
    isApproved(): boolean;
    canApprove(): boolean;
  }
}
