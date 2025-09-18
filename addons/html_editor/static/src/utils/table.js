import { closestElement } from "./dom_traversal";

/**
 * Get the index of the given table row/cell.
 *
 * @private
 * @param {HTMLTableRowElement|HTMLTableCellElement} trOrTd
 * @returns {number}
 */
export function getRowIndex(trOrTd) {
    const tr = closestElement(trOrTd, "tr");
    return tr.rowIndex;
}

/**
 * Get the index of the given table cell.
 *
 * @private
 * @param {HTMLTableCellElement} td
 * @returns {number}
 */
export function getColumnIndex(td) {
    return td.cellIndex;
}

/**
 * Get all the cells of given table
 * (excluding nested table cells).
 *
 * @param {HTMLTableElement} table
 * @returns {Array<HTMLTableCellElement>}
 */
export function getTableCells(table) {
    return [...table.querySelectorAll("td, th")].filter(
        (cell) => closestElement(cell, "table") === table
    );
}

/**
 * Analyzes selected table cells to determine if they can be merged and which
 * merge direction(s) (rowspan or colspan) are applicable.
 *
 * @param {Document} editableDocument
 * @returns {[false, false] | [Array<HTMLTableCellElement>, "rowspan" | "colspan"]}
 *   - [false, false] if merging is not possible (only one cell selected or are already merged),
 *   - Otherwise, returns the selected cells and applicable span(s).
 */
export function getSelectedCellsMergeInfo(editableDocument) {
    const selectedTds = Array.from(editableDocument.querySelectorAll(".o_selected_td"));
    const firstTd = selectedTds[0];
    const lastTd = selectedTds[selectedTds.length - 1];
    if (
        selectedTds.length <= 1 ||
        closestElement(firstTd, "table") !== closestElement(lastTd, "table")
    ) {
        return [false, false];
    }

    const referenceRowIndex = getRowIndex(firstTd);
    const referenceColIndex = getColumnIndex(firstTd);

    // All in same row + none has rowspan > 1
    if (selectedTds.every((td) => getRowIndex(td) === referenceRowIndex && td.rowSpan === 1)) {
        return [selectedTds, "colSpan"];
    }

    // All in same column + none has colspan > 1
    if (selectedTds.every((td) => getColumnIndex(td) === referenceColIndex && td.colSpan === 1)) {
        return [selectedTds, "rowSpan"];
    }

    return [false, false];
}
