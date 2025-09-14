# Part of Odoo. See LICENSE file for full copyright and licensing details.

from collections import defaultdict

from odoo import api, models


class Base(models.AbstractModel):
    _inherit = 'base'

    @api.model
    def hierarchy_read(self, domain, specification, parent_field, child_field=None, order=None):
        if parent_field not in specification:
            specification[parent_field] = {"fields": {"display_name": {}}}
        records = self.search(domain, order=order)
        fetch_child_ids_for_all_records = False
        if not records:
            return []
        elif len(records) == 1:
            domain = [(parent_field, '=', records.id), ('id', '!=', records.id)]
            if records[parent_field]:
                records += records[parent_field]
                domain = [('id', 'not in', records.ids), (parent_field, 'in', records.ids)]
            records += self.search(domain, order=order)
        else:
            fetch_child_ids_for_all_records = True
        children_ids_per_record_id = {}
        if not child_field:
            children_ids_per_record_id = {
                record.id: child_ids
                for record, child_ids in self._read_group(
                    [(parent_field, 'in', records.ids if fetch_child_ids_for_all_records else (records - records[parent_field]).ids)],
                    (parent_field,),
                    ('id:array_agg',),
                    order=order
                )
            }
        result = records.web_read(specification)
        if children_ids_per_record_id:
            for record_data in result:
                if record_data['id'] in children_ids_per_record_id:
                    record_data['__child_ids__'] = children_ids_per_record_id[record_data['id']]
        return result

    @api.model
    def cycles_in_hierarchy_read(self, specification, parent_field, order=None):
        """
        Detect cycles in a parent-child hierarchy using Floyd's Tortoise and Hare algorithm.
        The algorithm works iff each child in the hierarchy has at most one parent.

        :param specification: Dictionary specifying which fields to read (used by `web_read`).
        :type specification: dict

        :param parent_field: Name of the field that defines the parent relationship.
        :type parent_field: str

        :param order: Optional ordering for the search.
        :type order: str or None

        :return: List of records (as dicts) that are part of a cycle in a model.
        :rtype: list[dict]
        """

        records = self.search([], order=order)
        parent_map = defaultdict(
            lambda: None,
            {
                record: record[parent_field] if record[parent_field] else None
                for record in records
            },
        )
        visited = set()
        in_cycle = set()

        for record in records:
            if record in visited:
                continue

            # Floyd's Tortoise and Hare cycle detection
            parent = record
            grand_parent = record

            while True:
                parent = parent_map.get(parent)
                grand_parent = parent_map.get(parent_map.get(grand_parent))
                if parent is None or grand_parent is None:
                    break
                if parent == grand_parent or parent in in_cycle or grand_parent in in_cycle:
                    cycle_node = record
                    while cycle_node not in in_cycle:
                        in_cycle.add(cycle_node)
                        visited.add(cycle_node)
                        cycle_node = parent_map.get(cycle_node)
                    break

            # Mark the current traversal as visited
            current = record
            while current is not None and current not in visited:
                visited.add(current)
                current = parent_map.get(current)
        return records.filtered(lambda r: r in in_cycle).web_read(specification)
