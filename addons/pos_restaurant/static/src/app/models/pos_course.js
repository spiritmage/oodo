import { registry } from "@web/core/registry";
import { Base } from "@point_of_sale/app/models/related_models";

export class PosCourse extends Base {
    static pythonModel = "pos.course";

    static _normalizedSequences = new Map();

    get categoryIds() {
        return this.category_ids.map((category) => category.id);
    }

    get normalizedSequence() {
        const availableCategIds =
            this.models["pos.config"]
                .getFirst()
                .iface_available_categ_ids?.map((categ) => categ.id) || [];

        const availableCourses = this.models["pos.course"].filter((course) =>
            course.categoryIds.some((catId) => availableCategIds.includes(catId))
        );

        const cacheKey = availableCourses
            .map((c) => c.id)
            .sort()
            .join("-");

        if (!PosCourse._normalizedSequences.has(cacheKey)) {
            const sortedCourses = [...availableCourses].sort((a, b) => a.sequence - b.sequence);

            const normalizedMap = new Map();
            sortedCourses.forEach((course, index) => {
                normalizedMap.set(course.id, index + 1);
            });
            PosCourse._normalizedSequences.set(cacheKey, normalizedMap);
        }

        return PosCourse._normalizedSequences.get(cacheKey).get(this.id);
    }

    matchesCategories(categoryIds) {
        return this.categoryIds.some((catId) => categoryIds.includes(catId));
    }
}

registry.category("pos_available_models").add(PosCourse.pythonModel, PosCourse);
