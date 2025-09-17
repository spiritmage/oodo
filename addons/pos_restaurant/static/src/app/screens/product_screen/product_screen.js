import { onWillDestroy } from "@odoo/owl";
import { SWITCHSIGN, DECIMAL } from "@point_of_sale/app/components/numpad/numpad";
import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";
import { useBus } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { useTrackedAsync } from "@point_of_sale/app/hooks/hooks";
import { _t } from "@web/core/l10n/translation";

patch(ProductScreen.prototype, {
    /**
     * @override
     */
    setup() {
        super.setup(...arguments);
        this.state.tableBuffer = "";
        this.state.isValidBuffer = true;
        this.doSubmitOrder = useTrackedAsync(() => this.pos.submitOrder());
        useBus(this.numberBuffer, "buffer-update", ({ detail: value }) => {
            this.checkIsValid(value);
        });

        onWillDestroy(() => {
            this.pos.numpadMode = "quantity";
        });
    },
    get nbrOfChanges() {
        return this.pos.getOrderChanges().nbrOfChanges;
    },
    get swapButton() {
        return this.pos.config.module_pos_restaurant && this.pos.config.preparationCategories.size;
    },
    get displayCategoryCount() {
        return this.pos.categoryCount.slice(0, 3);
    },
    get primaryReviewButton() {
        return (
            this.pos.config.module_pos_restaurant &&
            ((!this.pos.getOrder().isEmpty() && !this.primaryOrderButton) ||
                this.pos.getOrder().isDirectSale)
        );
    },
    get primaryOrderButton() {
        return (
            this.pos.getOrderChanges().nbrOfChanges !== 0 && this.pos.config.module_pos_restaurant
        );
    },
    getNumpadButtons() {
        let buttons = super.getNumpadButtons();
        if (this.pos.numpadMode === "table") {
            const toDisable = ["quantity", "discount", "price", SWITCHSIGN.value, DECIMAL.value];
            buttons = buttons.map((button) => ({
                ...button,
                class: `
                    ${button.class}
                    ${toDisable.includes(button.value) ? "disabled" : ""}
                `,
            }));
        }
        return buttons;
    },
    onNumpadClick(buttonValue) {
        super.onNumpadClick(buttonValue);
    },
    setTable() {
        this.pos.numpadMode = "table";
        this.numberBuffer.reset();
    },
    assignOrder() {
        if (this.state.isValidBuffer) {
            this.pos.searchOrder(this.state.tableBuffer);
            this.numberBuffer.reset();
            this.pos.numpadMode = "quantity";
        }
    },
    checkIsValid(buffer) {
        this.state.tableBuffer = buffer;
        const res = this.pos.findTable(buffer);
        this.state.isValidBuffer = Boolean(res);
    },
    _getProductCourseInfo(product) {
        const order = this.pos.getOrder();
        const productCategoryIds = product.parentPosCategIds || [];

        return {
            existingCourseForProduct: order.getExistingCourseForCategories(productCategoryIds),
            matchingPosCourse: order
                .getDefaultCourse()
                .find((course) => course.matchesCategories(productCategoryIds)),
        };
    },
    async assignDefaultCourseToLines(nextCourseIndex, genericCourseName) {
        const order = this.pos.getOrder();
        if (!order.lines.length || order.hasCourses()) {
            return;
        }

        const firstLineCategoryIds = order.lines[0]?.product_id?.parentPosCategIds || [];
        const matchingDefaultCourse = order
            .getDefaultCourse()
            .find((course) => course.matchesCategories(firstLineCategoryIds));

        if (!matchingDefaultCourse) {
            const otherCourse = this.pos.models["restaurant.order.course"].create({
                order_id: order,
                index: nextCourseIndex,
                name: genericCourseName,
            });

            order.lines.forEach((line) => (line.course_id = otherCourse));
        }
    },
    async _determineCourse(matchingPosCourse, nextCourseIndex, genericCourseName) {
        const order = this.pos.getOrder();

        if (matchingPosCourse) {
            const course = order.findExistingCourse({ name: matchingPosCourse.name });
            if (course) {
                return course;
            }

            const existingCourseWithSameIndex = order.findExistingCourse({
                index: matchingPosCourse.normalizedSequence,
            });
            return this.pos.models["restaurant.order.course"].create({
                order_id: order,
                index: existingCourseWithSameIndex
                    ? order.getNextCourseIndex()
                    : matchingPosCourse.normalizedSequence,
                name: matchingPosCourse.name,
            });
        }

        if (!order.isSelectedCourseDefault()) {
            return order.getSelectedCourse();
        }

        const course = order.findExistingCourse({ name: genericCourseName });
        if (course) {
            return course;
        }

        const existingCourseWithSameIndex = order.findExistingCourse({
            index: nextCourseIndex,
        });
        return this.pos.models["restaurant.order.course"].create({
            order_id: order,
            index: existingCourseWithSameIndex ? order.getNextCourseIndex() : nextCourseIndex,
            name: existingCourseWithSameIndex
                ? _t("Course ") + order.getNextCourseIndex()
                : genericCourseName,
        });
    },
    async _handleCourseSelection(product) {
        const order = this.pos.getOrder();
        const defaultCourse = order.getDefaultCourse();
        const { existingCourseForProduct, matchingPosCourse } = this._getProductCourseInfo(product);

        const selectedCourse = order.getSelectedCourse();

        let createdCourse = null;

        if (!matchingPosCourse && !order.isSelectedCourseDefault()) {
            order.selectCourse(selectedCourse);
            return null;
        }

        if (existingCourseForProduct) {
            order.selectCourse(existingCourseForProduct);
            return null;
        }

        if (matchingPosCourse || order.hasCourses()) {
            const nextCourseIndex =
                Math.max(...defaultCourse.map((course) => course.normalizedSequence), 0) + 1;
            const genericCourseName = _t("Course ") + nextCourseIndex;

            await this.assignDefaultCourseToLines(nextCourseIndex, genericCourseName);

            createdCourse = await this._determineCourse(
                matchingPosCourse,
                nextCourseIndex,
                genericCourseName
            );
            order.selectCourse(createdCourse);
        }

        return createdCourse;
    },
    async addProductToOrder(product) {
        const config = this.pos.config;
        const order = this.pos.getOrder();

        if (
            !config.module_pos_restaurant ||
            !config.use_course_allocation ||
            !order.getDefaultCourse().length
        ) {
            return await super.addProductToOrder(product);
        }

        const createdCourse = await this._handleCourseSelection(product);

        order.recomputeOrderData();

        const initialLineCount = order.getOrderlines().length;

        await super.addProductToOrder(product);

        const finalLineCount = order.getOrderlines().length;

        if (createdCourse && finalLineCount === initialLineCount) {
            createdCourse.delete();
        }
    },
});
