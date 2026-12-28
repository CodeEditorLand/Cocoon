/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Notebook/Route/CommentsLfAuthNotebookRequestRoutes.ts: CommentsLfAuthNotebookRequestRoutes.
 *
 * @module Protocol/Reverse/Comments/Notebook/Route/CommentsLfAuthNotebookRequestRoutes
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import CommentsLfAuthKernelCellsRoute from "../Function/CommentsLfAuthKernelCellsRoute.js";

import CommentsLfAuthSearchInNotebooksRoute from "../Function/CommentsLfAuthSearchInNotebooksRoute.js";

/** Notebook search/execution reverse request routes. */

const CommentsLfAuthNotebookRequestRoutes: Record<string, ReverseRoute> = {

	ExtHostNotebook$searchInNotebooks: CommentsLfAuthSearchInNotebooksRoute(),

	ExtHostNotebookKernels$cancelCells:
		CommentsLfAuthKernelCellsRoute("$cancelCells"),

	ExtHostNotebookKernels$executeCells:
		CommentsLfAuthKernelCellsRoute("$executeCells"),
};

// Workbench caller spellings and Sky aliases.

CommentsLfAuthNotebookRequestRoutes["$searchInNotebooks"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebook$searchInNotebooks"]!;

CommentsLfAuthNotebookRequestRoutes["notebook.searchInNotebooks"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebook$searchInNotebooks"]!;

CommentsLfAuthNotebookRequestRoutes["$executeCells"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebookKernels$executeCells"]!;

CommentsLfAuthNotebookRequestRoutes["$cancelCells"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebookKernels$cancelCells"]!;

CommentsLfAuthNotebookRequestRoutes["notebook.executeCells"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebookKernels$executeCells"]!;

CommentsLfAuthNotebookRequestRoutes["notebook.cancelCells"] =
	CommentsLfAuthNotebookRequestRoutes["ExtHostNotebookKernels$cancelCells"]!;

export default CommentsLfAuthNotebookRequestRoutes;
