import { VideoSelector } from "@html_editor/main/media/media_dialog/video_selector";
import { renderToElement } from "@web/core/utils/render";

export class EmbeddedVideoSelector extends VideoSelector {
    /** @override */
    static createElements(selectedMedia) {
        return selectedMedia.map((media) => {
            const el = renderToElement("html_editor.EmbeddedVideoBlueprint", {
                embeddedProps: JSON.stringify({
                    videoId: media.videoId,
                    platform: media.platform,
                    params: media.params || {},
                }),
            });
            el.dataset.isVertical = media.params?.isVertical;
            if (media.params?.isVertical) {
                el.classList.add("media_iframe_video_size_for_vertical");
            }
            return el;
        });
    }
}
