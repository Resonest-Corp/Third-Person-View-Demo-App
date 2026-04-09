<template>
    <div class="select-none relative grid place-items-center w-full h-full outline outline-white/75 outline-[1px]">
        <div class="relative flex items-center justify-center" :style="computedStyles">
            <div class="absolute z-30 top-0 right-0 pb-1 px-2 bg-black opacity-50 rounded-br-sm w-fit text-sm">
                <p class="text-white">{{ title }}</p>
            </div>
            <slot></slot>
        </div>
    </div>
</template>
<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
    name: "TPCameraContainer",
    props: {
        title: {
            type: String,
            required: true,
        },
        width: {
            type: Number,
            required: true,
        },
        height: {
            type: Number,
            required: true,
        },
        fitIndicator: {
            type: Boolean,
            required: false,
            default: false,
        },
    },
    computed: {
        computedStyles() {
            // Check if both width and height are provided
            if (this.width !== undefined && this.height !== undefined) {
                return {
                    width: this.fitIndicator ? `${this.width}px` : `100%`,
                    height: `${this.height}px`,
                    // Add any additional styles you may need
                    overflow: "hidden",
                };
            }
            return {};
        },
    },
});
</script>
<style>
@keyframes Popin {
    0% {
        scale: 0%;
    }

    100% {
        scale: 100%;
    }
}

.animate-pop-in {
    animation-name: Popin;
    animation-duration: 0.5s;
    /* animation-fill-mode: forwards; */
    animation-iteration-count: 1;
}
</style>
