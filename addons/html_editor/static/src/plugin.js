import { isProtected, isProtecting, isUnprotecting } from "./utils/dom_info";

/**
 * @typedef { import("./editor").Editor } Editor
 * @typedef { import("./editor").PluginContext } PluginContext
 * @typedef { import("./plugin_sets").SharedMethods } SharedMethods
 */

export class Plugin {
    static id = "";
    static dependencies = [];
    static shared = [];
    static defaultConfig = {};

    /**
     * @param { PluginContext } context
     */
    constructor(context) {
        /** @type { PluginContext['document'] } **/
        this.document = context.document;
        /** @type { PluginContext['editable'] } **/
        this.window = context.document.defaultView;
        /** @type { PluginContext['editable'] } **/
        this.editable = context.editable;
        /** @type { PluginContext['dependencies'] } **/
        this.config = context.config;
        /** @type { PluginContext['services'] } **/
        this.services = context.services;
        /** @type { PluginContext['document'] } **/
        this.document = context.document;
        /** @type { PluginContext['editable'] } **/
        this.editable = context.editable;
        /** @type { PluginContext['dependencies'] } **/
        this.dependencies = context.dependencies;
        /** @type { PluginContext['getResource'] } **/
        this.getResource = context.getResource;
        /** @type { PluginContext['dispatchTo'] } **/
        this.dispatchTo = context.dispatchTo;
        /** @type { PluginContext['delegateTo'] } **/
        this.delegateTo = context.delegateTo;

        this._cleanups = [];
        this.isDestroyed = false;
    }

    setup() {}

    isValidTargetForDomListener(ev) {
        return !isProtecting(ev.target) && (!isProtected(ev.target) || isUnprotecting(ev.target));
    }

    /**
     * Add an event listener on a given target, that will only be executed if
     * the target is valid (unless `isGlobal` is true), and ensure it is removed
     * when we destroy the editor.
     *
     * @param {Element} target
     * @param {string} eventName
     * @param {function(Event):void} fn
     * @param {boolean} [capture=false] `useCapture` flag of `addEventListener`
     * @param {boolean} [isGlobal=false] if true, don't check target validity
     */
    addDomListener(target, eventName, fn, capture = false, isGlobal = false) {
        const handler = (ev) => {
            if (isGlobal || this.isValidTargetForDomListener(ev)) {
                fn?.call(this, ev);
            }
        };
        target.addEventListener(eventName, handler, capture);
        this._cleanups.push(() => target.removeEventListener(eventName, handler, capture));
    }

    /**
     * Add an event listener on the editor's document, and ensure it is removed
     * when we destroy the editor.
     *
     * @todo Use this function to avoid iframe problems.
     *
     * @param {string} eventName
     * @param {function(Event):void} fn
     * @param {boolean} [capture=false] `useCapture` flag of `addEventListener`
     */
    addGlobalDomListener(eventName, fn, capture = false) {
        this.addDomListener(this.document, eventName, fn, capture, true);
    }

    destroy() {
        for (const cleanup of this._cleanups) {
            cleanup();
        }
        this.isDestroyed = true;
    }
}
