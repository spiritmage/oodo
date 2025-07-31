import { patch } from "@web/core/utils/patch";
import { PosCategory } from "@point_of_sale/../tests/unit/data/pos_category.data";

patch(PosCategory.prototype, {
    _load_pos_data_fields() {
        return [...super._load_pos_data_fields(), "course_id"];
    },
});

const courseMapping = {
    1: 1,
    2: 2,
};

PosCategory._records = PosCategory._records.map((record) => {
    const courseId = courseMapping[record.id];
    return courseId ? { ...record, course_id: courseId } : { ...record, course_id: false };
});
