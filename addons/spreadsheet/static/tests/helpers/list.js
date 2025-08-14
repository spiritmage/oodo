import { waitForDataLoaded } from "@spreadsheet/helpers/model";
import { generateListDefinition } from "@spreadsheet/../tests/helpers/data";
import { createModelWithDataSource } from "@spreadsheet/../tests/helpers/model";

/**
 * @typedef {import("@spreadsheet/o_spreadsheet/o_spreadsheet").Model} Model
 */

/**
 * Insert a list in a spreadsheet model.
 *
 * @param {Model} model
 * @param {Object} params
 * @param {string} params.model
 * @param {Array<string>} params.columns
 * @param {number} [params.linesNumber]
 * @param {[number, number]} [params.position]
 * @param {string} [params.sheetId]
 * @param {{name: string, asc: boolean}[]} [params.orderBy]
 */
export function insertListInSpreadsheet(model, params) {
<<<<<<< 10d8292f14d3b444e60dc755cd809619c67bd53a
    const { definition, columns } = generateListDefinition(
        params.model,
        params.columns,
        params.actionXmlId
    );
||||||| 24a3351cadcc04b304c1709c7cc9f7b20657be41
    const { definition, columns } = generateListDefinition(params.model, params.columns);
=======
    const { definition, columns } = generateListDefinition(
        params.model,
        params.columns,
        params.orderBy
    );
>>>>>>> f10f1ede4d2bf0d92bf229c5fda8307baee038aa
    const [col, row] = params.position || [0, 0];

    model.dispatch("INSERT_ODOO_LIST", {
        sheetId: params.sheetId || model.getters.getActiveSheetId(),
        definition,
        linesNumber: params.linesNumber || 10,
        columns,
        id: model.getters.getNextListId(),
        col,
        row,
    });
}

/**
 *
 * @param {Object} params
 * @param {string} [params.model]
 * @param {Array<string>} [params.columns]
 * @param {Object} [params.serverData]
 * @param {function} [params.mockRPC]
 * @param {number} [params.linesNumber]
 * @param {[number, number]} [params.position]
 * @param {string} [params.sheetId]
 * @param {object} [params.modelConfig]
 * @param {{name: string, asc: boolean}[]} [params.orderBy]
 *
 * @returns { Promise<{ model: OdooSpreadsheetModel, env: Object }>}
 */
export async function createSpreadsheetWithList(params = {}) {
    const { model, env } = await createModelWithDataSource({
        mockRPC: params.mockRPC,
        serverData: params.serverData,
        modelConfig: params.modelConfig,
    });

    insertListInSpreadsheet(model, {
        columns: params.columns || ["foo", "bar", "date", "product_id"],
        model: params.model || "partner",
        linesNumber: params.linesNumber,
        position: params.position,
        sheetId: params.sheetId,
        orderBy: params.orderBy,
    });

    await waitForDataLoaded(model);
    return { model, env };
}
