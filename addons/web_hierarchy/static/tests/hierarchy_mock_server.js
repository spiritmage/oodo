import { onRpc } from "@web/../tests/web_test_helpers";

onRpc("hierarchy_read", function hierarchyRead({ model, args, kwargs }) {
    const [domain, specification, parentFieldName, childFieldName, order] = args;
    kwargs.order = order;
    if (!(parentFieldName in specification)) {
        specification[parentFieldName] = { fields: { display_name: {} } };
    }
    const result = this.env[model].web_search_read(domain, specification, kwargs);
    let focusedRecordId = false;
    let fetchChildIdsForAllRecords = false;
    if (!result.length) {
        return [];
    }
    const records = result.records;
    if (result.length === 1) {
        const record = records[0];
        let domain = [
            [parentFieldName, "=", record.id],
            ["id", "!=", record.id],
        ];
        if (record[parentFieldName]) {
            focusedRecordId = record.id;
            const parentResId = record[parentFieldName].id;
            domain = [
                ["id", "!=", record.id],
                "|",
                ["id", "=", parentResId],
                [parentFieldName, "in", [parentResId, record.id]],
            ];
        }
        records.push(
            ...(this.env[model].web_search_read(domain, specification, kwargs)?.records || [])
        );
    } else {
        fetchChildIdsForAllRecords = true;
    }
    const childrenIdsPerRecordId = {};
    if (!childFieldName) {
        const parentResIds = [];
        for (const rec of records) {
            if (rec[parentFieldName]) {
                parentResIds.push(rec[parentFieldName].id);
            }
        }
        const recordIds = records.map((rec) => rec.id);
        const groups = this.env[model].formatted_read_group({
            ...kwargs,
            domain: [
                [
                    parentFieldName,
                    "in",
                    fetchChildIdsForAllRecords
                        ? recordIds
                        : recordIds.filter((id) => !parentResIds.includes(id)),
                ],
            ],
            groupby: [parentFieldName],
            aggregates: ["id:array_agg"],
        });
        for (const group of groups) {
            childrenIdsPerRecordId[group[parentFieldName][0]] = group["id:array_agg"];
        }
    }
    if (focusedRecordId || Object.keys(childrenIdsPerRecordId).length) {
        for (const record of records) {
            if (record.id in childrenIdsPerRecordId) {
                record.__child_ids__ = childrenIdsPerRecordId[record.id];
            }
            if (record.id === focusedRecordId) {
                record.__focus__ = true;
            }
        }
    }
    return records;
});

onRpc("cycles_in_hierarchy_read", function findCyclesInHierarchy({ model, args, kwargs }) {
    const [, parentField, order] = args;
    kwargs.order = order;
    const result = this.env[model].search([], order);
    const records = result._records || [];

    // Build parent map: {id: parent_id}
    const parentMap = { null: null };
    for (const record of records) {
        parentMap[record.id] =
            record[parentField] && record[parentField] !== false ? record[parentField] : null;
    }

    const visited = new Set();
    const inCycle = new Set();

    for (const record of records) {
        const recordId = record.id;
        if (visited.has(recordId)) {
            continue;
        }

        // Floyd's Tortoise and Hare
        let slow = recordId;
        let fast = recordId;
        const firstIteration = true;
        while (firstIteration) {
            slow = parentMap[slow];
            fast = parentMap[parentMap[fast]];
            if (slow == null || fast == null) {
                break;
            }
            if (slow === fast || inCycle.has(slow) || inCycle.has(fast)) {
                // Found a cycle, mark all nodes in the cycle
                let cycleNode = recordId;
                while (!inCycle.has(cycleNode)) {
                    inCycle.add(cycleNode);
                    visited.add(cycleNode);
                    cycleNode = parentMap[cycleNode];
                }
                break;
            }
        }
        // Mark the current traversal as visited
        let current = recordId;
        while (current != null && !visited.has(current)) {
            visited.add(current);
            current = parentMap[current];
        }
    }
    // Return records that are part of a cycle
    return records.filter((r) => inCycle.has(r.id));
});
