/**
 * # Cocoon/Source/Protocol/Reverse/Workspace/State/WorkspaceMirrors.ts: WorkspaceMirrors.
 *
 * @module Protocol/Reverse/Workspace/State/WorkspaceMirrors
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import type ReverseWorkspaceMirror from "../../Contract/Interface/ReverseWorkspaceMirror.js";

const WorkspaceMirrors = new WeakMap<ReverseState, ReverseWorkspaceMirror>();

export default WorkspaceMirrors;
