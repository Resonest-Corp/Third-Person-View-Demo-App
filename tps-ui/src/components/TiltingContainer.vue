<template>
    <div class="w-full h-full">
        <slot></slot>
    </div>
</template>
<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { CreateRemap } from '../webgl/math/math';

export default defineComponent({
    name: 'TiltingContainer',
    props: {
        excavatorData: { type: Object as PropType<ExcavatorData>, required: true },
    },
    data() {
        return {
            xMapper: CreateRemap(0, 15, 0, 5),
            yMapper: CreateRemap(0, 15, 0, 5),
        }
    },
    computed: {
        transformStyle() {
            if (!this.excavatorData) {
                return {};
            }

            // 'incline_y' controls the forward/backward tilt (rotation around the X-axis)
            const rotateX = this.xMapper(this.excavatorData.incline_y);

            // 'incline_x' controls the left/right tilt (rotation around the Y-axis)
            // We negate it for a more intuitive "tilting" effect.
            const rotateY = -this.yMapper(this.excavatorData.incline_x);

            return {
                // The `perspective` function creates the 3D depth.
                // The `rotateX` and `rotateY` values are assumed to be in degrees.
                transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                // Optional: Adds a smooth transition effect when the values change.
                transition: 'transform 0.15s ease-out',
            };
        }
    }
})
</script>