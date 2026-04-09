<template>
    <div class="relative flex h-screen w-screen items-center justify-center">
        <HorizontalCameraView :tpsEnabled="tpsEnabled" :width="1280" :height="720" :excavator-data="excavatorData"
            title="Main Camera" :stream="mediaStream" mode="" />

        <div class="absolute bottom-6 right-6 z-50">
            <button @click="tpsEnabled = !tpsEnabled"
                class="group flex items-center gap-2 rounded-lg border bg-black/40 px-3 py-2 text-xs font-semibold tracking-wider uppercase transition-all hover:bg-black/60 backdrop-blur-md shadow-lg"
                :class="tpsEnabled ? 'text-green-400 border-green-500/50' : 'text-gray-300 border-white/10'">

                <span class="h-2 w-2 rounded-full transition-colors"
                    :class="tpsEnabled ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]' : 'bg-gray-500'"></span>

                <span>TPS {{ tpsEnabled ? 'ON' : 'OFF' }}</span>
            </button>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import HorizontalCameraView from "../components/HorizontalCameraView.vue";
import WebSocketConnector from "../webgl/socket/WebsocketConnector";

export default defineComponent({
    name: "MainCamera",
    components: { HorizontalCameraView },
    data() {
        return {
            excavatorData: {
                speed: 0,
                incline_x: 0,
                incline_y: 0,
                incline_z: 0,
                heading: 0,
                theta: 0,
            } as ExcavatorData,
            tpsEnabled: true,
            mediaStream: undefined as MediaStream | undefined
        }
    },
    setup() {
        const socket = new WebSocketConnector("ws://localhost:8000/console/")
        return { socket };
    },
    async mounted() {
        await this.setupCamera();

        this.socket.addDataListener((data) => {
            if (data.eventType == "mgs_data") {
                if (data.data) {
                    this.excavatorData = {
                        incline_x: data.data[0],
                        incline_y: data.data[1],
                        incline_z: data.data[2],
                        heading: data.data[3],
                        speed: 0,
                        theta: 0
                    } as ExcavatorData;
                }
            }
        })
    },
    beforeUnmount() {
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
        }
        this.socket.close();
    },
    methods: {
        async setupCamera() {
            try {
                const constraints = {
                    video: { width: { ideal: 1280 }, height: { ideal: 720 } },
                    audio: false
                };
                const stream = await navigator.mediaDevices.getUserMedia(constraints);
                this.mediaStream = stream;
            } catch (error) {
                console.error("Error accessing the camera:", error);
            }
        }
    }
})
</script>