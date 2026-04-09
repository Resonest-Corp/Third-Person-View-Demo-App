import { createWebHistory, createRouter } from "vue-router";
import Home from "../pages/Home.vue";
import MainCamera from "../pages/MainCamera.vue";
import TopCamera from "../pages/TopCamera.vue";

const routes = [
  {
    path: "/home",
    name: "Home",
    component: Home,
  },
  {
    path: "/main-camera",
    name: "Main Camera",
    component: MainCamera,
  },
  {
    path: "/top-camera",
    name: "Top Camera",
    component: TopCamera,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
