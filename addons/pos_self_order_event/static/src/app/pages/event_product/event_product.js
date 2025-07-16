import { Component, onWillUnmount, useState, useRef, onMounted } from "@odoo/owl";
import { ComboStepper } from "@pos_self_order/app/components/combo_stepper/combo_stepper";
import { useSelfOrder } from "@pos_self_order/app/services/self_order_service";
import { useService } from "@web/core/utils/hooks";
import { useScrollShadow } from "@pos_self_order/app/utils/scroll_shadow_hook";
import { isValidEmail } from "@point_of_sale/utils";

export class EventProductPage extends Component {
    static template = "pos_self_order_event.EventProductPage";
    static props = ["eventTemplate"];
    static components = { ComboStepper };

    setup() {
        this.selfOrder = useSelfOrder();
        this.router = useService("router");
        this.notification = useService("notification");

        if (!this.props.eventTemplate) {
            return this.goBack();
        }

        this.state = useState({
            qty: 1,
            showStickyTitle: false,
            selectedStep: this.steps[0],
            ticketQuantities: {},
            globalAnswers: {},
            ticketDetails: {},
            totalPrice: 0,
            selectedSlot: null,
        });

        this.eventNameRef = useRef("eventName");
        this.scrollContainerRef = useRef("scrollContainer");
        this.scrollShadow = useScrollShadow(this.scrollContainerRef);

        onMounted(() => this.initObserver());
        onWillUnmount(() => this.cleanupObserver());
    }

    initObserver() {
        const el = this.eventNameRef.el;
        if (!el) {
            return;
        }
        this.observer = new IntersectionObserver(
            ([entry]) => (this.state.showStickyTitle = !entry.isIntersecting),
            { threshold: 0 }
        );
        this.observer.observe(el);
    }
    cleanupObserver() {
        if (this.observer) {
            this.observer.unobserve(this.eventNameRef.el);
        }
    }

    // Getters

    imageUrl() {
        return this.props.eventTemplate.image_1024
            ? `/web/image?model=event.event&id=${this.props.eventTemplate.id}&field=image_1024`
            : "/pos_self_order_event/static/src/img/placeholder_thumbnail.png";
    }
    get eventName() {
        return this.props.eventTemplate.name;
    }
    get eventTickets() {
        return this.props.eventTemplate.event_ticket_ids;
    }
    get eventQuestions() {
        return this.props.eventTemplate.question_ids || [];
    }
    get globalQuestions() {
        return this.eventQuestions.filter((q) => q.once_per_order);
    }
    get perTicketQuestions() {
        return this.eventQuestions.filter((q) => !q.once_per_order);
    }
    get steps() {
        return this.props.eventTemplate.event_slot_ids.length > 0
            ? [
                  { id: "slot", name: "Slot Selection" },
                  { id: "ticket", name: "Ticket selection" },
                  { id: "info", name: "Fill information" },
              ]
            : [
                  { id: "ticket", name: "Ticket selection" },
                  { id: "info", name: "Fill information" },
              ];
    }
    get ticketForms() {
        return this.eventTickets.flatMap((ticket) => {
            const qty = this.state.ticketQuantities[ticket.id] || 0;
            return Array.from({ length: qty }, (_, i) => ({
                ticketId: ticket.id,
                ticketName: ticket.name,
                index: i + 1,
            }));
        });
    }
    isBackVisible() {
        return this.state.selectedStep.id !== this.steps[0].id;
    }

    // Validation

    isValidPhone(value) {
        return !!value && /^\+?[()\d\s-.]{8,18}$/.test(value);
    }

    validateQuestion(question, value) {
        if (question.is_mandatory_answer && !value?.trim()) {
            return false;
        }
        if (!value) {
            return true;
        }
        if (question.question_type === "email") {
            return isValidEmail(value);
        }
        if (question.question_type === "phone") {
            return this.isValidPhone(value);
        }
        return true;
    }

    validateAnswers() {
        for (const q of this.globalQuestions) {
            if (!this.validateQuestion(q, this.state.globalAnswers[q.id])) {
                return false;
            }
        }
        for (const form of this.ticketForms) {
            const answers = this.state.ticketDetails[`${form.ticketId}_${form.index}`] || {};
            for (const q of this.perTicketQuestions) {
                if (!this.validateQuestion(q, answers[q.id]?.value)) {
                    return false;
                }
            }
        }
        return true;
    }

    // Ticket & Seats

    seatAvailability(ticket) {
        const event = this.props.eventTemplate.id;
        if (!event) {
            return false;
        }
        if (event.seats_limited && !event.seats_available) {
            return false;
        }
        return ticket.seats_available || ticket.seats_max === 0;
    }

    updateTotalPrice() {
        this.state.totalPrice = this.eventTickets.reduce(
            (sum, t) => sum + (t.price || 0) * (this.state.ticketQuantities[t.id] || 0),
            0
        );
    }

    changeQuantity(ticketId, increase) {
        const ticket = this.selfOrder.models["event.event.ticket"].get(ticketId);
        const event = this.props.eventTemplate;
        if (!ticket || !event) {
            return;
        }

        const key = String(ticketId);
        const current = this.state.ticketQuantities[key] || 0;
        const newQty = Math.max(0, current + (increase ? 1 : -1));

        if (increase && !this.canIncreaseTicket(ticket, event, newQty)) {
            return;
        }

        if (newQty) {
            this.state.ticketQuantities[key] = newQty;
        } else {
            delete this.state.ticketQuantities[key];
        }

        this.updateTotalPrice();
    }

    canIncreaseTicket(ticket, event, newQty) {
        let perTicketLimit;
        if (event.is_multi_slots && this.state.selectedSlot) {
            const slot = event.event_slot_ids.find((s) => s.id === this.state.selectedSlot);
            if (!slot) {
                return false;
            }
            perTicketLimit = slot.seats_available || 0;
            const totalSelectedThisSlot = Object.entries(this.state.ticketQuantities).reduce(
                (sum, [id, qty]) => sum + qty,
                0
            );

            const remaining =
                perTicketLimit -
                (totalSelectedThisSlot - (this.state.ticketQuantities[ticket.id] || 0));
            if (newQty > remaining) {
                this.notifyLimit(remaining, "slot");
                return false;
            }
        } else {
            perTicketLimit =
                ticket.seats_max === 0 && ticket.seats_available === 0
                    ? Number.MAX_SAFE_INTEGER
                    : ticket.seats_available || 0;

            if (newQty > perTicketLimit) {
                this.notifyLimit(perTicketLimit, "ticket");
                return false;
            }

            const totalEventLimit = event.seats_limited
                ? Math.min(event.seats_available || 0, this.eventTotalSeats(event))
                : this.eventTotalSeats(event);

            const totalSelectedOther = Object.entries(this.state.ticketQuantities).reduce(
                (sum, [id, qty]) => sum + (Number(id) === ticket.id ? 0 : qty),
                0
            );
            const remaining = totalEventLimit - totalSelectedOther;
            if (newQty > remaining) {
                this.notifyLimit(remaining, "event");
                return false;
            }
        }

        return true;
    }

    eventTotalSeats(event) {
        return event.event_ticket_ids.some((t) => t.seats_max === 0 && t.seats_available === 0)
            ? Number.MAX_SAFE_INTEGER
            : event.event_ticket_ids.reduce((sum, t) => sum + (t.seats_available || 0), 0);
    }

    notifyLimit(limit, type) {
        this.notification.add(
            !limit
                ? `No seats available for this ${type}`
                : `Only ${limit} seat${limit > 1 ? "s" : ""} available for this ${type}`,
            { type: "danger" }
        );
    }

    // Steps

    isNextEnabled() {
        const step = this.state.selectedStep.id;
        if (step === "slot") {
            return !!this.state.selectedSlot;
        }
        if (step === "ticket") {
            return Object.values(this.state.ticketQuantities).some((q) => q > 0);
        }
        if (step === "info") {
            return this.validateAnswers();
        }
        return false;
    }

    onStepClicked(stepIdx) {
        const step = this.steps[stepIdx];
        if (["ticket", "info"].includes(step.id) && !this.isNextEnabled()) {
            return;
        }
        this.state.selectedStep = step;
    }

    next() {
        const idx = this.steps.findIndex((s) => s.id === this.state.selectedStep.id);
        if (this.isNextEnabled() && idx < this.steps.length - 1) {
            this.state.selectedStep = this.steps[idx + 1];
        }
    }
    back() {
        const idx = this.steps.findIndex((s) => s.id === this.state.selectedStep.id);
        if (idx > 0) {
            this.state.selectedStep = this.steps[idx - 1];
        } else {
            this.goBack();
        }
    }

    // Actions

    selectSlot(slotId) {
        this.state.selectedSlot = slotId;
    }

    updateTicketDetail(ticketId, index, questionId, title, value) {
        const key = `${ticketId}_${index}`;
        this.state.ticketDetails = {
            ...this.state.ticketDetails,
            [key]: {
                ...(this.state.ticketDetails[key] || {}),
                [questionId]: { title, value },
            },
        };
    }

    async addToCart() {
        if (!this.validateAnswers()) {
            return this.notification.add("Please fill in all required fields", { type: "danger" });
        }

        const event = this.props.eventTemplate;
        const tickets = event.event_ticket_ids.filter(
            (t) => t.product_id?.service_tracking === "event"
        );

        for (const [ticketId, qty] of Object.entries(this.state.ticketQuantities)) {
            if (qty <= 0) {
                continue;
            }
            const ticket = tickets.find((t) => t.id === parseInt(ticketId));
            if (!ticket) {
                continue;
            }

            const line = await this.selfOrder.addToCart(
                ticket.product_id.product_tmpl_id,
                qty,
                "",
                {},
                {
                    event_price: ticket.price,
                    event_ticket_id: ticket.id,
                }
            );

            await this.createRegistrations(event, ticket, qty, line);
        }

        this.goBack();
    }

    async createRegistrations(event, ticket, qty, line) {
        for (let i = 1; i <= qty; i++) {
            const details = this.state.ticketDetails[`${ticket.id}_${i}`] || {};
            const mergedDetails = {
                ...Object.fromEntries(
                    Object.entries(this.state.globalAnswers).map(([qid, value]) => [qid, { value }])
                ),
                ...details,
            };
            const { userData, simpleChoice, textAnswer } = this.extractAnswers(mergedDetails);

            await this.selfOrder.models["event.registration"].create({
                ...userData,
                event_id: event.id,
                event_ticket_id: ticket,
                event_slot_id: event.is_multi_slots ? this.state.selectedSlot : null,
                pos_order_line_id: line,
                partner_id: this.selfOrder.currentOrder.partner_id,
                registration_answer_ids: this.formatTextAnswers(textAnswer),
                registration_answer_choice_ids: this.formatChoiceAnswers(simpleChoice),
            });
        }
    }

    extractAnswers(details) {
        const userData = {};
        const simpleChoice = {};
        const textAnswer = {};

        for (const [qid, { value }] of Object.entries(details)) {
            const q = this.selfOrder.models["event.question"].get(parseInt(qid));
            if (!q) {
                continue;
            }
            if (q.question_type === "email") {
                userData.email = value;
            } else if (q.question_type === "phone") {
                userData.phone = value;
            } else if (q.question_type === "name") {
                userData.name = value;
            } else if (q.question_type === "company") {
                userData.company = value;
            }

            if (
                q.question_type === "simple_choice" &&
                this.selfOrder.models["event.question.answer"].get(parseInt(value))
            ) {
                simpleChoice[qid] = value;
            } else if (value) {
                textAnswer[qid] = value;
            }
        }
        return { userData, simpleChoice, textAnswer };
    }

    formatTextAnswers(textAnswer) {
        return Object.entries(textAnswer).map(([qid, answer]) => [
            "create",
            {
                question_id: this.selfOrder.models["event.question"].get(parseInt(qid)),
                value_text_box: answer,
            },
        ]);
    }
    formatChoiceAnswers(simpleChoice) {
        return Object.entries(simpleChoice).map(([qid, answer]) => [
            "create",
            {
                question_id: this.selfOrder.models["event.question"].get(parseInt(qid)),
                value_answer_id: this.selfOrder.models["event.question.answer"].get(
                    parseInt(answer)
                ),
            },
        ]);
    }

    goBack() {
        this.router.navigate("product_list");
    }
}
