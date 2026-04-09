<template>
    <div class="w-full h-full">
        <TiltingContainer :excavator-data="excavatorData">
            <TPCameraContainer :title="title" :width="width" :height="height" :fitIndicator="true">
                <canvas ref="glcanvas" class="rounded-sm absolute brightness-75" :width="width"
                    :height="height"></canvas>
            </TPCameraContainer>
        </TiltingContainer>
    </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from "vue";
import TPCameraContainer from "./TPCameraContainer.vue";
import HorizontalWebGLRenderer from "../webgl/HorizontalWebGLRenderer";
import TiltingContainer from "./TiltingContainer.vue";

// MediaStream declaration is fine
interface MediaStreamConstructor {
    new(
        tracks?: (MediaStreamTrack)[] | null,
    ): MediaStream;
}
declare var MediaStream: MediaStreamConstructor;

export default defineComponent({
    components: {
        TPCameraContainer,
        TiltingContainer
    },
    name: "MainSideCameraView",
    props: {
        title: { type: String, required: true },
        stream: { type: MediaStream, required: false },
        mode: { type: String, required: true },
        excavatorData: { type: Object as PropType<ExcavatorData>, required: true },
        tpsEnabled: { type: Boolean, required: true },
        width: { type: Number, required: true },
        height: { type: Number, required: true },
    },
    data() {
        return {
            webGLRenderer: undefined as HorizontalWebGLRenderer | undefined,
        };
    },

    computed: {
        rotationValue(): { theta: number, phi: number } {
            const theta = this.tpsEnabled ? parseFloat(this.excavatorData.incline_y.toFixed(1)) : 0;
            const phi = this.tpsEnabled ? parseFloat(this.excavatorData.incline_x.toFixed(1)) : 0;

            return {
                theta,
                phi: phi
            };
        },
        dimensions(): { width: number, height: number } {
            return {
                width: this.width,
                height: this.height,
            };
        },
    },

    watch: {
        // Watches for changes to the stream prop AFTER the component has mounted.
        stream: {
            handler(newStream, oldStream) {
                // Only inject if the stream is new and the renderer exists.
                if (newStream && newStream.id !== oldStream?.id && this.webGLRenderer) {
                    this.webGLRenderer.InjectVideo(newStream);
                }
            },
        },

        rotationValue: {
            handler(newRotation) {
                this.webGLRenderer?.SetRotation(newRotation.phi, newRotation.theta);
            },
            deep: true,
        },

        dimensions: {
            handler(newDimensions) {
                this.webGLRenderer?.SetCanvasDimension(newDimensions.width, newDimensions.height);
            },
            deep: true,
        }
    },

    mounted() {
        const canvas = this.$refs.glcanvas as HTMLCanvasElement;
        if (!canvas) {
            console.error("WebGL canvas not found for view:", this.title);
            return;
        }

        // 1. Initialize the renderer
        this.webGLRenderer = new HorizontalWebGLRenderer(canvas);
        this.webGLRenderer.StartWebGL();
        this.webGLRenderer.SetRotation(this.rotationValue.phi, 0);

        // 2. NEW: Now that the renderer is guaranteed to exist, inject the initial stream.
        if (this.stream) {
            this.webGLRenderer.InjectVideo(this.stream);
        }
    },

    beforeUnmount() {
        // this.webGLRenderer?.cleanup();
    },
});
</script>