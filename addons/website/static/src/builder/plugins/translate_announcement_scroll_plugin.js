import { InputConfirmationDialog } from "@html_builder/snippets/input_confirmation_dialog";
import { Plugin } from "@html_editor/plugin";
import { _t } from "@web/core/l10n/translation";

export class TranslateAnnouncementScrollPlugin extends Plugin {
    static id = "translate_announcement_scroll";
    static dependencies = ["edit_interaction", "history"];

    resources = {
        mark_translatable_nodes: this.listenToAnnouncementScrollClick.bind(this),
    };

    /**
     * On click, opens a dialog to translate the interaction's text.
     *
     * @param {HTMLElement[]} editableEls
     */
    listenToAnnouncementScrollClick(editableEls) {
        const announcementScrollEls = editableEls
            .filter((el) =>
                el.parentElement.classList.contains("s_announcement_scroll_marquee_item")
            )
            .map((el) => el.closest(".s_announcement_scroll"));

        for (const announcementScrollEl of announcementScrollEls) {
            this.addDomListener(announcementScrollEl, "click", () => {
                this.rollbackHistory = this.dependencies.history.makeSavePoint();

                const translatableEl = announcementScrollEl.querySelector(
                    ".s_announcement_scroll_marquee_item:first-child > [data-oe-translation-source-sha]"
                );

                this.services.dialog.add(InputConfirmationDialog, {
                    defaultValue: translatableEl.textContent,
                    title: _t("Translate Text"),
                    confirmLabel: _t("Save"),
                    cancelLabel: _t("Apply"),
                    inputLabel: _t("Translation"),
                    confirm: this.updateText.bind(this, announcementScrollEl, translatableEl),
                    cancel: (inputValue) => {
                        this.updateText.apply(this, [
                            announcementScrollEl,
                            translatableEl,
                            inputValue,
                        ]);
                        return false;
                    },
                    dismiss: this.dismiss.bind(this, announcementScrollEl),
                });
            });
        }
    }
    /**
     * Rollback the history when dismissing the dialog to what it was before
     * opening it.
     *
     * @param {HTMLElement} announcementScrollEl
     */
    dismiss(announcementScrollEl) {
        this.rollbackHistory();
        this.dependencies.edit_interaction.restartInteractions(announcementScrollEl);
    }
    /**
     * Update the translated text.
     *
     * @param {HTMLElement} announcementScrollEl
     * @param {HTMLElement} translatableEl
     * @param {String} inputValue
     */
    updateText(announcementScrollEl, translatableEl, inputValue) {
        if (inputValue !== translatableEl.textContent) {
            translatableEl.textContent = inputValue;
            translatableEl.dataset.oeTranslationState = "translated";
            this.addStepAndRestart(announcementScrollEl);
        }
    }
    /**
     * Setup history steps and restart the interaction.
     *
     * @param {HTMLElement} announcementScrollEl
     */
    addStepAndRestart(announcementScrollEl) {
        this.dependencies.history.applyCustomMutation({
            apply: () => {
                this.dependencies.edit_interaction.restartInteractions(announcementScrollEl);
            },
            revert: () => {
                this.dependencies.edit_interaction.restartInteractions(announcementScrollEl);
            },
        });
        this.dependencies.history.addStep();
    }
}
